// Signs in to Google the way a program on a computer does, with PKCE and without a client secret, and
// renews the token once. It asks for Mugai's hidden folder in Google Drive and nothing else.
//   node proofs/google-sign-in/sign-in.mjs <client id of the type "Desktop app">
import { createHash, randomBytes } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";

const client = process.argv[2];
if (!client) {
  console.error('sign-in.mjs <client id of the type "Desktop app">');
  process.exit(2);
}
// The test puts its own server here.
const {
  AUTH = "https://accounts.google.com/o/oauth2/v2/auth",
  TOKEN = "https://oauth2.googleapis.com/token",
} = process.env;

const verifier = randomBytes(32).toString("base64url");
const state = randomBytes(16).toString("base64url");
const server = createServer().listen(0, "127.0.0.1");
await once(server, "listening");
const back = `http://127.0.0.1:${server.address().port}`;
const address = `${AUTH}?${new URLSearchParams({
  client_id: client,
  redirect_uri: back,
  response_type: "code",
  scope: "https://www.googleapis.com/auth/drive.appdata",
  code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  code_challenge_method: "S256",
  access_type: "offline",
  prompt: "consent",
  state,
})}`;
console.log(`Open this in a browser and sign in:\n\n${address}\n`);

let answer;
while (!answer) {
  const [request, response] = await once(server, "request");
  const query = new URL(request.url, back).searchParams;
  if (query.get("state") === state) answer = query;
  response.end(answer ? "Done. You can close this page." : "This isn't the answer that was asked for.");
}
server.close();
server.closeAllConnections();
if (!answer.has("code")) throw new Error(`Google said no: ${answer.get("error")}`);

/** Never prints a token, only whether there is one. */
async function ask(what, fields) {
  const response = await fetch(TOKEN, {
    method: "POST",
    body: new URLSearchParams({ client_id: client, ...fields }),
  });
  const got = await response.json();
  const words = response.ok
    ? `yes, for ${got.expires_in} s, ${got.refresh_token ? "with" : "without"} a new token to renew it`
    : `no: ${response.status} ${got.error}, ${got.error_description}`;
  console.log(`${what} without a client secret: ${words}`);
  if (!response.ok) process.exit(1);
  return got;
}
const first = await ask("Signed in", {
  grant_type: "authorization_code",
  code: answer.get("code"),
  code_verifier: verifier,
  redirect_uri: back,
});
if (!first.refresh_token) throw new Error("Google sent nothing to renew the sign-in with");
await ask("Renewed", { grant_type: "refresh_token", refresh_token: first.refresh_token });
