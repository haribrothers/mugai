// The core over HTTP for tests, in a folder that is new each time and gone afterwards.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const port = process.argv[2];
const folder = mkdtempSync(join(tmpdir(), "mugai-test-"));
const core = spawn(
  "cargo",
  [
    "run",
    "--quiet",
    "--locked",
    "-p",
    "mugai-core",
    "--features",
    "dev-web",
    "--bin",
    "dev-web",
    "--",
    port,
    folder,
  ],
  { stdio: "inherit" },
);
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => core.kill());
core.on("exit", (code) => {
  rmSync(folder, { recursive: true, force: true });
  process.exit(code ?? 0);
});
