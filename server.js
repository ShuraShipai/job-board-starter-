// A small job board: a JSON API and one page. Run with `npm start`.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { loadJobs, searchJobs } from "./lib/jobs.js";
import { addSaved, loadSaved, removeSaved, writeSaved } from "./lib/saved.js";

const PORT = Number(process.env.PORT ?? 3000);

// The saved list lives in one JSON file. Tests point this at a temp file.
const savedFile = process.env.SAVED_FILE ? pathToFileURL(process.env.SAVED_FILE) : undefined;

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 1_000_000) req.destroy();
    });
    req.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error("Body is not valid JSON"));
      }
    });
    req.on("error", reject);
  });
}

export function createApp() {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");

      if (req.method === "GET" && url.pathname === "/api/jobs") {
        const jobs = await loadJobs();
        return sendJson(res, 200, searchJobs(jobs, url.searchParams.get("q")));
      }

      if (url.pathname === "/api/saved") {
        if (req.method === "GET") {
          return sendJson(res, 200, await loadSaved(savedFile));
        }
        if (req.method === "POST") {
          let body;
          try {
            body = await readBody(req);
          } catch {
            return sendJson(res, 400, { error: "Body is not valid JSON" });
          }
          const jobId = body?.jobId;
          if (typeof jobId !== "string" || jobId.trim() === "") {
            return sendJson(res, 400, { error: "jobId is required" });
          }
          const jobs = await loadJobs();
          const ids = await loadSaved(savedFile);
          let next;
          try {
            next = addSaved(ids, jobId, jobs);
          } catch {
            return sendJson(res, 404, { error: `Unknown job id: ${jobId}` });
          }
          await writeSaved(next, savedFile);
          return sendJson(res, 201, next);
        }
      }

      if (req.method === "DELETE" && url.pathname.startsWith("/api/saved/")) {
        const jobId = decodeURIComponent(url.pathname.slice("/api/saved/".length));
        if (!jobId) return sendJson(res, 400, { error: "jobId is required" });
        const ids = await loadSaved(savedFile);
        const next = removeSaved(ids, jobId);
        await writeSaved(next, savedFile);
        return sendJson(res, 200, next);
      }

      if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/app.js")) {
        const file = url.pathname === "/" ? "index.html" : "app.js";
        const type = file.endsWith(".html") ? "text/html" : "text/javascript";
        const body = await readFile(new URL(`./public/${file}`, import.meta.url));
        res.writeHead(200, { "content-type": `${type}; charset=utf-8` });
        return res.end(body);
      }

      sendJson(res, 404, { error: "Not found" });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { error: "Something went wrong" });
    }
  });
}

// Started directly (npm start), not imported by a test.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(PORT, () => console.log(`Job board on http://localhost:${PORT}`));
}
