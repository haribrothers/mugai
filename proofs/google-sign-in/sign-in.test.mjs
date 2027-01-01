import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";

test("it proves who it is with PKCE, renews, and prints no token", async () => {
  const asked = [];
  const google = createServer(async (request, response) => {
    let body = "";
    for await (const part of request) body += part;
    asked.push(Object.fromEntries(new URLSearchParams(body)));
    response.setHeader("content-type", "application/json");
    response.end(
      JSON.stringify({
        expires_in: 3599,
        access_token: "SECRET-A",
        ...(asked.length === 1 && { refresh_token: "SECRET-R" }),
      }),
    );
  }).listen(0, "127.0.0.1");
  await once(google, "listening");
  const child = spawn(process.execPath, [fileURLToPath(new URL("./sign-in.mjs", import.meta.url)), "me"], {
    env: { ...process.env, TOKEN: `http://127.0.0.1:${google.address().port}` },
  });
  let out = "";
  child.stdout.on("data", (d) => (out += d));
  while (!/\n\nhttps:.*\n/.test(out)) await once(child.stdout, "data");
  const query = new URL(/https:\S+/.exec(out)[0]).searchParams;
  const back = (fields) =>
    fetch(`${query.get("redirect_uri")}/?${new URLSearchParams(fields)}`).then((r) => r.text());
  expect(await back({ state: "another", code: "bad" })).toContain("isn't the answer");
  await back({ state: query.get("state"), code: "good" });
  expect(await once(child, "exit")).toEqual([0, null]);
  google.close();

  expect(asked.map((a) => a.grant_type)).toEqual(["authorization_code", "refresh_token"]);
  expect(asked[0].code).toBe("good");
  expect(createHash("sha256").update(asked[0].code_verifier).digest("base64url")).toBe(
    query.get("code_challenge"),
  );
  expect(asked.some((a) => "client_secret" in a)).toBe(false);
  expect(out).toContain("Renewed without a client secret: yes");
  expect(out).not.toContain("SECRET");
});
