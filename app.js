const state = {
  overview: null,
  events: [],
  clubs: []
};

const API_BASE = getApiBase();

document.addEventListener("DOMContentLoaded", () => {
  setupSession();
  setupNavigation();

  const page = document.body.dataset.page;
  const handlers = {
    home: loadHome,
    dashboard: loadDashboard,
    events: loadEvents,
    clubs: loadClubs,
    budget: loadBudget,
    analytics: loadAnalytics,
    admin: loadAdmin
  };

  if (handlers[page]) {
    handlers[page]();
  }
});

async function api(path, options = {}) {
  const config = {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json"
    }
  };

  if (options.body) {
    config.body = JSON.stringify(options.body);
  }

  const response = await fetch(`${API_BASE}${path}`, config);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

function getApiBase() {
  const saved = localStorage.getItem("sauApiBase");
  if (saved) {
    return saved.replace(/\/$/, "");
  }

  if (window.location.protocol === "file:") {
    return "http://localhost:3000";
  }

  if (window.location.port && window.location.port !== "3000") {
    return "http://localhost:3000";
  }

  return "";
}

function setupSession() {
  const chip = document.getElementById("sessionChip");
  if (!chip) return;

  const session = JSON.parse(localStorage.getItem("sauSession") || "null");
  chip.textContent = session ? `${session.name} | ${session.role}` : "Guest";
}

function setupNavigation() {
  const page = document.body.dataset.page;
  document.querySelectorAll("[data-nav]").forEach((link) => {
    if (link.dataset.nav === page) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    }
  });
}

function money(value) {
  return `INR ${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Number(value || 0))}`;
}

function dateLabel(value) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(new Date(`${value}T00:00:00`));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setText(id, value) {
  const node = document.getElementById(id);
  if (node) node.textContent = value;
}

function setMessage(id, text, type = "success") {
  const node = document.getElementById(id);
  if (!node) return;

  node.textContent = text;
  node.className = `form-message ${type}`;
}

function statusPill(value, label) {
  const status = String(value || "").toLowerCase();
  const text = label || status.charAt(0).toUpperCase() + status.slice(1);
  return `<span class="status-pill ${escapeHtml(status)}">${escapeHtml(text)}</span>`;
}

function emptyState(text) {
  return `<p class="empty-state">${escapeHtml(text)}</p>`;
}

function sortedByDate(events) {
  return [...events].sort((a, b) => new Date(a.date) - new Date(b.date));
}

function shortClubName(name) {
  return String(name)
    .replace("Technology and Innovation Club", "Tech")
    .replace("Debate and Literary Society", "Literary")
    .replace("Community Outreach Cell", "Outreach")
    .replace("Music and Performing Arts Club", "Music")
    .replace("Cultural Club", "Cultural")
    .replace("Sports Club", "Sports");
}

async function loadOverview() {
  state.overview = await api("/api/admin/overview");
  state.events = state.overview.events;
  state.clubs = state.overview.clubs;
  return state.overview;
}

function fillClubSelect(selectId, clubs) {
  const select = document.getElementById(selectId);
  if (!select) return;

  select.innerHTML = clubs
    .map((club) => `<option value="${escapeHtml(club.id)}">${escapeHtml(club.name)}</option>`)
    .join("");
}

function fillEventSelect(selectId, events) {
  const select = document.getElementById(selectId);
  if (!select) return;

  select.innerHTML = events.length
    ? events
        .map((event) => `<option value="${escapeHtml(event.id)}">${escapeHtml(event.title)} | ${escapeHtml(event.clubName)}</option>`)
        .join("")
    : '<option value="">No approved events</option>';
}

