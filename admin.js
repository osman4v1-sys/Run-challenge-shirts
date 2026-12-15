/* ============================================================================
 * THE RUN CHALLENGE — admin dashboard logic (Mary)
 * Login -> bearer token -> filterable table, status toggle, CSV export.
 * ========================================================================== */
(function () {
  "use strict";
  const C = window.RUN_CONFIG;
  const $ = (s) => document.querySelector(s);
  const tokenKey = "run_admin_token";

  const loginBox = $("#loginBox"), dashboard = $("#dashboard");

  /* Size filter options from config */
  const allSizes = [...new Set([...C.products.mens.sizes, ...C.products.womens.sizes])];
  allSizes.forEach(s => {
    const o = document.createElement("option"); o.value = s; o.textContent = `Size ${s}`;
    $("#fSize").appendChild(o);
  });
  C.pickupPoints.forEach(p => {
    const o = document.createElement("option"); o.value = p.id; o.textContent = p.label;
    $("#fPickup").appendChild(o);
  });

  async function api(path, opts = {}) {
    const res = await fetch(path, {
      ...opts,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionStorage.getItem(tokenKey)}`, ...(opts.headers || {}) },
    });
    if (res.status === 401) { logout(); throw new Error("Session expired — please log in again."); }
    return res;
  }

  function logout() {
    sessionStorage.removeItem(tokenKey);
    dashboard.hidden = true; loginBox.hidden = false;
  }
  $("#logoutBtn").addEventListener("click", logout);

  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("#loginError").hidden = true;
    const res = await fetch("/api/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: $("#pw").value }),
    });
    const data = await res.json();
    if (!res.ok) {
      const err = $("#loginError");
      err.textContent = data.error || "Login failed."; err.hidden = false;
      return;
    }
    sessionStorage.setItem(tokenKey, data.token);
    loginBox.hidden = true; dashboard.hidden = false;
    loadOrders();
  });

  /* Resume session if token still valid */
  (async () => {
    if (!sessionStorage.getItem(tokenKey)) return;
    try { const r = await api("/api/orders?status=pending"); if (r.ok) { loginBox.hidden = true; dashboard.hidden = false; loadOrders(); } } catch {}
  })();

  /* ------------------------------ Data table ---------------------------- */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const typeLabel = { individual: "Individual", team: "Team", company: "Company" };

  async function loadOrders() {
    const q = new URLSearchParams();
    const map = { fType: "customer_type", fCompany: "company", fPickup: "pickup_point", fSize: "size", fStatus: "status", fSearch: "q" };
    for (const [id, key] of Object.entries(map)) {
      const v = $("#" + id).value.trim();
      if (v) q.set(key, v);
    }
    const res = await api("/api/orders?" + q.toString());
    const { orders } = await res.json();

    /* stats */
    const total = orders.reduce((s, o) => s + JSON.parse(o.items).reduce((a, i) => a + i.qty, 0), 0);
    $("#stats").innerHTML =
      `<div class="stat-chip"><span>${orders.length}</span>orders shown</div>` +
      `<div class="stat-chip"><span>${total}</span>shirts</div>` +
      `<div class="stat-chip"><span>${orders.filter(o => o.status === "pending").length}</span>pending</div>` +
      `<div class="stat-chip"><span>${orders.filter(o => o.status === "fulfilled").length}</span>fulfilled</div>`;

    const body = $("#ordersBody");
    body.innerHTML = orders.map(o => {
      const items = JSON.parse(o.items);
      const pickup = (C.pickupPoints.find(p => p.id === o.pickup_point) || {}).label || o.pickup_point;
      return `<tr>
        <td><strong>${esc(o.order_code)}</strong></td>
        <td>${esc(o.created_at)}</td>
        <td><span class="badge badge-type">${typeLabel[o.customer_type] || esc(o.customer_type)}</span></td>
        <td>${esc(o.full_name)}${o.team_name ? `<br><small>Team: ${esc(o.team_name)}</small>` : ""}</td>
        <td>${esc(o.email)}${o.company_phone ? `<br><small>${esc(o.company_phone)}</small>` : ""}</td>
        <td>${esc(o.company_name || "—")}${o.company_address ? `<br><small>${esc(o.company_address)}</small>` : ""}</td>
        <td>${esc(pickup)}${o.delivery_address ? `<br><small>${esc(o.delivery_address)}</small>` : ""}</td>
        <td>${items.map(i => `${i.gender === "mens" ? "M" : "W"} ${esc(i.size)} × ${i.qty}`).join("<br>")}</td>
        <td><span class="badge badge-${o.status}">${o.status}</span></td>
        <td><button class="status-toggle ${o.status}" data-id="${o.id}" data-next="${o.status === "pending" ? "fulfilled" : "pending"}">
          ${o.status === "pending" ? "✔ Mark as Fulfilled" : "↩ Back to Pending"}
        </button></td>
      </tr>`;
    }).join("");
    $("#noOrders").hidden = orders.length > 0;
  }

  document.querySelectorAll(".filters select, .filters input").forEach(el =>
    el.addEventListener(el.tagName === "SELECT" ? "change" : "input", debounce(loadOrders, 300)));
  $("#fReset").addEventListener("click", () => {
    document.querySelectorAll(".filters select").forEach(s => (s.value = ""));
    document.querySelectorAll(".filters input").forEach(i => (i.value = ""));
    loadOrders();
  });

  /* Status toggle */
  $("#ordersBody").addEventListener("click", async (e) => {
    const btn = e.target.closest(".status-toggle");
    if (!btn) return;
    btn.disabled = true;
    await api(`/api/orders/${btn.dataset.id}/status`, {
      method: "PATCH", body: JSON.stringify({ status: btn.dataset.next }),
    });
    loadOrders();
  });

  /* CSV export (fetches with token, downloads as file) */
  $("#exportBtn").addEventListener("click", async () => {
    const res = await api("/api/orders/export.csv");
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `run-preorders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  function debounce(fn, ms) {
    let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  }
})();
