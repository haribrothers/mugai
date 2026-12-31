// The screens in a browser, with the core on this computer behind them. Ctrl C ends both.
import { spawn } from "node:child_process";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const port = process.env.MUGAI_CORE_PORT ?? "4850";
const data = join(root, "target", "dev-web");
const start = (command, args) =>
  spawn(command, args, { cwd: root, stdio: "inherit", shell: process.platform === "win32" });

const both = [
  start("cargo", [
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
    data,
  ]),
  start("pnpm", ["--filter", "@mugai/web", "dev"]),
];
for (const child of both) {
  child.on("exit", (code) => {
    for (const other of both) other.kill();
    process.exitCode ||= code ?? 0;
  });
}
