import { afterEach, expect, test, vi } from "vitest";
import { CommandError, makeClient, overHttp } from "../src/index";

const answer = (body: string, status = 200) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(body, { status })),
  );
afterEach(() => vi.unstubAllGlobals());
const failed = () =>
  makeClient(overHttp())
    .run("app.get", {})
    .then(
      () => "it worked",
      (e: unknown) => (e instanceof CommandError ? [e.code, e.facts] : e),
    );

test("a command goes to its own address and gives its value", async () => {
  answer(JSON.stringify({ ok: true, value: { version: "1" } }));
  await expect(makeClient(overHttp("http://x")).run("app.get", {})).resolves.toEqual({
    value: { version: "1" },
  });
  expect(fetch).toHaveBeenCalledWith(
    "http://x/rpc/app.get",
    expect.objectContaining({ method: "POST", body: "{}" }),
  );
});

test("what the core refuses arrives as its code", async () => {
  answer(JSON.stringify({ ok: false, error: { code: "E_FULL", facts: { where: "device" } } }), 507);
  expect(await failed()).toEqual(["E_FULL", { where: "device" }]);
});

test("no connection, and an answer from something else", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Promise.reject(new TypeError("no"))),
  );
  expect(await failed()).toEqual(["E_OFFLINE", {}]);
  answer("<h1>Bad gateway</h1>", 502);
  expect(await failed()).toEqual(["E_OUTSIDE", { status: 502 }]);
});
