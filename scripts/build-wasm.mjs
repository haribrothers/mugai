// Makes packages/rules/dist from crates/rules: the same rules as in the core, for the screens.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const run = (command, args) => execFileSync(command, args, { cwd: root, stdio: "inherit" });

// The tool has to have the same version as the library, so the lock file says which.
const lock = readFileSync(join(root, "Cargo.lock"), "utf8").replaceAll("\r\n", "\n");
const version = /name = "wasm-bindgen"\nversion = "([^"]+)"/.exec(lock)[1];
const installed = () => {
  try {
    return (
      execFileSync("wasm-bindgen", ["--version"], { encoding: "utf8" }).trim() === `wasm-bindgen ${version}`
    );
  } catch {
    return false;
  }
};
const tools = join(root, "target", "tools", `wasm-bindgen-${version}`);
const own = join(tools, "bin", process.platform === "win32" ? "wasm-bindgen.exe" : "wasm-bindgen");
const tool = !existsSync(own) && installed() ? "wasm-bindgen" : own;
if (tool === own && !existsSync(own)) {
  run("cargo", ["install", "wasm-bindgen-cli", "--version", version, "--locked", "--root", tools]);
}

run("cargo", [
  "build",
  "--locked",
  "--profile",
  "wasm",
  "--target",
  "wasm32-unknown-unknown",
  "-p",
  "mugai-rules",
  "--lib",
]);
const out = join(root, "packages", "rules", "dist");
run(tool, [
  "--target",
  "web",
  "--out-dir",
  out,
  "--out-name",
  "rules",
  join(root, "target", "wasm32-unknown-unknown", "wasm", "mugai_rules.wasm"),
]);
console.log(`rules_bg.wasm: ${Math.round(statSync(join(out, "rules_bg.wasm")).size / 1024)} KB`);