async function loadHome() {
  try {
    const clubs = await api("/api/clubs");
    fillClubSelect("registrationClub", clubs.clubs);
  } catch (error) {
    setMessage("authMessage", error.message, "error");
  }

  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");

  loginForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = Object.fromEntries(new FormData(loginForm).entries());

    try {
      const data = await api("/api/auth/login", {
        method: "POST",
        body: formData
      });
      localStorage.setItem("sauSession", JSON.stringify(data.user));
      setMessage("authMessage", "Signed in. Opening dashboard.", "success");
      window.location.href = "dashboard.html";
    } catch (error) {
      setMessage("authMessage", error.message, "error");
    }
  });

  registerForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const formData = Object.fromEntries(new FormData(registerForm).entries());

    try {
      const data = await api("/api/auth/register", {
        method: "POST",
        body: formData
      });
      localStorage.setItem("sauSession", JSON.stringify(data.user));
      registerForm.reset();
      setMessage("authMessage", data.message, "success");
    } catch (error) {
      setMessage("authMessage", error.message, "error");
    }
  });
}

async function loadDashboard() {
  try {
    const data = await loadOverview();
    setText("metricTotalBudget", money(data.totalBudget));
    setText("metricSpent", money(data.spent));
    setText("metricPending", data.pendingProposalCount);
    setText("metricPayments", data.pendingPaymentCount);

    const upcoming = sortedByDate(data.events.filter((event) => event.status === "approved")).slice(0, 4);
    document.getElementById("dashboardUpcoming").innerHTML = upcoming.length
      ? upcoming.map(renderEventCard).join("")
      : emptyState("No upcoming approved events.");

    const queue = sortedByDate(data.events.filter((event) => event.status === "pending")).slice(0, 5);
    document.getElementById("dashboardQueue").innerHTML = queue.length
      ? queue
          .map(
            (event) => `
              <article class="event-card">
                <header>
                  <h3>${escapeHtml(event.title)}</h3>
                  ${statusPill(event.status)}
                </header>
                <div class="meta-grid">
                  <div class="meta-item"><span>Club</span><strong>${escapeHtml(event.clubName)}</strong></div>
                  <div class="meta-item"><span>Requested</span><strong>${money(event.requestedAmount)}</strong></div>
                </div>
              </article>
            `
          )
          .join("")
      : emptyState("No pending proposals.");

    document.getElementById("dashboardBudgetRows").innerHTML = data.budgetRows
      .map(
        (row) => `
          <tr>
            <td>${escapeHtml(row.clubName)}</td>
            <td>${money(row.assignedBudget)}</td>
            <td>${money(row.spent)}</td>
            <td>${money(row.pendingRequests + row.awaitingPayment)}</td>
            <td>${money(row.remainingBudget)}</td>
          </tr>
        `
      )
      .join("");
  } catch (error) {
    document.querySelector(".workspace").insertAdjacentHTML("beforeend", emptyState(error.message));
  }
}

async function loadEvents() {
  try {
    const [eventsData, clubsData] = await Promise.all([api("/api/events"), api("/api/clubs")]);
    state.events = eventsData.events;
    state.clubs = clubsData.clubs;

    fillClubSelect("proposalClub", state.clubs);
    fillEventSelect(
      "registrationEvent",
      sortedByDate(state.events.filter((event) => event.status === "approved"))
    );
    renderEventsPage();
    bindEventForms();
  } catch (error) {
    setMessage("proposalMessage", error.message, "error");
  }
}

function bindEventForms() {
  const proposalForm = document.getElementById("proposalForm");
  const registrationForm = document.getElementById("eventRegistrationForm");

  if (proposalForm && !proposalForm.dataset.bound) {
    proposalForm.dataset.bound = "true";
    const dateInput = proposalForm.querySelector('input[name="date"]');
    if (dateInput) {
      dateInput.min = new Date().toISOString().slice(0, 10);
    }

    proposalForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = Object.fromEntries(new FormData(proposalForm).entries());

      try {
        const data = await api("/api/events", {
          method: "POST",
          body: formData
        });
        proposalForm.reset();
        setMessage("proposalMessage", data.message, "success");
        await loadEvents();
      } catch (error) {
        setMessage("proposalMessage", error.message, "error");
      }
    });
  }

  if (registrationForm && !registrationForm.dataset.bound) {
    registrationForm.dataset.bound = "true";
    registrationForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formData = Object.fromEntries(new FormData(registrationForm).entries());

      if (!formData.eventId) {
        setMessage("registrationMessage", "Select an approved event.", "error");
        return;
      }

      try {
        const data = await api(`/api/events/${encodeURIComponent(formData.eventId)}/register`, {
          method: "POST",
          body: formData
        });
        registrationForm.reset();
        setMessage("registrationMessage", data.message, "success");
        await loadEvents();
      } catch (error) {
        setMessage("registrationMessage", error.message, "error");
      }
    });
  }
}

