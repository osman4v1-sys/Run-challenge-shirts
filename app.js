/* ============================================================================
 * THE RUN CHALLENGE — storefront logic
 * - 3-tier customer flow (selector + ?mode=team / ?mode=company URL param)
 * - multi-shirt/multi-size order lines
 * - searchable company dropdown with auto-fill
 * - pickup point dropdown with schedule notes
 * - NO PAYMENT: submission is a reservation saved to the database
 * ========================================================================== */
(function () {
  "use strict";
  const C = window.RUN_CONFIG;

  const $ = (sel) => document.querySelector(sel);
  const params = new URLSearchParams(location.search);
  let mode = ["team", "company"].includes(params.get("mode")) ? params.get("mode") : "individual";

  /* --------------------------- Hero (from config) ----------------------- */
  $("#heroBadge").textContent = C.hero.badge;
  $("#heroTitleA").textContent = C.hero.titleA;
  $("#heroTitleHighlight").textContent = C.hero.titleHighlight;
  $("#heroSubtitle").textContent = C.hero.subtitle;
  $("#heroDeadline").textContent = C.hero.deadlineLine;
  $("#heroShipping").textContent = C.hero.shippingLine;
  const heroCta = $("#heroCta");
  heroCta.textContent = C.hero.cta;
  $("#year").textContent = new Date().getFullYear();

  /* Mobile nav */
  $("#navToggle").addEventListener("click", () => $(".main-nav").classList.toggle("open"));
  $(".main-nav").addEventListener("click", (e) => { if (e.target.tagName === "A") $(".main-nav").classList.remove("open"); });

  /* ------------------------------ Products ------------------------------ */
  const grid = $("#productGrid");
  [["mens", "Men's"], ["womens", "Women's"]].forEach(([key, label]) => {
    const p = C.products[key];
    const card = document.createElement("div");
    card.className = "product-card";
    card.innerHTML = `
      <img src="${p.image}" alt="${p.name} — placeholder photo" loading="lazy" />
      <div class="product-card-body">
        <h3>${p.name}</h3>
        <p>2027 Challenge shirt · RUN logo on the front · sizes ${p.sizes.join(" / ")}</p>
        <button class="btn btn-ghost pick-shirt" data-gender="${key}">Reserve a ${label} shirt ↓</button>
      </div>`;
    grid.appendChild(card);
  });
  grid.addEventListener("click", (e) => {
    const btn = e.target.closest(".pick-shirt");
    if (!btn) return;
    const line = document.querySelector(".shirt-line");
    if (line) { line.querySelector(".gender-select").value = btn.dataset.gender; line.dispatchEvent(new Event("change", { bubbles: true })); }
    document.getElementById("preorder").scrollIntoView({ behavior: "smooth" });
  });

  /* ---------------------------- Size chart modal ------------------------ */
  const buildChart = (el, rows) => {
    el.innerHTML = `<tr><th>Size</th><th>Chest (cm)</th><th>Length (cm)</th></tr>` +
      rows.map(r => `<tr><td><strong>${r.size}</strong></td><td>${r.chest}</td><td>${r.length}</td></tr>`).join("");
  };
  buildChart($("#chartWomens"), C.sizeChart.womens);
  buildChart($("#chartMens"), C.sizeChart.mens);
  const modal = $("#sizeChartModal");
  $("#openSizeChart").addEventListener("click", () => (modal.hidden = false));
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.closest("[data-close-modal]")) modal.hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") modal.hidden = true; });

  /* --------------------------- Mode tabs / flow ------------------------- */
  const tabs = document.querySelectorAll(".mode-tab");
  function setMode(m, fromUrl) {
    mode = m;
    tabs.forEach(t => t.classList.toggle("active", t.dataset.mode === m));
    $("#bulkCallouts").style.display = m === "individual" ? "" : "none";
    $("#teamRow").hidden = m !== "team";
    $("#companyBlock").hidden = m !== "company";
    document.querySelector('input[name="team_name"]').required = m === "team";
    document.querySelector('input[name="company_name"]').required = m === "company";
    if (fromUrl) {
      $("#modeTabs").scrollIntoView({ behavior: "smooth", block: "center" });
      toast(`You're using the ${m === "team" ? "Team" : "Company"} special link — bulk ordering is unlocked.`);
    }
  }
  tabs.forEach(t => t.addEventListener("click", () => setMode(t.dataset.mode)));
  setMode(mode, mode !== "individual");

  /* Bulk-order callout mailto buttons */
  const subject = encodeURIComponent("Bulk shirt pre-order link request — The RUN Challenge");
  const mailto = (kind) =>
    `mailto:${C.contactEmail}?subject=${subject}&body=${encodeURIComponent(
      `Hi RUN team,\n\nWe'd like to order Challenge shirts for our ${kind}. Please send us our dedicated bulk-order link.\n\nThanks!`)}`;
  $("#bulkMsg1").textContent = C.bulkOrderMessage;
  $("#bulkMsg2").textContent = C.bulkOrderMessage;
  $("#mailtoTeam").href = mailto("team");
  $("#mailtoCompany").href = mailto("company");

  /* ---------------------------- Shirt lines ----------------------------- */
  const linesEl = $("#shirtLines");
  function addLine(gender, size, qty) {
    const line = document.createElement("div");
    line.className = "shirt-line";
    line.innerHTML = `
      <label>Gender *
        <select class="gender-select" required>
          <option value="">—</option>
          <option value="mens">Men's</option>
          <option value="womens">Women's</option>
        </select>
      </label>
      <label>Size *<select class="size-select" required><option value="">—</option></select></label>
      <label>Quantity *<input class="qty-input" type="number" min="1" max="500" value="1" required /></label>
      <label>Line total<strong class="line-total">1</strong></label>
      <button type="button" class="line-remove" title="Remove line" aria-label="Remove line">✕</button>`;
    linesEl.appendChild(line);
    if (gender) line.querySelector(".gender-select").value = gender;
    renderSizes(line, size);
    if (qty) line.querySelector(".qty-input").value = qty;
    updateTotals();
  }
  function renderSizes(line, preselect) {
    const g = line.querySelector(".gender-select").value;
    const sel = line.querySelector(".size-select");
    sel.innerHTML = `<option value="">—</option>` +
      (g ? C.products[g].sizes.map(s => `<option>${s}</option>`).join("") : "");
    if (preselect) sel.value = preselect;
  }
  function lineData(line) {
    return {
      gender: line.querySelector(".gender-select").value,
      size: line.querySelector(".size-select").value,
      qty: Number(line.querySelector(".qty-input").value) || 0,
    };
  }
  function updateTotals() {
    let grand = 0;
    document.querySelectorAll(".shirt-line").forEach(line => {
      const qty = Number(line.querySelector(".qty-input").value) || 0;
      line.querySelector(".line-total").textContent = qty;
      grand += qty;
    });
    $("#grandTotal").textContent = grand;
  }
  linesEl.addEventListener("change", (e) => {
    const line = e.target.closest(".shirt-line");
    if (e.target.classList.contains("gender-select")) renderSizes(line);
    updateTotals();
  });
  linesEl.addEventListener("input", updateTotals);
  linesEl.addEventListener("click", (e) => {
    if (!e.target.classList.contains("line-remove")) return;
    e.target.closest(".shirt-line").remove();
    if (!document.querySelector(".shirt-line")) addLine();
    updateTotals();
  });
  $("#addLineBtn").addEventListener("click", () => { addLine(); });
  addLine(); // first line

  /* --------------------- Company dropdown + autofill -------------------- */
  const companySearch = $("#companySearch");
  const companyDropdown = $("#companyDropdown");
  const notListed = $("#companyNotListed");
  const cName = $("#companyName"), cAddr = $("#companyAddress"), cPhone = $("#companyPhone");

  function setCompanyFields(disabled) {
    [cName, cAddr, cPhone].forEach(i => (i.disabled = disabled));
    if (disabled) { cName.value = ""; cAddr.value = ""; cPhone.value = ""; }
  }
  setCompanyFields(true);

  function renderCompanyDropdown(filter) {
    const f = (filter || "").toLowerCase();
    const matches = C.companies.filter(c => c.name.toLowerCase().includes(f));
    companyDropdown.innerHTML = matches.length
      ? matches.map((c, i) =>
          `<div class="company-option" data-i="${C.companies.indexOf(c)}">${c.name}<small>${c.address}</small></div>`).join("")
      : `<div class="company-empty">No matching company — tick "My company isn't listed".</div>`;
    companyDropdown.hidden = false;
  }
  companySearch.addEventListener("focus", () => renderCompanyDropdown(companySearch.value));
  companySearch.addEventListener("input", () => { notListed.checked = false; setCompanyFields(true); renderCompanyDropdown(companySearch.value); });
  companyDropdown.addEventListener("mousedown", (e) => {
    const opt = e.target.closest(".company-option");
    if (!opt) return;
    const c = C.companies[Number(opt.dataset.i)];
    notListed.checked = false;
    companySearch.value = c.name;
    cName.value = c.name; cAddr.value = c.address; cPhone.value = c.phone;
    setCompanyFields(false);
    companyDropdown.hidden = true;
  });
  companySearch.addEventListener("blur", () => setTimeout(() => (companyDropdown.hidden = true), 150));
  notListed.addEventListener("change", () => {
    if (notListed.checked) { companySearch.value = ""; setCompanyFields(false); cName.focus(); }
    else setCompanyFields(true);
  });

  /* ---------------------------- Pickup points --------------------------- */
  const pickupSelect = $("#pickupSelect");
  const pickupNote = $("#pickupNote");
  const deliveryRow = $("#deliveryAddressRow");
  C.pickupPoints.forEach(p => {
    const o = document.createElement("option");
    o.value = p.id; o.textContent = p.label;
    pickupSelect.appendChild(o);
  });
  pickupSelect.addEventListener("change", () => {
    const p = C.pickupPoints.find(x => x.id === pickupSelect.value);
    if (!p) { pickupNote.hidden = true; deliveryRow.hidden = true; return; }
    pickupNote.innerHTML = p.address ? `<strong>${p.address}</strong><br>${p.schedule}` : p.schedule;
    pickupNote.hidden = false;
    deliveryRow.hidden = !p.needsAddress;
    $("#deliveryAddress").required = !!p.needsAddress;
  });

  /* ------------------------------ Submission ---------------------------- */
  const form = $("#orderForm");
  const errorsEl = $("#formErrors");
  function toast(msg) {
    errorsEl.hidden = false;
    errorsEl.innerHTML = `<ul><li>${msg}</li></ul>`;
    errorsEl.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorsEl.hidden = true;
    const lines = [...document.querySelectorAll(".shirt-line")].map(lineData).filter(l => l.gender || l.size || l.qty);
    const payload = {
      customer_type: mode,
      full_name: form.full_name.value,
      email: form.email.value,
      team_name: mode === "team" ? form.team_name.value : "",
      company_name: mode === "company" ? cName.value : "",
      company_address: mode === "company" ? cAddr.value : "",
      company_phone: mode === "company" ? cPhone.value : "",
      pickup_point: pickupSelect.value,
      delivery_address: deliveryRow.hidden ? "" : $("#deliveryAddress").value,
      items: lines,
      terms: $("#termsBox").checked,
      notes: "",
    };
    const btn = $("#submitBtn");
    btn.disabled = true; btn.textContent = "Submitting…";
    try {
      const res = await fetch("/api/orders", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error((data.errors || [data.error || "Something went wrong"]).join("<br>• "));
      showConfirmation(data.orderId, payload);
    } catch (err) {
      errorsEl.hidden = false;
      errorsEl.innerHTML = `<ul><li>${String(err.message).split("<br>• ").join("</li><li>")}</li></ul>`;
      errorsEl.scrollIntoView({ behavior: "smooth", block: "center" });
    } finally {
      btn.disabled = false; btn.textContent = "Submit Pre-Order Reservation";
    }
  });

  function showConfirmation(orderId, p) {
    const pickup = C.pickupPoints.find(x => x.id === p.pickup_point);
    const totalQty = p.items.reduce((s, i) => s + i.qty, 0);
    $("#confOrderId").textContent = orderId;
    $("#confSummary").innerHTML = `<dl>
      <dt>Name</dt><dd>${escapeHtml(p.full_name)}</dd>
      <dt>Email</dt><dd>${escapeHtml(p.email)}</dd>
      ${p.team_name ? `<dt>Team</dt><dd>${escapeHtml(p.team_name)}</dd>` : ""}
      ${p.company_name ? `<dt>Company</dt><dd>${escapeHtml(p.company_name)}</dd>` : ""}
      <dt>Type</dt><dd>${mode[0].toUpperCase() + mode.slice(1)}</dd>
      <dt>Shirts</dt><dd>${p.items.map(i => `${i.gender === "mens" ? "Men's" : "Women's"} ${i.size} × ${i.qty}`).join("<br>")}</dd>
      <dt>Total</dt><dd>${totalQty} shirt${totalQty > 1 ? "s" : ""}</dd>
      <dt>Pickup / Delivery</dt><dd>${pickup ? escapeHtml(pickup.label) : ""}${p.delivery_address ? "<br>" + escapeHtml(p.delivery_address) : ""}</dd>
    </dl>`;
    form.hidden = true;
    $("#modeTabs").hidden = true;
    $("#bulkCallouts").hidden = true;
    const conf = $("#confirmation");
    conf.hidden = false;
    conf.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $("#newOrderBtn").addEventListener("click", () => location.assign(location.pathname));

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  document.addEventListener("click", (e) => {
  const btn = e.target.closest("button, [role='button'], span, div");
  const text = btn ? btn.textContent.trim() : "";
  const isCloseText = text === "×" || text === "✕" || text === "X" || text === "x";
  const modal = e.target.closest("[id*='modal' i], [class*='modal' i], [role='dialog']");

  if (modal && isCloseText) {
    e.preventDefault();
    e.stopPropagation();
    modal.classList.remove("open", "active", "is-open", "show", "visible");
    modal.style.setProperty("display", "none", "important");
  } else if (e.target.matches("[id*='modal' i], [class*='modal' i], [role='dialog']")) {
    e.target.classList.remove("open", "active", "is-open", "show", "visible");
    e.target.style.setProperty("display", "none", "important");
  }
}, true);
})();
