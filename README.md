# Job board starter

A small job board for an insiderOne work sample. It is made up: the jobs and
companies are not real.

## Run it

You need Node 20 or newer. There are no packages to install.

```
npm start      # then open http://localhost:3000
npm test       # runs the tests in test/
```

## What is here

- `server.js`: the web server. `GET /api/jobs?q=` lists jobs, `GET /` serves the page.
- `lib/jobs.js`: reading and searching the jobs. Pure functions.
- `jobs.json`: the jobs.
- `public/`: the page and its script.
- `test/`: tests, using Node's built-in test runner.

## Your task

See the work sample brief on insiderOne: add saved jobs (save, list, remove),
with tests, and add a short section to this README about what you built.

## Saved jobs (what I added)

A student can save a job from the list, see everything saved in a "Saved jobs"
list on the same page, and remove one again. Saved jobs are kept on the server,
so they are still there after a page reload or a server restart.

![The job board with a Save button on each job, and the Saved jobs list below it](docs/saved-jobs.png)

### Run it

```
npm start      # then open http://localhost:3000
npm test       # the starter's tests plus the new ones
```

### The API

| Method | Path | What it does |
| --- | --- | --- |
| `POST` | `/api/saved` | body `{ "jobId": "j3" }`. Adds it, returns the saved ids. Saving the same job twice keeps one copy. An id that is not a real job returns `404` with a clear message, and a missing `jobId` returns `400`. |
| `GET` | `/api/saved` | the saved job ids, in the order they were saved |
| `DELETE` | `/api/saved/:jobId` | removes it and returns the saved ids. Removing something that was not saved is not an error. |

### Where it lives

- `lib/saved.js`: reading and writing the saved list, plus two pure helpers
  (`addSaved`, `removeSaved`) that hold the rules.
- `saved.json`: the saved job ids. Created empty in the repo and rewritten on
  every change.
- `server.js`: the three routes.
- `public/`: the Save and Remove buttons and the Saved jobs list.
- `test/saved.test.js` and `test/api.test.js`: the new tests.

### One decision and why

The saved list is a plain JSON file of job ids, not a database and not the job
objects themselves. Job details already live in `jobs.json`, so storing the ids
means there is only one copy of each job to keep correct, and a saved id that
no longer matches a job can be spotted and ignored. The rules (one copy of a
job, no unknown ids) sit in two pure functions, so they are tested directly
without touching the disk or starting the server.

### What I would do next

- Move the saved list per user once there are accounts, instead of one shared list.
- Show the saved count in the heading and disable Save while the request is in flight.
- Return the full job objects from `GET /api/saved` so the page does not have to join them itself.