function renderEventsPage() {
  const upcoming = sortedByDate(state.events.filter((event) => event.status === "approved"));
  const ledger = sortedByDate(state.events);

  document.getElementById("upcomingEvents").innerHTML = upcoming.length
    ? upcoming.map(renderEventCard).join("")
    : emptyState("No approved events yet.");

  document.getElementById("proposalLedger").innerHTML = ledger.length
    ? ledger.map(renderProposalCard).join("")
    : emptyState("No event proposals yet.");
}

function renderEventCard(event) {
  const paymentLabel =
    event.paymentStatus === "approved"
      ? "Paid"
      : event.paymentStatus === "rejected"
        ? "Payment rejected"
        : "Payment pending";

  return `
    <article class="event-card">
      <header>
        <h3>${escapeHtml(event.title)}</h3>
        ${statusPill(event.paymentStatus, paymentLabel)}
      </header>
      <div class="meta-grid">
        <div class="meta-item"><span>Club</span><strong>${escapeHtml(event.clubName)}</strong></div>
        <div class="meta-item"><span>Date</span><strong>${dateLabel(event.date)}</strong></div>
        <div class="meta-item"><span>Venue</span><strong>${escapeHtml(event.venue)}</strong></div>
        <div class="meta-item"><span>Approved amount</span><strong>${money(event.approvedAmount || event.requestedAmount)}</strong></div>
        <div class="meta-item"><span>Registration</span><strong>${escapeHtml(event.registrationMode)}</strong></div>
        <div class="meta-item"><span>Registered</span><strong>${event.registrations.length}</strong></div>
      </div>
      <p class="note">${escapeHtml(event.proposalNote)}</p>
    </article>
  `;
}

function renderProposalCard(event) {
  return `
    <article class="event-card">
      <header>
        <h3>${escapeHtml(event.title)}</h3>
        ${statusPill(event.status)}
      </header>
      <div class="meta-grid">
        <div class="meta-item"><span>Club</span><strong>${escapeHtml(event.clubName)}</strong></div>
        <div class="meta-item"><span>Date</span><strong>${dateLabel(event.date)}</strong></div>
        <div class="meta-item"><span>Requested</span><strong>${money(event.requestedAmount)}</strong></div>
        <div class="meta-item"><span>Payment</span><strong>${escapeHtml(event.paymentStatus)}</strong></div>
      </div>
      <p class="note">${escapeHtml(event.adminNote || event.proposalNote)}</p>
    </article>
  `;
}

async function loadClubs() {
  try {
    const data = await api("/api/clubs");
    document.getElementById("clubGrid").innerHTML = data.clubs
      .map(
        (club) => `
          <article class="club-card">
            <header>
              <div>
                <h3>${escapeHtml(club.name)}</h3>
                <p class="note">${escapeHtml(club.category)}</p>
              </div>
              ${statusPill("info", `${club.eventCount} events`)}
            </header>
            <div class="club-head">
              <span>Club head</span>
              <strong>${escapeHtml(club.head)}</strong>
              <a href="mailto:${escapeHtml(club.email)}">${escapeHtml(club.email)}</a>
            </div>
            <div class="club-stats">
              <div><span>Assigned</span><strong>${money(club.assignedBudget)}</strong></div>
              <div><span>Members</span><strong>${club.members}</strong></div>
              <div><span>Office</span><strong>${escapeHtml(club.office)}</strong></div>
            </div>
          </article>
        `
      )
      .join("");
  } catch (error) {
    document.getElementById("clubGrid").innerHTML = emptyState(error.message);
  }
}

async function loadBudget() {
  try {
    const data = await loadOverview();
    setText("budgetTotal", money(data.totalBudget));
    setText("budgetSpent", money(data.spent));
    setText("budgetPending", money(data.pendingRequests + data.awaitingPayment));
    setText("budgetAvailable", money(data.availableBudget));

    document.getElementById("budgetList").innerHTML = data.budgetRows.map(renderBudgetRow).join("");
  } catch (error) {
    document.getElementById("budgetList").innerHTML = emptyState(error.message);
  }
}

