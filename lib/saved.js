// Saved jobs: a list of job ids kept in a JSON file on the server, so they
// survive a page reload. The two helper functions are pure, so they are easy
// to test without touching the disk.
import { readFile, writeFile } from "node:fs/promises";
import { findJob } from "./jobs.js";

const DEFAULT_PATH = new URL("../saved.json", import.meta.url);

export async function loadSaved(path = DEFAULT_PATH) {
  try {
    const raw = await readFile(path, "utf8");
    const ids = JSON.parse(raw);
    return Array.isArray(ids) ? ids : [];
  } catch (err) {
    if (err.code === "ENOENT") return []; // nothing saved yet
    throw err;
  }
}

export async function writeSaved(ids, path = DEFAULT_PATH) {
  await writeFile(path, `${JSON.stringify(ids, null, 2)}\n`, "utf8");
}

/** Add a job id, keeping one copy. Throws for an id that is not a real job. */
export function addSaved(ids, jobId, jobs) {
  if (!findJob(jobs, jobId)) {
    const err = new Error(`Unknown job id: ${jobId}`);
    err.code = "UNKNOWN_JOB";
    throw err;
  }
  return ids.includes(jobId) ? ids : [...ids, jobId];
}

/** Remove a job id. Removing something that is not saved changes nothing. */
export function removeSaved(ids, jobId) {
  return ids.filter((id) => id !== jobId);
}
