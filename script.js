const STORAGE_KEY = "civicTrackReports";
const form = document.getElementById("issueForm");
const reportList = document.getElementById("reportList");
const emptyState = document.getElementById("emptyState");
const formMessage = document.getElementById("formMessage");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");

function getReports() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}
function saveReports(reports) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}
function updateDashboard(reports) {
  document.getElementById("totalCount").textContent = reports.length;
  document.getElementById("pendingCount").textContent = reports.filter(r => r.status === "Pending").length;
  document.getElementById("progressCount").textContent = reports.filter(r => r.status === "In Progress").length;
  document.getElementById("resolvedCount").textContent = reports.filter(r => r.status === "Resolved").length;
}
function renderReports() {
  const reports = getReports();
  updateDashboard(reports);
  const query = searchInput.value.trim().toLowerCase();
  const chosenStatus = statusFilter.value;
  const filtered = reports.filter(report => {
    const matchesText = [report.title, report.category, report.location, report.description]
      .some(value => value.toLowerCase().includes(query));
    const matchesStatus = chosenStatus === "All" || report.status === chosenStatus;
    return matchesText && matchesStatus;
  });
  reportList.innerHTML = filtered.map(report => {
    const statusClass = report.status === "Resolved" ? "resolved" :
      report.status === "In Progress" ? "in-progress" : "";
    return `<article class="report-card">
      <div class="report-top"><div><h3>${escapeHTML(report.title)}</h3><span class="report-meta">${escapeHTML(report.category)} · ${escapeHTML(report.location)}</span></div>
      <span class="tag ${statusClass}">${escapeHTML(report.status)}</span></div>
      <p>${escapeHTML(report.description)}</p>
      <div class="report-actions">
        <span class="report-meta">Reported ${escapeHTML(report.date)}</span>
        <div>
          <select aria-label="Update status for ${escapeHTML(report.title)}" data-status-id="${escapeHTML(report.id)}">
            <option ${report.status === "Pending" ? "selected" : ""}>Pending</option>
            <option ${report.status === "In Progress" ? "selected" : ""}>In Progress</option>
            <option ${report.status === "Resolved" ? "selected" : ""}>Resolved</option>
          </select>
          <button class="delete-btn" data-delete-id="${escapeHTML(report.id)}">Delete</button>
        </div>
      </div>
    </article>`;
  }).join("");
  emptyState.classList.toggle("hidden", filtered.length > 0);
  if (reports.length > 0 && filtered.length === 0) {
    emptyState.textContent = "No reports match your search or filter.";
  } else {
    emptyState.textContent = "No reports yet. Submit the first community issue above.";
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const title = document.getElementById("title").value.trim();
  const category = document.getElementById("category").value;
  const location = document.getElementById("location").value.trim();
  const description = document.getElementById("description").value.trim();
  if (!title || !category || !location || !description) {
    formMessage.textContent = "Please complete all required fields.";
    return;
  }
  const reports = getReports();
  reports.unshift({
    id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()),
    title, category, location, description,
    status: "Pending",
    date: new Date().toLocaleDateString()
  });
  try {
    saveReports(reports);
    form.reset();
    formMessage.textContent = "Your report has been added successfully!";
    renderReports();
  } catch {
    formMessage.textContent = "Could not save the report. Your browser storage may be full or disabled.";
  }
});

reportList.addEventListener("change", event => {
  const id = event.target.dataset.statusId;
  if (!id) return;
  const reports = getReports().map(report =>
    report.id === id ? { ...report, status: event.target.value } : report
  );
  saveReports(reports);
  renderReports();
});
reportList.addEventListener("click", event => {
  const id = event.target.dataset.deleteId;
  if (!id) return;
  if (!window.confirm("Delete this report from this browser?")) return;
  saveReports(getReports().filter(report => report.id !== id));
  renderReports();
});
searchInput.addEventListener("input", renderReports);
statusFilter.addEventListener("change", renderReports);
renderReports();