function renderBudgetRow(row) {
  const used = Math.min(row.utilizationRate, 100);

  return `
    <article class="budget-row-card">
      <header>
        <div>
          <h3>${escapeHtml(row.clubName)}</h3>
          <p class="note">Head: ${escapeHtml(row.head)}</p>
        </div>
        ${statusPill("info", `${used}% used`)}
      </header>
      <div class="budget-values">
        <div><span>Assigned</span><strong>${money(row.assignedBudget)}</strong></div>
        <div><span>Paid</span><strong>${money(row.spent)}</strong></div>
        <div><span>Awaiting payment</span><strong>${money(row.awaitingPayment)}</strong></div>
        <div><span>Pending request</span><strong>${money(row.pendingRequests)}</strong></div>
      </div>
      <div class="budget-meter" aria-label="${escapeHtml(row.clubName)} utilization">
        <span style="width: ${used}%"></span>
      </div>
    </article>
  `;
}

async function loadAnalytics() {
  try {
    const data = await loadOverview();
    drawAnalytics(data);
    renderPipeline(data.events);
    window.addEventListener("resize", () => drawAnalytics(data));
  } catch (error) {
    document.querySelector(".workspace").insertAdjacentHTML("beforeend", emptyState(error.message));
  }
}

function renderPipeline(events) {
  const counts = [
    ["Approved events", events.filter((event) => event.status === "approved").length],
    ["Pending proposals", events.filter((event) => event.status === "pending").length],
    ["Rejected proposals", events.filter((event) => event.status === "rejected").length],
    ["Payment pending", events.filter((event) => event.status === "approved" && event.paymentStatus === "pending").length]
  ];

  document.getElementById("pipelineGrid").innerHTML = counts
    .map(
      ([label, value]) => `
        <article class="pipeline-card">
          <span>${escapeHtml(label)}</span>
          <strong>${value}</strong>
        </article>
      `
    )
    .join("");
}

function drawAnalytics(data) {
  drawBudgetChart(document.getElementById("budgetChart"), data.budgetRows);
  drawStatusChart(document.getElementById("statusChart"), data);
  renderStatusLegend(data);
}

function prepareCanvas(canvas, height = 360) {
  if (!canvas) return null;

  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(canvas.parentElement.clientWidth - 2, 320);
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return { ctx, width, height };
}

function drawBudgetChart(canvas, rows) {
  const prepared = prepareCanvas(canvas, 360);
  if (!prepared) return;

  const { ctx, width, height } = prepared;
  const padding = { top: 28, right: 20, bottom: 62, left: 58 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const maxValue = Math.max(...rows.map((row) => row.assignedBudget), 1);
  const groupWidth = chartWidth / rows.length;
  const barWidth = Math.max(8, Math.min(18, groupWidth / 5));
  const colors = ["#0e6a5d", "#b2822f", "#7d3333"];

  ctx.strokeStyle = "#d9d4c9";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padding.left, padding.top);
  ctx.lineTo(padding.left, padding.top + chartHeight);
  ctx.lineTo(width - padding.right, padding.top + chartHeight);
  ctx.stroke();

  rows.forEach((row, index) => {
    const baseX = padding.left + index * groupWidth + groupWidth / 2;
    const values = [row.assignedBudget, row.spent + row.awaitingPayment, row.pendingRequests];

    values.forEach((value, valueIndex) => {
      const barHeight = (value / maxValue) * chartHeight;
      const x = baseX + (valueIndex - 1) * (barWidth + 4) - barWidth / 2;
      const y = padding.top + chartHeight - barHeight;
      ctx.fillStyle = colors[valueIndex];
      ctx.fillRect(x, y, barWidth, barHeight);
    });

    ctx.save();
    ctx.translate(baseX, height - 20);
    ctx.rotate(-Math.PI / 8);
    ctx.fillStyle = "#687066";
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(shortClubName(row.clubName), 12, 0);
    ctx.restore();
  });

  ctx.fillStyle = "#687066";
  ctx.font = "12px Segoe UI, sans-serif";
  ctx.textAlign = "right";
  for (let step = 0; step <= 4; step += 1) {
    const value = (maxValue / 4) * step;
    const y = padding.top + chartHeight - (value / maxValue) * chartHeight;
    ctx.fillText(`${Math.round(value / 1000)}k`, padding.left - 10, y + 4);
    ctx.strokeStyle = step === 0 ? "#d9d4c9" : "#eee9df";
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();
  }

  drawLegend(ctx, padding.left, 18, [
    ["Assigned", colors[0]],
    ["Paid/committed", colors[1]],
    ["Pending", colors[2]]
  ]);
}

