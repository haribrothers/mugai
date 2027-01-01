// Starts a built app and waits until its first screen stands, with an answer from the core on it.
//   node scripts/start-app.mjs computer <program>
//   node scripts/start-app.mjs iphone <Mugai.app>     on the simulator that is running
//   node scripts/start-app.mjs android <file.apk>     on the emulator that is running
import { execFileSync, spawn } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { createInterface } from "node:readline";

const id = "com.h4loom.mugai";
const seconds = 120;
const [kind, file] = process.argv.slice(2);
const run = (command, ...args) =>
  execFileSync(command, args, {
    stdio: ["ignore", "pipe", "inherit"],
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });

const ways = {
  computer: () => spawn(file, [], { stdio: ["ignore", "pipe", "inherit"] }),
  async iphone() {
    run("xcrun", "simctl", "install", "booted", file);
    // What an app on a phone writes goes to the system's log.
    const log = spawn("xcrun", [
      ...["simctl", "spawn", "booted", "log", "stream", "--style", "compact"],
      ...["--predicate", `subsystem == "${id}"`],
    ]);
    await new Promise((heard) => log.stdout.once("data", heard));
    run("xcrun", "simctl", "launch", "--terminate-running-process", "booted", id);
    return log;
  },
  android() {
    run("adb", "install", "-r", file);
    run("adb", "logcat", "-c");
    const log = spawn("adb", ["logcat", "-v", "brief"]);
    run("adb", "shell", "am", "start", "-W", "-n", `${id}/.MainActivity`);
    return log;
  },
};
/** What the phone itself knows about the app, for when it didn't say anything. */
function why() {
  if (kind !== "iphone") return;
  const logs = ["simctl", "spawn", "booted", "log", "show", "--style", "compact", "--last", "5m"];
  try {
    console.log("What the phone wrote about it:");
    const lines = run("xcrun", ...logs, "--predicate", 'process == "Mugai"').split("\n");
    console.log([...lines.slice(0, 40), "…", ...lines.slice(-80)].join("\n"));
  } catch (e) {
    console.log(`The log can't be read: ${e.message}`);
  }
  for (const report of globSync(`${homedir()}/Library/Logs/DiagnosticReports/Mugai*.ips`))
    console.log(`It crashed: ${report}\n${readFileSync(report, "utf8").slice(0, 12_000)}`);
}

if (!file || !Object.hasOwn(ways, kind)) {
  console.error("start-app.mjs computer|iphone|android <file>");
  process.exit(2);
}

const app = await ways[kind]();
const last = [];
const end = (code, words) => {
  console.log(words);
  if (code) {
    console.log(last.join("\n"));
    why();
  }
  app.kill();
  process.exit(code);
};
const timer = setTimeout(() => end(1, `No answer within ${seconds} s. The last lines:`), seconds * 1000);
app.on("error", (e) => end(1, `It didn't start: ${e.message}`));
app.on("exit", (code) => end(1, `It stopped by itself, with ${code}. The last lines:`));
createInterface({ input: app.stdout }).on("line", (line) => {
  last.push(line);
  if (last.length > 60) last.shift();
  if (!/Mugai \S+ runs/.test(line)) return;
  clearTimeout(timer);
  // It has to stay open as well, not only get that far.
  setTimeout(() => end(0, line.trim()), 3000);
});
