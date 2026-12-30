import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Point the saved list at a temp file before the server module reads it.
const dir = await mkdtemp(join(tmpdir(), "job-board-api-"));
process.env.SAVED_FILE = join(dir, "saved.json");
const { createApp } = await import("../server.js");

async function withServer(fn) {
  const server = createApp().listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    return await fn(base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("POST /api/saved saves a job once, GET lists it, DELETE removes it", async () => {
  await withServer(async (base) => {
    assert.deepEqual(await (await fetch(`${base}/api/saved`)).json(), []);

    const saved = await fetch(`${base}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "j3" }),
    });
    assert.equal(saved.status, 201);
    assert.deepEqual(await saved.json(), ["j3"]);

    const again = await fetch(`${base}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "j3" }),
    });
    assert.deepEqual(await again.json(), ["j3"]); // still one copy

    assert.deepEqual(await (await fetch(`${base}/api/saved`)).json(), ["j3"]);

    const removed = await fetch(`${base}/api/saved/j3`, { method: "DELETE" });
    assert.equal(removed.status, 200);
    assert.deepEqual(await removed.json(), []);
  });
});

test("an unknown job id gets a clear error, not a crash", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "nope" }),
    });
    assert.equal(res.status, 404);
    assert.match((await res.json()).error, /Unknown job id/);

    const missing = await fetch(`${base}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(missing.status, 400);
  });
});

test("saved jobs are still there after a restart", async () => {
  await withServer(async (base) => {
    await fetch(`${base}/api/saved`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId: "j6" }),
    });
  });
  // A second server reads the same file, like a restart would.
  await withServer(async (base) => {
    assert.deepEqual(await (await fetch(`${base}/api/saved`)).json(), ["j6"]);
  });
  await rm(dir, { recursive: true, force: true });
});
