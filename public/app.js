const list = document.getElementById("jobs");
const savedList = document.getElementById("saved");
const search = document.getElementById("search");

let savedIds = [];

async function loadSaved() {
  const res = await fetch("/api/saved");
  savedIds = await res.json();
}

function jobLine(job) {
  return `${job.title} at ${job.company}, ${job.location}. Rs ${job.stipend.toLocaleString("en-IN")} a month.`;
}

async function showSaved() {
  const allJobs = await (await fetch("/api/jobs")).json();
  savedList.innerHTML = "";
  const saved = savedIds.map((id) => allJobs.find((j) => j.id === id)).filter(Boolean);
  if (saved.length === 0) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "Nothing saved yet.";
    savedList.append(li);
    return;
  }
  for (const job of saved) {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.textContent = jobLine(job);
    const remove = document.createElement("button");
    remove.textContent = "Remove";
    remove.addEventListener("click", async () => {
      const res = await fetch(`/api/saved/${encodeURIComponent(job.id)}`, { method: "DELETE" });
      savedIds = await res.json();
      show(search.value);
    });
    li.append(span, remove);
    savedList.append(li);
  }
}

async function show(query = "") {
  const res = await fetch(`/api/jobs?q=${encodeURIComponent(query)}`);
  const jobs = await res.json();

  list.innerHTML = "";
  for (const job of jobs) {
    const li = document.createElement("li");
    const span = document.createElement("span");
    span.textContent = jobLine(job);

    const save = document.createElement("button");
    const isSaved = savedIds.includes(job.id);
    save.textContent = isSaved ? "Saved" : "Save";
    save.disabled = isSaved;
    save.addEventListener("click", async () => {
      const res = await fetch("/api/saved", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobId: job.id }),
      });
      if (!res.ok) {
        const { error } = await res.json();
        alert(error ?? "Could not save that job");
        return;
      }
      savedIds = await res.json();
      show(search.value);
    });

    li.append(span, save);
    list.append(li);
  }

  showSaved();
}

search.addEventListener("input", () => show(search.value));
loadSaved().then(() => show());
