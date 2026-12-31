// Runs several scripts of package.json at the same time, and fails when one of them does.
import { spawn } from "node:child_process";

const names = process.argv.slice(2);
const results = await Promise.all(
  names.map(
    (name) =>
      new Promise((done) => {
        const start = Date.now();
        const child = spawn("pnpm", ["--silent", "run", name], { shell: process.platform === "win32" });
        let text = "";
        child.stdout.on("data", (d) => (text += d));
        child.stderr.on("data", (d) => (text += d));
        child.on("close", (code) => {
          const seconds = ((Date.now() - start) / 1000).toFixed(1);
          console.log(`\n── ${name}: ${code === 0 ? "passed" : "FAILED"}, ${seconds} s\n${text.trimEnd()}`);
          done(code);
        });
      }),
  ),
);
process.exit(results.every((code) => code === 0) ? 0 : 1);