function drawLegend(ctx, x, y, items) {
  let offset = 0;
  ctx.font = "12px Segoe UI, sans-serif";
  ctx.textAlign = "left";
  items.forEach(([label, color]) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + offset, y - 9, 12, 12);
    ctx.fillStyle = "#687066";
    ctx.fillText(label, x + offset + 18, y + 1);
    offset += ctx.measureText(label).width + 46;
  });
}

function drawStatusChart(canvas, data) {
  const prepared = prepareCanvas(canvas, 300);
  if (!prepared) return;

  const { ctx, width, height } = prepared;
  const items = statusItems(data);
  const total = items.reduce((sum, item) => sum + item.value, 0) || 1;
  const radius = Math.min(width, height) * 0.32;
  const centerX = width / 2;
  const centerY = height / 2;
  let start = -Math.PI / 2;

  items.forEach((item) => {
    const angle = (item.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, start, start + angle);
    ctx.closePath();
    ctx.fillStyle = item.color;
    ctx.fill();
    start += angle;
  });

  ctx.beginPath();
  ctx.fillStyle = "#fbfaf7";
  ctx.arc(centerX, centerY, radius * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#20231f";
  ctx.font = "700 20px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(money(data.totalBudget).replace("INR ", ""), centerX, centerY - 2);
  ctx.fillStyle = "#687066";
  ctx.font = "12px Segoe UI, sans-serif";
  ctx.fillText("assigned", centerX, centerY + 18);
}

function statusItems(data) {
  const availableAfterRequests = Math.max(
    data.totalBudget - data.spent - data.awaitingPayment - data.pendingRequests,
    0
  );

  return [
    { label: "Approved payments", value: data.spent, color: "#0e6a5d" },
    { label: "Awaiting payment", value: data.awaitingPayment, color: "#b2822f" },
    { label: "Pending proposals", value: data.pendingRequests, color: "#7d3333" },
    { label: "Available balance", value: availableAfterRequests, color: "#365f78" }
  ];
}

function renderStatusLegend(data) {
  const legend = document.getElementById("statusLegend");
  if (!legend) return;

  legend.innerHTML = statusItems(data)
    .map(
      (item) => `
        <div class="legend-item">
          <span class="legend-swatch" style="background: ${item.color}"></span>
          <span>${escapeHtml(item.label)}: ${money(item.value)}</span>
        </div>
      `
    )
    .join("");
}

async function loadAdmin() {
  bindAdminActions();
  await refreshAdmin();
}

function bindAdminActions() {
  const proposalQueue = document.getElementById("proposalQueue");
  const paymentQueue = document.getElementById("paymentQueue");

  if (proposalQueue && !proposalQueue.dataset.bound) {
    proposalQueue.dataset.bound = "true";
    proposalQueue.addEventListener("click", handleAdminClick);
  }

  if (paymentQueue && !paymentQueue.dataset.bound) {
    paymentQueue.dataset.bound = "true";
    paymentQueue.addEventListener("click", handleAdminClick);
  }
}

async function refreshAdmin() {
  try {
    const data = await loadOverview();
    setText("adminPendingCount", data.pendingProposalCount);
    setText("adminPaymentCount", data.pendingPaymentCount);
    setText("adminPendingAmount", money(data.pendingRequests + data.awaitingPayment));
    setText("adminSpentAmount", money(data.spent));

    const proposals = sortedByDate(data.events.filter((event) => event.status === "pending"));
    const payments = sortedByDate(
      data.events.filter((event) => event.status === "approved" && event.paymentStatus === "pending")
    );

    document.getElementById("proposalQueue").innerHTML = proposals.length
      ? proposals.map(renderAdminProposal).join("")
      : emptyState("No proposals waiting for review.");

    document.getElementById("paymentQueue").innerHTML = payments.length
      ? payments.map(renderAdminPayment).join("")
      : emptyState("No payments waiting for approval.");
  } catch (error) {
    setMessage("adminMessage", error.message, "error");
  }
}

function renderAdminProposal(event) {
  return `
    <article class="admin-card" data-id="${escapeHtml(event.id)}">
      <header>
        <div>
          <h3>${escapeHtml(event.title)}</h3>
          <p class="note">${escapeHtml(event.clubName)} | ${dateLabel(event.date)}</p>
        </div>
        ${statusPill(event.status)}
      </header>
      <div class="meta-grid">
        <div class="meta-item"><span>Requested</span><strong>${money(event.requestedAmount)}</strong></div>
        <div class="meta-item"><span>Participants</span><strong>${event.expectedParticipants}</strong></div>
      </div>
      <p class="note">${escapeHtml(event.proposalNote)}</p>
      <div class="form-grid two">
        <label>
          Approved amount
          <input type="number" min="0" value="${event.requestedAmount}" data-field="approvedAmount">
        </label>
        <label>
          Admin note
          <textarea rows="3" data-field="note" placeholder="Approval or rejection note"></textarea>
        </label>
      </div>
      <div class="btn-row">
        <button class="btn primary" data-action="approve-proposal" type="button">Approve Event</button>
        <button class="btn danger" data-action="reject-proposal" type="button">Reject</button>
      </div>
    </article>
  `;
}

function renderAdminPayment(event) {
  return `
    <article class="admin-card" data-id="${escapeHtml(event.id)}">
      <header>
        <div>
          <h3>${escapeHtml(event.title)}</h3>
          <p class="note">${escapeHtml(event.clubName)} | ${dateLabel(event.date)}</p>
        </div>
        ${statusPill(event.paymentStatus, "Payment pending")}
      </header>
      <div class="meta-grid">
        <div class="meta-item"><span>Requested</span><strong>${money(event.requestedAmount)}</strong></div>
        <div class="meta-item"><span>Approved</span><strong>${money(event.approvedAmount)}</strong></div>
      </div>
      <div class="form-grid two">
        <label>
          Payment amount
          <input type="number" min="0" value="${event.approvedAmount || event.requestedAmount}" data-field="approvedAmount">
        </label>
        <label>
          Payment note
          <textarea rows="3" data-field="note" placeholder="Payment clearance note"></textarea>
        </label>
      </div>
      <div class="btn-row">
        <button class="btn primary" data-action="approve-payment" type="button">Approve Payment</button>
        <button class="btn warning" data-action="reject-payment" type="button">Hold Payment</button>
      </div>
    </article>
  `;
}

async function handleAdminClick(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const card = button.closest(".admin-card");
  const id = card?.dataset.id;
  if (!id) return;

  const amount = Number(card.querySelector('[data-field="approvedAmount"]')?.value || 0);
  const note = card.querySelector('[data-field="note"]')?.value || "";
  const action = button.dataset.action;

  try {
    if (action === "approve-proposal" || action === "reject-proposal") {
      await api(`/api/admin/events/${encodeURIComponent(id)}/review`, {
        method: "PATCH",
        body: {
          decision: action === "approve-proposal" ? "approved" : "rejected",
          approvedAmount: amount,
          note
        }
      });
    }

    if (action === "approve-payment" || action === "reject-payment") {
      await api(`/api/admin/payments/${encodeURIComponent(id)}/review`, {
        method: "PATCH",
        body: {
          decision: action === "approve-payment" ? "approved" : "rejected",
          approvedAmount: amount,
          note
        }
      });
    }

    setMessage("adminMessage", "Administration record updated.", "success");
    await refreshAdmin();
  } catch (error) {
    setMessage("adminMessage", error.message, "error");
  }
}
