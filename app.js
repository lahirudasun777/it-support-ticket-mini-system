const form = document.getElementById("ticketForm");
const titleEl = document.getElementById("title");
const descEl = document.getElementById("description");
const priorityEl = document.getElementById("priority");

const ticketListEl = document.getElementById("ticketList");
const statsEl = document.getElementById("stats");

const filterStatusEl = document.getElementById("filterStatus");
const sortByEl = document.getElementById("sortBy");
const clearAllBtn = document.getElementById("clearAllBtn");

const STORAGE_KEY = "it_support_tickets_v1";

function loadTickets() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTickets(tickets) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
}

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function priorityRank(priority) {
  if (priority === "High") return 3;
  if (priority === "Medium") return 2;
  return 1;
}

function render() {
  const tickets = loadTickets();

  // Stats
  const openCount = tickets.filter(t => t.status === "Open").length;
  const resolvedCount = tickets.filter(t => t.status === "Resolved").length;

  statsEl.innerHTML = `
    <span class="pill">Total: <b>${tickets.length}</b></span>
    <span class="pill">Open: <b>${openCount}</b></span>
    <span class="pill">Resolved: <b>${resolvedCount}</b></span>
  `;

  // Filter
  let view = [...tickets];
  const filterStatus = filterStatusEl.value;
  if (filterStatus !== "All") {
    view = view.filter(t => t.status === filterStatus);
  }

  // Sort
  const sortBy = sortByEl.value;
  if (sortBy === "Newest") {
    view.sort((a, b) => b.createdAt - a.createdAt);
  } else if (sortBy === "Oldest") {
    view.sort((a, b) => a.createdAt - b.createdAt);
  } else if (sortBy === "PriorityHigh") {
    view.sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority));
  } else if (sortBy === "PriorityLow") {
    view.sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority));
  }

  if (view.length === 0) {
    ticketListEl.innerHTML = `<p class="muted">No tickets to show.</p>`;
    return;
  }

  ticketListEl.innerHTML = view.map(t => {
    const prClass = t.priority.toLowerCase();
    const statusBadge = t.status === "Resolved"
      ? `<span class="badge">✅ Resolved</span>`
      : `<span class="badge">🟡 Open</span>`;

    return `
      <div class="ticket" data-id="${t.id}">
        <div>
          <h3>${escapeHtml(t.title)}</h3>
          <p>${escapeHtml(t.description)}</p>
          <div class="badges">
            <span class="badge ${prClass}">Priority: <b>${t.priority}</b></span>
            ${statusBadge}
          </div>
        </div>

        <div class="ticketActions">
          ${t.status === "Open"
            ? `<button class="btn ok" data-action="resolve">Mark Resolved</button>`
            : `<button class="btn" data-action="reopen">Reopen</button>`
          }
          <button class="btn danger" data-action="delete">Delete</button>
        </div>
      </div>
    `;
  }).join("");
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// Add ticket
form.addEventListener("submit", (e) => {
  e.preventDefault();

  const title = titleEl.value.trim();
  const description = descEl.value.trim();
  const priority = priorityEl.value;

  if (!title || !description) return;

  const tickets = loadTickets();
  tickets.unshift({
    id: uid(),
    title,
    description,
    priority,
    status: "Open",       // auto set
    createdAt: Date.now()
  });

  saveTickets(tickets);
  form.reset();
  priorityEl.value = "Medium";
  render();
});

// Actions (resolve / reopen / delete)
ticketListEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  const ticketEl = e.target.closest(".ticket");
  const id = ticketEl?.dataset?.id;
  if (!id) return;

  const action = btn.dataset.action;
  const tickets = loadTickets();

  const idx = tickets.findIndex(t => t.id === id);
  if (idx === -1) return;

  if (action === "resolve") tickets[idx].status = "Resolved";
  if (action === "reopen") tickets[idx].status = "Open";
  if (action === "delete") tickets.splice(idx, 1);

  saveTickets(tickets);
  render();
});

// Filter + Sort
filterStatusEl.addEventListener("change", render);
sortByEl.addEventListener("change", render);

// Clear all
clearAllBtn.addEventListener("click", () => {
  const ok = confirm("Clear ALL tickets? This cannot be undone.");
  if (!ok) return;
  localStorage.removeItem(STORAGE_KEY);
  render();
});

// Initial render
render();
