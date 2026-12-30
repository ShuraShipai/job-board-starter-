import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addSaved, loadSaved, removeSaved, writeSaved } from "../lib/saved.js";
import { loadJobs } from "../lib/jobs.js";

test("adding a job keeps it once, even when saved twice", async () => {
  const jobs = await loadJobs();
  const once = addSaved([], "j1", jobs);
  assert.deepEqual(once, ["j1"]);
  assert.deepEqual(addSaved(once, "j1", jobs), ["j1"]);
  assert.deepEqual(addSaved(once, "j2", jobs), ["j1", "j2"]);
});

test("adding an unknown job id throws instead of saving it", async () => {
  const jobs = await loadJobs();
  assert.throws(() => addSaved([], "nope", jobs), /Unknown job id/);
});

test("removing a job leaves the others and ignores ids that are not saved", async () => {
  assert.deepEqual(removeSaved(["j1", "j2", "j3"], "j2"), ["j1", "j3"]);
  assert.deepEqual(removeSaved(["j1"], "nope"), ["j1"]);
});

test("saved jobs survive being written and read back", async () => {
  const dir = await mkdtemp(join(tmpdir(), "saved-"));
  const file = new URL(`file://${join(dir, "saved.json")}`);
  try {
    assert.deepEqual(await loadSaved(file), []); // no file yet
    await writeSaved(["j2", "j5"], file);
    assert.deepEqual(await loadSaved(file), ["j2", "j5"]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
