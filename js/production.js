window.THOMSPORT_PRODUCTION = (function () {
  const D = window.THOMSPORT_DATA;
  const S = window.THOMSPORT_STATE;

  let unlocked = sessionStorage.getItem("thomsport_prod_ok") === "1";
  let activeTab = "board"; // board | devis | fabrics

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderLock(container) {
    container.innerHTML = `
      <div class="container">
        <div class="card lock-card">
          <div class="admin-kicker" style="color:var(--orange);">Rayon Thomas (Atelier) &middot; Accès privé</div>
          <h2>Tableau de Tom (Atelier)</h2>
          <p>Suivi des commandes en couture, création de devis atelier (modèle simple / compliqué) et stock des rouleaux de tissus.</p>
          <form class="lock-form" id="prod-lock-form">
            <input type="password" id="prod-code-input" class="search-input" style="margin:0;text-align:center;letter-spacing:0.12em;" placeholder="Code atelier de Tom" autocomplete="off" required />
            <div class="lock-error" id="prod-lock-error"></div>
            <button type="submit" class="btn btn-primary btn-lg" id="prod-unlock-btn">Ouvrir le rayon de Thomas</button>
            <a href="#boutique" class="btn btn-outline btn-sm">Retour à la boutique</a>
          </form>
        </div>
      </div>
    `;

    document.getElementById("prod-lock-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("prod-code-input").value;
      const ok = await S.verifyAccessCode("production", input);
      if (ok) {
        unlocked = true;
        sessionStorage.setItem("thomsport_prod_ok", "1");
        render();
        S.showToast("Rayon Thomas ouvert");
      } else {
        document.getElementById("prod-lock-error").textContent = "Code atelier incorrect.";
      }
    });
  }

  function renderWorkshop(container) {
    const st = S.getState();
    const cols = [
      { key: "Reçue", title: "1. Reçues" },
      { key: "En couture", title: "2. En couture" },
      { key: "Flocage / Broderie", title: "3. Flocage / Broderie" },
      { key: "En livraison", title: "4. Prêtes / Livraison" }
    ];

    container.innerHTML = `
      <div class="container">
        <div class="admin-header-bar">
          <div>
            <div class="admin-kicker">Thom'Sport Atelier &middot; Rayon Thomas</div>
            <h1>Rayon Thomas — Couture, Devis, Tissus &amp; Employés</h1>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <a href="#boutique" class="btn btn-outline-light btn-sm">Boutique</a>
            <button type="button" class="btn btn-outline-light btn-sm" id="prod-lock-btn">Verrouiller</button>
          </div>
        </div>

        <div class="tabs-bar">
          <button type="button" class="tab-btn ${activeTab === "board" ? "active" : ""}" data-ptab="board">File de Production (${st.orders.length})</button>
          <button type="button" class="tab-btn ${activeTab === "employees" ? "active" : ""}" data-ptab="employees">Employés &amp; Paie (${st.employees.length})</button>
          <button type="button" class="tab-btn ${activeTab === "devis" ? "active" : ""}" data-ptab="devis">Devis Atelier (Simple / Compliqué)</button>
          <button type="button" class="tab-btn ${activeTab === "fabrics" ? "active" : ""}" data-ptab="fabrics">Inventaire Tissus Atelier</button>
        </div>

        <div id="prod-tab-body"></div>
      </div>
    `;

    container.querySelectorAll("[data-ptab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.getAttribute("data-ptab");
        renderWorkshop(container);
      });
    });

    document.getElementById("prod-lock-btn").addEventListener("click", () => {
      unlocked = false;
      sessionStorage.removeItem("thomsport_prod_ok");
      render();
    });

    const body = document.getElementById("prod-tab-body");
    if (activeTab === "employees") {
      mountEmployeesManager(body);
    } else if (activeTab === "devis") {
      window.THOMSPORT_STOREFRONT.mountInternalQuoteBuilder(body, "tom", "Devis Atelier Thomas");
    } else if (activeTab === "board") {
      body.innerHTML = `
        <div class="kanban-grid">
          ${cols.map((col) => {
            const list = col.key === "En livraison"
              ? st.orders.filter((o) => o.status === "En livraison" || o.status === "Livrée")
              : st.orders.filter((o) => o.status === col.key);
            return `
              <div class="kanban-col">
                <h3><span>${col.title}</span><span>${list.length}</span></h3>
                ${list.length ? list.map((o) => {
                  const idx = D.ORDER_STATUSES.indexOf(o.status);
                  const nextStatus = idx >= 0 && idx < D.ORDER_STATUSES.length - 1 ? D.ORDER_STATUSES[idx + 1] : null;
                  return `
                    <article class="order-ticket">
                      <div style="display:flex;justify-content:space-between;gap:6px;">
                        <strong style="color:var(--navy);">${esc(o.id)}</strong>
                        <span class="stock-pill ${o.complexity === "complex" ? "stock-low" : "stock-ok"}">
                          ${o.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"}
                        </span>
                      </div>
                      <strong style="font-size:0.9rem;">${o.qty}x ${esc(o.productName)}</strong>
                      <div style="color:var(--text-muted);font-size:0.78rem;">Client : ${esc(o.customer)}</div>
                      <div style="color:var(--text-muted);font-size:0.78rem;">Tissu : <strong>${esc(o.fabricName)}</strong> · ${esc(o.color || "")}</div>
                      <div style="color:var(--text-muted);font-size:0.78rem;">Tailles : ${esc(o.sizeNotes || "—")}</div>
                      ${o.notes ? `<div style="background:var(--surface-alt);padding:6px 8px;border-radius:6px;font-size:0.76rem;">${esc(o.notes)}</div>` : ""}
                      ${nextStatus ? `<button type="button" class="btn btn-navy btn-sm" data-next-order="${o.id}" data-next-st="${nextStatus}">Passer à : ${nextStatus} &rarr;</button>` : `<span class="status-badge" style="text-align:center;">Terminée / Livrée</span>`}
                    </article>
                  `;
                }).join("") : `<p style="font-size:0.8rem;color:var(--text-muted);margin:6px 0;">Aucune fiche dans cette étape.</p>`}
              </div>
            `;
          }).join("")}
        </div>
      `;

      body.querySelectorAll("[data-next-order]").forEach((btn) => {
        btn.addEventListener("click", () => {
          S.updateOrderStatus(btn.getAttribute("data-next-order"), btn.getAttribute("data-next-st"));
          S.showToast("Étape atelier mise à jour !");
        });
      });
    } else {
      body.innerHTML = `
        <div class="card table-card">
          <div class="table-toolbar">
            <strong style="color:var(--navy);">Métrage des 11 tissus en atelier (mise à jour rapide)</strong>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Tissu</th>
                  <th>Articles concernés</th>
                  <th>Mètres en stock</th>
                  <th>Ajustement rapide</th>
                  <th>État</th>
                </tr>
              </thead>
              <tbody>
                ${st.fabrics.map((f) => {
                  const isLow = f.metersAvailable <= f.minAlertMeters;
                  return `
                    <tr>
                      <td>
                        <div class="td-product">
                          <img src="${esc(f.image)}" alt="${esc(f.name)}" />
                          <strong>${esc(f.name)}</strong>
                        </div>
                      </td>
                      <td>${esc(f.uses.join(", "))}</td>
                      <td><strong>${f.metersAvailable} m</strong> (${f.rolls} rouleaux)</td>
                      <td>
                        <div style="display:flex;gap:6px;">
                          <button type="button" class="btn btn-outline btn-sm" data-fab-delta="${f.id}" data-delta="-5">-5 m</button>
                          <button type="button" class="btn btn-outline btn-sm" data-fab-delta="${f.id}" data-delta="10">+10 m</button>
                        </div>
                      </td>
                      <td><span class="stock-pill ${isLow ? "stock-low" : "stock-ok"}">${isLow ? "Stock bas" : "OK"}</span></td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;

      body.querySelectorAll("[data-fab-delta]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const fid = btn.getAttribute("data-fab-delta");
          const delta = Number(btn.getAttribute("data-delta")) || 0;
          const fab = S.getFabricById(fid);
          if (!fab) return;
          S.updateFabricStock(fid, Math.max(0, fab.metersAvailable + delta), fab.rolls);
          S.showToast(`${fab.name} : ${Math.max(0, fab.metersAvailable)} m`);
        });
      });
    }
  }

  function printPayslip(emp) {
    const net = Math.max(0, (Number(emp.amount) || 0) + (Number(emp.bonus) || 0) - (Number(emp.advance) || 0));
    const win = window.open("", "_blank", "width=760,height=680");
    if (!win) { S.showToast("Autorisez les pop-ups pour imprimer la fiche de paie."); return; }
    win.document.write(`<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"><title>Fiche de Paie — ${esc(emp.name)}</title>
<style>
  body { font-family: Arial, sans-serif; color: #071226; margin: 36px; line-height: 1.5; }
  .head { display:flex; justify-content:space-between; border-bottom:3px solid #ff6b00; padding-bottom:14px; margin-bottom:22px; }
  .brand { font-size:22px; font-weight:800; } .brand span { color:#ff6b00; }
  table { width:100%; border-collapse:collapse; margin:18px 0; }
  th, td { border:1px solid #d5deeb; padding:10px 12px; text-align:left; font-size:14px; }
  th { background:#071226; color:#fff; }
  .net { text-align:right; font-size:20px; font-weight:800; color:#ff6b00; margin-top:12px; }
  .sign { display:flex; justify-content:space-between; margin-top:46px; font-size:13px; }
</style></head><body>
  <div class="head">
    <div><div class="brand">Thom'<span>Sport</span> COLLECTION</div><div>Atelier Cameroun · Reçu / Fiche de Paie</div></div>
    <div style="text-align:right;"><strong>Date :</strong> ${new Date().toISOString().slice(0, 10)}<br/><strong>Statut :</strong> ${esc(emp.status)}</div>
  </div>
  <p><strong>Employé :</strong> ${esc(emp.name)}<br/>
  <strong>Poste :</strong> ${esc(emp.role)}<br/>
  <strong>Téléphone :</strong> ${esc(emp.phone || "—")}<br/>
  <strong>Périodicité :</strong> ${esc(emp.frequency)} · <strong>Mode :</strong> ${esc(emp.payMethod)}</p>
  <table>
    <thead><tr><th>Désignation</th><th>Montant (FCFA)</th></tr></thead>
    <tbody>
      <tr><td>Salaire de base (${esc(emp.frequency)})</td><td>${S.formatFCFA(emp.amount)}</td></tr>
      <tr><td>Prime / Heures supplémentaires</td><td>+${S.formatFCFA(emp.bonus || 0)}</td></tr>
      <tr><td>Avance déjà perçue</td><td>-${S.formatFCFA(emp.advance || 0)}</td></tr>
    </tbody>
  </table>
  <div class="net">NET À PAYER : ${S.formatFCFA(net)}</div>
  ${emp.notes ? `<p style="font-size:13px;color:#475569;"><strong>Notes :</strong> ${esc(emp.notes)}</p>` : ""}
  <div class="sign"><div>Signature Atelier Thom'Sport</div><div>Signature Employé (${esc(emp.name)})</div></div>
  <script>window.onload = function(){ window.print(); };</script>
</body></html>`);
    win.document.close();
  }

  function printGlobalPayroll(employees) {
    const win = window.open("", "_blank", "width=920,height=720");
    if (!win) { S.showToast("Autorisez les pop-ups pour imprimer l'état de paie."); return; }
    const totalNet = employees.reduce((s, e) => s + Math.max(0, (Number(e.amount) || 0) + (Number(e.bonus) || 0) - (Number(e.advance) || 0)), 0);
    win.document.write(`<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"><title>État de Paie — Thom'Sport COLLECTION</title>
<style>
  body { font-family: Arial, sans-serif; color:#071226; margin:30px; font-size:13px; }
  .head { display:flex; justify-content:space-between; border-bottom:3px solid #ff6b00; padding-bottom:12px; margin-bottom:20px; }
  table { width:100%; border-collapse:collapse; }
  th, td { border:1px solid #cbd5e1; padding:8px 10px; text-align:left; }
  th { background:#071226; color:#fff; }
  .total { text-align:right; font-size:18px; font-weight:800; color:#ff6b00; margin-top:16px; }
</style></head><body>
  <div class="head">
    <div><strong style="font-size:20px;">Thom'<span style="color:#ff6b00;">Sport</span> COLLECTION</strong><br/>État de Paie de l'Atelier (${employees.length} employés)</div>
    <div style="text-align:right;">Date : ${new Date().toISOString().slice(0, 10)}</div>
  </div>
  <table>
    <thead><tr><th>Nom</th><th>Poste</th><th>Période</th><th>Base</th><th>Prime</th><th>Avance</th><th>Net FCFA</th><th>Statut</th></tr></thead>
    <tbody>
      ${employees.map((e) => {
        const net = Math.max(0, (Number(e.amount) || 0) + (Number(e.bonus) || 0) - (Number(e.advance) || 0));
        return `<tr><td><strong>${esc(e.name)}</strong></td><td>${esc(e.role)}</td><td>${esc(e.frequency)}</td><td>${S.formatFCFA(e.amount)}</td><td>${S.formatFCFA(e.bonus || 0)}</td><td>${S.formatFCFA(e.advance || 0)}</td><td><strong>${S.formatFCFA(net)}</strong></td><td>${esc(e.status)}</td></tr>`;
      }).join("")}
    </tbody>
  </table>
  <div class="total">TOTAL GÉNÉRAL NET : ${S.formatFCFA(totalNet)}</div>
  <script>window.onload = function(){ window.print(); };</script>
</body></html>`);
    win.document.close();
  }

  let showAddEmpForm = false;

  function mountEmployeesManager(el) {
    const employees = S.getState().employees || [];
    const roles = D.EMPLOYEE_ROLES || ["Couturier / Couturière", "Brodeur / Brodeuse", "Autre poste"];
    const freqs = D.PAY_FREQUENCIES || ["Par semaine", "Par mois", "Par jour", "À la pièce"];

    const empNet = (e) => Math.max(0, (Number(e.amount) || 0) + (Number(e.bonus) || 0) - (Number(e.advance) || 0));
    const totalWeekly = employees.filter((e) => e.frequency === "Par semaine").reduce((s, e) => s + empNet(e), 0);
    const totalMonthly = employees.filter((e) => e.frequency === "Par mois").reduce((s, e) => s + empNet(e), 0);
    const totalPaid = employees.filter((e) => e.status === "Payé").reduce((s, e) => s + empNet(e), 0);
    const totalPending = employees.filter((e) => e.status !== "Payé").reduce((s, e) => s + empNet(e), 0);

    el.innerHTML = `
      <div class="kpi-grid">
        <div class="card kpi-card">
          <div class="kpi-label">Employés enregistrés</div>
          <div class="kpi-value">${employees.length}</div>
          <div class="kpi-sub">Ajoutez autant d'employés que voulu</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Total Paie / Semaine</div>
          <div class="kpi-value">${S.formatFCFA(totalWeekly)}</div>
          <div class="kpi-sub">Employés payés à la semaine</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Total Paie / Mois</div>
          <div class="kpi-value">${S.formatFCFA(totalMonthly)}</div>
          <div class="kpi-sub">Employés payés au mois</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Reste à payer</div>
          <div class="kpi-value" style="color:var(--orange-hover);">${S.formatFCFA(totalPending)}</div>
          <div class="kpi-sub">Déjà payé : ${S.formatFCFA(totalPaid)}</div>
        </div>
      </div>

      <div class="card" style="padding:20px;margin-bottom:18px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <strong style="font-family:var(--font-display);font-size:1.05rem;color:var(--navy);">Gestion des Employés &amp; Salaires (Semaine / Mois / Jour)</strong>
            <div style="font-size:0.82rem;color:var(--text-muted);">Cliquez sur <strong>+ Ajouter un employé</strong> à chaque nouvelle embauche pour enregistrer son nom, son poste et son salaire.</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="toggle-add-emp-btn">${showAddEmpForm ? "Fermer le formulaire" : "+ Ajouter un employé"}</button>
            <button type="button" class="btn btn-navy btn-sm" id="print-all-payroll-btn">Imprimer État de Paie PDF</button>
          </div>
        </div>

        <form id="add-employee-form" class="quote-form" style="padding:18px 0 0;margin-top:16px;border-top:1px solid var(--border);box-shadow:none;" ${showAddEmpForm ? "" : "hidden"}>
          <div class="form-row-3">
            <div class="field">
              <label for="emp-name">Nom complet de l'employé</label>
              <input type="text" id="emp-name" placeholder="Ex : Paul N." required />
            </div>
            <div class="field">
              <label for="emp-role">Poste à l'atelier</label>
              <select id="emp-role">${roles.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join("")}</select>
            </div>
            <div class="field">
              <label for="emp-phone">Téléphone</label>
              <input type="tel" id="emp-phone" placeholder="+237 6XX XX XX XX" />
            </div>
          </div>
          <div class="form-row-3">
            <div class="field">
              <label for="emp-freq">Période de paiement</label>
              <select id="emp-freq">${freqs.map((fr) => `<option value="${esc(fr)}">${esc(fr)}</option>`).join("")}</select>
            </div>
            <div class="field">
              <label for="emp-amount">Montant du salaire (FCFA)</label>
              <input type="number" id="emp-amount" min="0" step="500" placeholder="Ex : 25000" required />
            </div>
            <div class="field">
              <label for="emp-method">Mode de paiement</label>
              <select id="emp-method">
                <option value="Espèces">Espèces</option>
                <option value="MTN MoMo">MTN MoMo</option>
                <option value="Orange Money">Orange Money</option>
                <option value="Virement">Virement</option>
              </select>
            </div>
          </div>
          <div class="form-row-3">
            <div class="field">
              <label for="emp-bonus">Prime / Bonus (+FCFA)</label>
              <input type="number" id="emp-bonus" min="0" step="500" value="0" />
            </div>
            <div class="field">
              <label for="emp-advance">Avance déjà donnée (-FCFA)</label>
              <input type="number" id="emp-advance" min="0" step="500" value="0" />
            </div>
            <div class="field">
              <label for="emp-notes">Notes (date d'entrée, remarques)</label>
              <input type="text" id="emp-notes" placeholder="Ex : Embauché en décembre..." />
            </div>
          </div>
          <div>
            <button type="submit" class="btn btn-primary">Enregistrer cet employé</button>
          </div>
        </form>
      </div>

      <div class="card table-card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Employé &amp; Poste</th>
                <th>Période</th>
                <th>Salaire (FCFA)</th>
                <th>Prime / Avance</th>
                <th>Net à payer</th>
                <th>Statut &amp; Paiement</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${employees.length ? employees.map((e) => {
                const net = empNet(e);
                return `
                  <tr>
                    <td>
                      <strong style="color:var(--navy);">${esc(e.name)}</strong>
                      <div style="font-size:0.76rem;color:var(--text-muted);">${esc(e.role)}${e.phone ? " · " + esc(e.phone) : ""}</div>
                      ${e.notes ? `<div style="font-size:0.72rem;color:#64748b;">${esc(e.notes)}</div>` : ""}
                    </td>
                    <td>
                      <select class="inline-input" style="width:120px;" data-emp-freq="${e.id}">
                        ${freqs.map((fr) => `<option value="${esc(fr)}" ${fr === e.frequency ? "selected" : ""}>${esc(fr)}</option>`).join("")}
                      </select>
                    </td>
                    <td><input type="number" step="500" min="0" class="inline-input" value="${e.amount}" data-emp-amt="${e.id}" /></td>
                    <td>
                      <div style="display:flex;flex-direction:column;gap:4px;">
                        <label style="font-size:0.7rem;color:var(--green);">+<input type="number" step="500" min="0" class="inline-input inline-input-sm" style="width:76px;margin-left:3px;" value="${e.bonus || 0}" data-emp-bonus="${e.id}" title="Prime" /></label>
                        <label style="font-size:0.7rem;color:var(--red);">-<input type="number" step="500" min="0" class="inline-input inline-input-sm" style="width:76px;margin-left:5px;" value="${e.advance || 0}" data-emp-adv="${e.id}" title="Avance" /></label>
                      </div>
                    </td>
                    <td>
                      <strong style="color:var(--orange-hover);">${S.formatFCFA(net)}</strong>
                      <div style="font-size:0.72rem;color:var(--text-muted);">${esc(e.payMethod)}</div>
                    </td>
                    <td>
                      <select class="inline-input" style="width:130px;" data-emp-st="${e.id}">
                        <option value="En attente" ${e.status === "En attente" ? "selected" : ""}>En attente</option>
                        <option value="Avance versée" ${e.status === "Avance versée" ? "selected" : ""}>Avance versée</option>
                        <option value="Payé" ${e.status === "Payé" ? "selected" : ""}>Payé</option>
                      </select>
                      ${e.lastPaidDate ? `<div style="font-size:0.7rem;color:var(--green);margin-top:3px;">Payé le ${esc(e.lastPaidDate)}</div>` : ""}
                    </td>
                    <td>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button type="button" class="btn btn-navy btn-sm" data-emp-pdf="${e.id}">Fiche PDF</button>
                        <button type="button" class="btn btn-outline btn-sm" data-emp-del="${e.id}" title="Supprimer">&times;</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("") : `<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:24px;">Aucun employé enregistré. Cliquez sur <strong>+ Ajouter un employé</strong> ci-dessus.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("toggle-add-emp-btn").addEventListener("click", () => {
      showAddEmpForm = !showAddEmpForm;
      mountEmployeesManager(el);
    });

    document.getElementById("print-all-payroll-btn").addEventListener("click", () => {
      printGlobalPayroll(S.getState().employees || []);
    });

    const addForm = document.getElementById("add-employee-form");
    if (addForm) {
      addForm.addEventListener("submit", (ev) => {
        ev.preventDefault();
        const name = document.getElementById("emp-name").value.trim();
        if (!name) return;
        S.addEmployee({
          name,
          role: document.getElementById("emp-role").value,
          phone: document.getElementById("emp-phone").value.trim(),
          frequency: document.getElementById("emp-freq").value,
          amount: document.getElementById("emp-amount").value,
          payMethod: document.getElementById("emp-method").value,
          bonus: document.getElementById("emp-bonus").value,
          advance: document.getElementById("emp-advance").value,
          notes: document.getElementById("emp-notes").value.trim(),
          status: "En attente"
        });
        showAddEmpForm = false;
        S.showToast(`Employé ${name} enregistré !`);
      });
    }

    el.querySelectorAll("[data-emp-freq]").forEach((s) => {
      s.addEventListener("change", () => { S.updateEmployee(s.getAttribute("data-emp-freq"), { frequency: s.value }); S.showToast("Période mise à jour"); });
    });
    el.querySelectorAll("[data-emp-amt]").forEach((i) => {
      i.addEventListener("change", () => { S.updateEmployee(i.getAttribute("data-emp-amt"), { amount: i.value }); S.showToast("Salaire mis à jour"); });
    });
    el.querySelectorAll("[data-emp-bonus]").forEach((i) => {
      i.addEventListener("change", () => { S.updateEmployee(i.getAttribute("data-emp-bonus"), { bonus: i.value }); S.showToast("Prime mise à jour"); });
    });
    el.querySelectorAll("[data-emp-adv]").forEach((i) => {
      i.addEventListener("change", () => { S.updateEmployee(i.getAttribute("data-emp-adv"), { advance: i.value }); S.showToast("Avance mise à jour"); });
    });
    el.querySelectorAll("[data-emp-st]").forEach((s) => {
      s.addEventListener("change", () => { S.updateEmployee(s.getAttribute("data-emp-st"), { status: s.value }); S.showToast(`Statut : ${s.value}`); });
    });
    el.querySelectorAll("[data-emp-pdf]").forEach((b) => {
      b.addEventListener("click", () => {
        const emp = (S.getState().employees || []).find((x) => x.id === b.getAttribute("data-emp-pdf"));
        if (emp) printPayslip(emp);
      });
    });
    el.querySelectorAll("[data-emp-del]").forEach((b) => {
      b.addEventListener("click", () => {
        if (window.confirm("Supprimer cet employé de la liste ?")) {
          S.deleteEmployee(b.getAttribute("data-emp-del"));
          S.showToast("Employé retiré");
        }
      });
    });
  }

  function render() {
    const container = document.getElementById("view-production");
    if (!container || container.hidden) return;
    if (!unlocked) renderLock(container);
    else renderWorkshop(container);
  }

  function init() { S.subscribe(render); }

  return { init, render, mountEmployeesManager };
})();
