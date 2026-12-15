import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { exec, npmCommand, root } from "./package.mjs";

const version = process.argv[2] || "0.20.0";
const targets = ["0.20.0", "0.20.1", "0.20.2", "0.20.3", "0.21.0", "0.21.1", "0.21.2", "0.21.3"];
if (!targets.includes(version)) {
  throw new Error(`Choose a supported SDK target: ${targets.join(", ")}.`);
}
// Keep dependencies beneath the checkout so host peers (React, Zod, etc.)
// resolve from the locked development tree, without replacing its minimum SDK.
const work = join(root, "work");
await mkdir(work, { recursive: true });
const scratch = await mkdtemp(join(work, "paseo-sdk-check-"));
try {
  await npmCommand([
    "install", "--prefix", scratch, "--no-save", "--package-lock=false",
    "--ignore-scripts", "--legacy-peer-deps", "--no-audit", "--no-fund",
    ...["plugin", "client", "protocol"].map((name) => `@getpaseo/${name}@${version}`),
  ], { timeout: 120_000 });
  // Paseo 0.20.1+ pins zod exactly; a second zod version beside the locked
  // one makes tsc compare both type trees and run out of memory.
  await rm(join(scratch, "node_modules", "zod"), { recursive: true, force: true });
  const paths = {};
  for (const name of ["plugin", "client", "protocol"]) {
    const pkg = join(scratch, "node_modules", "@getpaseo", name);
    const metadata = JSON.parse(await readFile(join(pkg, "package.json"), "utf8"));
    if (metadata.version !== version) throw new Error(`Unexpected ${name} SDK version.`);
    paths[`@getpaseo/${name}`] = [join(pkg, "dist/index.d.ts")];
    paths[`@getpaseo/${name}/*`] = [join(pkg, "dist/*")];
  }
  const config = join(scratch, "tsconfig.json");
  await writeFile(config, JSON.stringify({
    extends: join(root, "tsconfig.json"), compilerOptions: { paths },
  }));
  await exec(process.execPath, [join(root, "node_modules/typescript/bin/tsc"),
    "--project", config, "--noEmit"], { timeout: 120_000 });
  console.log(`Client, server and shared code typecheck against Paseo ${version}; locked minimum SDK unchanged.`);
} catch (error) {
  if (error.stdout) process.stderr.write(error.stdout);
  if (error.stderr) process.stderr.write(error.stderr);
  throw error;
} finally {
  await rm(scratch, { recursive: true, force: true });
}
