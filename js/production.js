window.THOMSPORT_PRODUCTION = (function () {
  const D = window.THOMSPORT_DATA;
  const S = window.THOMSPORT_STATE;

  let unlocked = sessionStorage.getItem("thomsport_prod_ok") === "1";
  let activeTab = "board"; // board | employees | devis | fabrics | finance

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
          <div class="admin-kicker" style="color:var(--orange);">Rayon Thomas (Atelier) &middot; Accès privé sécurisé</div>
          <h2>Tableau de Tom (Atelier)</h2>
          <p>Suivi des commandes en couture, gestion des employés, devis atelier, stock des tissus et bilan financier.</p>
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
      const errEl = document.getElementById("prod-lock-error");
      const now = Date.now();
      const lockUntil = Number(localStorage.getItem("thomsport_prod_lock_until") || 0);
      if (lockUntil > now) {
        const secs = Math.ceil((lockUntil - now) / 1000);
        errEl.textContent = `Accès bloqué par sécurité après trop d'essais. Réessayez dans ${secs} secondes.`;
        return;
      }
      const input = document.getElementById("prod-code-input").value;
      const ok = await S.verifyAccessCode("production", input);
      if (ok) {
        localStorage.removeItem("thomsport_prod_fails");
        localStorage.removeItem("thomsport_prod_lock_until");
        unlocked = true;
        sessionStorage.setItem("thomsport_prod_ok", "1");
        render();
        S.showToast("Rayon Thomas ouvert");
      } else {
        const fails = Number(localStorage.getItem("thomsport_prod_fails") || 0) + 1;
        if (fails >= 5) {
          localStorage.setItem("thomsport_prod_lock_until", String(now + 60000));
          localStorage.setItem("thomsport_prod_fails", "0");
          errEl.textContent = "5 tentatives incorrectes : accès bloqué pendant 60 secondes par sécurité.";
        } else {
          localStorage.setItem("thomsport_prod_fails", String(fails));
          errEl.textContent = `Code atelier incorrect (${5 - fails} essai(s) restant(s)).`;
        }
      }
    });
  }

  function renderWorkshop(container) {
    const st = S.getState();
    const activeOrders = st.orders.filter((o) => !o.archived);
    const archivedOrders = st.orders.filter((o) => o.archived);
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
            <h1>Rayon Thomas — Couture, Employés, Devis &amp; Finances</h1>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="prod-send-report-btn">Envoyer mon Rapport à l'Admin</button>
            <a href="#boutique" class="btn btn-outline-light btn-sm">Boutique</a>
            <button type="button" class="btn btn-outline-light btn-sm" id="prod-lock-btn">Verrouiller</button>
          </div>
        </div>

        <div class="tabs-bar">
          <button type="button" class="tab-btn ${activeTab === "board" ? "active" : ""}" data-ptab="board">File de Production (${activeOrders.length})</button>
          <button type="button" class="tab-btn ${activeTab === "employees" ? "active" : ""}" data-ptab="employees">Employés &amp; Paie (${st.employees.length})</button>
          <button type="button" class="tab-btn ${activeTab === "receipts" ? "active" : ""}" data-ptab="receipts">Reçus Clients (${st.orders.length})</button>
          <button type="button" class="tab-btn ${activeTab === "suppliers" ? "active" : ""}" data-ptab="suppliers">Fournisseurs &amp; Prix (${(st.suppliers || []).length})</button>
          <button type="button" class="tab-btn ${activeTab === "devis" ? "active" : ""}" data-ptab="devis">Devis Atelier (Simple / Compliqué)</button>
          <button type="button" class="tab-btn ${activeTab === "fabrics" ? "active" : ""}" data-ptab="fabrics">Inventaire 11 Tissus</button>
          <button type="button" class="tab-btn ${activeTab === "finance" ? "active" : ""}" data-ptab="finance">Archives &amp; Bilan Financier (${archivedOrders.length})</button>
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

    document.getElementById("prod-send-report-btn").addEventListener("click", async () => {
      const btn = document.getElementById("prod-send-report-btn");
      btn.disabled = true;
      btn.textContent = "Envoi en cours...";
      const ok = await S.sendWorkshopReportToAdmin();
      btn.disabled = false;
      btn.textContent = "Envoyer mon Rapport à l'Admin";
      S.showToast(ok ? "Rapport envoyé à l'Admin (Fournisseurs, Paie & Bilan) !" : "Erreur d'envoi, vérifiez votre connexion internet.");
    });

    document.getElementById("prod-lock-btn").addEventListener("click", () => {
      unlocked = false;
      sessionStorage.removeItem("thomsport_prod_ok");
      render();
    });

    const body = document.getElementById("prod-tab-body");
    if (activeTab === "employees") {
      mountEmployeesManager(body);
    } else if (activeTab === "receipts") {
      mountReceiptsList(body);
    } else if (activeTab === "suppliers") {
      window.THOMSPORT_ADMIN.mountSuppliersManager(body);
    } else if (activeTab === "devis") {
      window.THOMSPORT_STOREFRONT.mountInternalQuoteBuilder(body, "tom", "Devis Atelier Thomas");
    } else if (activeTab === "finance") {
      mountFinanceAndArchives(body);
    } else if (activeTab === "board") {
      body.innerHTML = `
        <div class="kanban-grid">
          ${cols.map((col) => {
            const list = col.key === "En livraison"
              ? activeOrders.filter((o) => o.status === "En livraison" || o.status === "Livrée")
              : activeOrders.filter((o) => o.status === col.key);
            return `
              <div class="kanban-col">
                <h3><span>${col.title}</span><span>${list.length}</span></h3>
                ${list.length ? list.map((o) => {
                  const idx = D.ORDER_STATUSES.indexOf(o.status);
                  const nextStatus = idx >= 0 && idx < D.ORDER_STATUSES.length - 1 ? D.ORDER_STATUSES[idx + 1] : null;
                  const canArchive = o.status === "En livraison" || o.status === "Livrée";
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
                      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                        ${nextStatus ? `<button type="button" class="btn btn-navy btn-sm" style="flex:1;" data-next-order="${o.id}" data-next-st="${nextStatus}">Passer à : ${nextStatus} &rarr;</button>` : `<span class="status-badge" style="text-align:center;flex:1;">Terminée / Livrée</span>`}
                        <button type="button" class="btn btn-outline btn-sm" data-open-rcpt="${o.id}" title="Voir le Reçu Officiel">Reçu</button>
                        ${canArchive ? `<button type="button" class="btn btn-outline btn-sm" data-archive-order="${o.id}" title="Ranger dans les archives">Archiver</button>` : ""}
                      </div>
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

      body.querySelectorAll("[data-open-rcpt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ord = S.getState().orders.find((x) => x.id === btn.getAttribute("data-open-rcpt"));
          if (ord) window.THOMSPORT_STOREFRONT.openOfficialReceiptModal(ord);
        });
      });

      body.querySelectorAll("[data-archive-order]").forEach((btn) => {
        btn.addEventListener("click", () => {
          S.toggleOrderArchive(btn.getAttribute("data-archive-order"));
          S.showToast("Commande rangée dans les Archives !");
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

  let showAddExpForm = false;
  let archiveFilter = "all"; // all | active | archived
  let financePeriod = "all"; // all | week | month

  const EXPENSE_CATEGORIES = [
    "Achat tissu",
    "Fil / Flocage / Broderie",
    "Transport / Livraison",
    "Électricité / Loyer",
    "Entretien machines",
    "Autre dépense"
  ];

  function isWithinDays(dateStr, days) {
    if (!days) return true;
    const d = new Date(dateStr || "");
    if (isNaN(d.getTime())) return true;
    const diffMs = Date.now() - d.getTime();
    return diffMs <= days * 24 * 60 * 60 * 1000;
  }

  function printFinancialReport(periodLabel, orders, employees, expenses, isAdmin) {
    const win = window.open("", "_blank", "width=940,height=740");
    if (!win) { S.showToast("Autorisez les pop-ups pour imprimer le bilan financier."); return; }
    const st = S.getState();
    const set = st.settings || { adminSharePct: 30, adminShareBase: "net", cadRate: 440 };
    const rev = orders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const payroll = employees.reduce((s, e) => s + Math.max(0, (Number(e.amount) || 0) + (Number(e.bonus) || 0) - (Number(e.advance) || 0)), 0);
    const expTotal = expenses.reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const net = rev - payroll - expTotal;
    const baseAmt = set.adminShareBase === "revenue" ? rev : Math.max(0, net);
    const pct = Math.min(100, Math.max(0, Number(set.adminSharePct ?? 30)));
    const rate = Math.max(100, Number(set.cadRate || 440));
    const adminFcfa = Math.round(baseAmt * (pct / 100));
    const adminCad = (adminFcfa / rate).toFixed(2);
    const tomFcfa = Math.max(0, baseAmt - adminFcfa);
    win.document.write(`<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"><title>Bilan Financier — Thom'Sport COLLECTION</title>
<style>
  body { font-family: Arial, sans-serif; color:#071226; margin:30px; font-size:13px; line-height:1.45; }
  .head { display:flex; justify-content:space-between; border-bottom:3px solid #ff6b00; padding-bottom:12px; margin-bottom:20px; }
  .kpis { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; margin-bottom:20px; }
  .kpi { border:1px solid #cbd5e1; border-radius:8px; padding:10px 12px; }
  .kpi small { color:#64748b; display:block; font-size:11px; text-transform:uppercase; }
  .kpi strong { font-size:16px; color:#071226; }
  .share-box { border:2px solid #ff6b00; background:#fff7ed; border-radius:8px; padding:12px 14px; margin-bottom:18px; display:flex; justify-content:space-between; gap:14px; }
  h3 { margin:18px 0 8px; color:#071226; }
  table { width:100%; border-collapse:collapse; margin-bottom:14px; }
  th, td { border:1px solid #cbd5e1; padding:7px 9px; text-align:left; }
  th { background:#071226; color:#fff; }
</style></head><body>
  <div class="head">
    <div><strong style="font-size:20px;">Thom'<span style="color:#ff6b00;">Sport</span> COLLECTION</strong><br/>Bilan Financier &amp; Archives Atelier (${esc(periodLabel)})</div>
    <div style="text-align:right;">Date : ${new Date().toISOString().slice(0, 10)}</div>
  </div>
  <div class="kpis">
    <div class="kpi"><small>Recettes Commandes</small><strong>${S.formatFCFA(rev)}</strong></div>
    <div class="kpi"><small>Salaires Employés</small><strong>-${S.formatFCFA(payroll)}</strong></div>
    <div class="kpi"><small>Dépenses Atelier</small><strong>-${S.formatFCFA(expTotal)}</strong></div>
    <div class="kpi"><small>Solde Net Estimé</small><strong style="color:${net >= 0 ? "#15803d" : "#b91c1c"};">${S.formatFCFA(net)}</strong></div>
  </div>
  ${isAdmin ? `
  <div class="share-box">
    <div><strong>Part Administrateur (${pct} % sur ${set.adminShareBase === "revenue" ? "Recettes" : "Bénéfice Net"}) :</strong><br/><span style="font-size:18px;font-weight:800;color:#ff6b00;">${S.formatFCFA(adminFcfa)}</span> <span style="font-weight:700;color:#15803d;">(≈ ${adminCad} $ CAD · taux ${rate} FCFA)</span></div>
    <div style="text-align:right;"><strong>Part Atelier / Tom (${100 - pct} %) :</strong><br/><span style="font-size:17px;font-weight:800;">${S.formatFCFA(tomFcfa)}</span></div>
  </div>
  ` : ""}
  <h3>Commandes (${orders.length})</h3>
  <table>
    <thead><tr><th>Réf.</th><th>Date</th><th>Client</th><th>Article</th><th>Qté</th><th>Statut</th><th>Montant</th></tr></thead>
    <tbody>
      ${orders.length ? orders.map((o) => `<tr><td>${esc(o.id)}</td><td>${esc(o.date)}</td><td>${esc(o.customer)}</td><td>${esc(o.productName)}</td><td>${o.qty}</td><td>${o.archived ? "Archivée" : esc(o.status)}</td><td><strong>${S.formatFCFA(o.total)}</strong></td></tr>`).join("") : `<tr><td colspan="7">Aucune commande sur cette période.</td></tr>`}
    </tbody>
  </table>
  <h3>Dépenses Atelier (${expenses.length})</h3>
  <table>
    <thead><tr><th>Date</th><th>Catégorie</th><th>Description</th><th>Montant</th></tr></thead>
    <tbody>
      ${expenses.length ? expenses.map((x) => `<tr><td>${esc(x.date)}</td><td>${esc(x.category)}</td><td>${esc(x.label)}</td><td><strong>${S.formatFCFA(x.amount)}</strong></td></tr>`).join("") : `<tr><td colspan="4">Aucune dépense enregistrée sur cette période.</td></tr>`}
    </tbody>
  </table>
  <script>window.onload = function(){ window.print(); };</script>
</body></html>`);
    win.document.close();
  }

  function exportFinanceCSV(st) {
    const rows = [
      ["Type", "Reference", "Date", "Libelle / Client", "Detail / Categorie", "Statut", "Montant FCFA"]
    ];
    (st.orders || []).forEach((o) => {
      rows.push(["Commande", o.id, o.date || "", o.customer || "", `${o.qty}x ${o.productName}`, o.archived ? "Archivée" : o.status, Number(o.total) || 0]);
    });
    (st.expenses || []).forEach((x) => {
      rows.push(["Depense Atelier", x.id, x.date || "", x.label || "", x.category || "", "Payee", -(Number(x.amount) || 0)]);
    });
    (st.employees || []).forEach((e) => {
      const net = Math.max(0, (Number(e.amount) || 0) + (Number(e.bonus) || 0) - (Number(e.advance) || 0));
      rows.push(["Salaire Employe", e.id, e.lastPaidDate || new Date().toISOString().slice(0, 10), e.name || "", `${e.role} (${e.frequency})`, e.status || "", -net]);
    });
    const csvCell = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const csv = "\uFEFF" + rows.map((r) => r.map(csvCell).join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `thomsport-bilan-financier-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    S.showToast("Bilan Excel (CSV) téléchargé !");
  }

  function mountFinanceAndArchives(el, opts) {
    const isAdmin = Boolean(opts && opts.isAdmin);
    const st = S.getState();
    const set = st.settings || { adminSharePct: 30, adminShareBase: "net", cadRate: 440 };
    const days = financePeriod === "week" ? 7 : financePeriod === "month" ? 30 : 0;
    const periodLabel = financePeriod === "week" ? "7 derniers jours (Semaine)" : financePeriod === "month" ? "30 derniers jours (Mois)" : "Toutes périodes";

    const periodOrders = (st.orders || []).filter((o) => isWithinDays(o.date, days));
    const periodExpenses = (st.expenses || []).filter((x) => isWithinDays(x.date, days));
    const employees = st.employees || [];

    const totalRevenue = periodOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const totalPayroll = employees.reduce((s, e) => s + Math.max(0, (Number(e.amount) || 0) + (Number(e.bonus) || 0) - (Number(e.advance) || 0)), 0);
    const totalExpenses = periodExpenses.reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const netBalance = totalRevenue - totalPayroll - totalExpenses;

    const sharePct = Math.min(100, Math.max(0, Number(set.adminSharePct ?? 30)));
    const shareBase = set.adminShareBase === "revenue" ? "revenue" : "net";
    const cadRate = Math.max(100, Number(set.cadRate || 440));
    const calcBaseAmt = shareBase === "revenue" ? totalRevenue : Math.max(0, netBalance);
    const adminShareFcfa = Math.round(calcBaseAmt * (sharePct / 100));
    const adminShareCad = (adminShareFcfa / cadRate).toFixed(2);
    const tomShareFcfa = Math.max(0, calcBaseAmt - adminShareFcfa);

    const allOrders = st.orders || [];
    const filteredOrders = archiveFilter === "archived"
      ? allOrders.filter((o) => o.archived || o.status === "Livrée")
      : archiveFilter === "active"
      ? allOrders.filter((o) => !o.archived && o.status !== "Livrée")
      : allOrders;

    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm ${financePeriod === "all" ? "btn-primary" : "btn-outline"}" data-fin-period="all">Tout afficher</button>
          <button type="button" class="btn btn-sm ${financePeriod === "week" ? "btn-primary" : "btn-outline"}" data-fin-period="week">Cette semaine (7 j)</button>
          <button type="button" class="btn btn-sm ${financePeriod === "month" ? "btn-primary" : "btn-outline"}" data-fin-period="month">Ce mois (30 j)</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-navy btn-sm" id="print-finance-pdf-btn">Imprimer Bilan PDF</button>
          <button type="button" class="btn btn-outline btn-sm" id="export-finance-csv-btn">Exporter Excel (CSV)</button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="card kpi-card">
          <div class="kpi-label">Recettes Commandes</div>
          <div class="kpi-value" style="color:var(--green);">${S.formatFCFA(totalRevenue)}</div>
          <div class="kpi-sub">${periodOrders.length} commande(s) · ${periodLabel}</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Salaires Employés</div>
          <div class="kpi-value">-${S.formatFCFA(totalPayroll)}</div>
          <div class="kpi-sub">${employees.length} employé(s) enregistré(s)</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Dépenses Atelier</div>
          <div class="kpi-value">-${S.formatFCFA(totalExpenses)}</div>
          <div class="kpi-sub">${periodExpenses.length} charge(s) · Tissus, fils, loyer...</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Bénéfice Net Estimé</div>
          <div class="kpi-value" style="color:${netBalance >= 0 ? "var(--green)" : "var(--red)"};">${S.formatFCFA(netBalance)}</div>
          <div class="kpi-sub">Recettes − Salaires − Dépenses</div>
        </div>
      </div>

      ${isAdmin ? `
      <div class="card" style="padding:18px 20px;margin-bottom:18px;border:2px solid rgba(255,107,0,0.35);background:linear-gradient(135deg,#ffffff 0%,#fff7ed 100%);">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px;">
          <div>
            <strong style="font-family:var(--font-display);font-size:1.05rem;color:var(--navy);">Ma Part Administrateur Automatique (FCFA &amp; $ CAD)</strong>
            <div style="font-size:0.8rem;color:var(--text-muted);">Calculée automatiquement à chaque vente et incluse dans votre Bilan PDF (visible uniquement par vous).</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <label style="font-size:0.78rem;font-weight:700;color:var(--navy);">Ma part (%)
              <input type="number" id="adm-share-pct" min="0" max="100" step="1" class="inline-input inline-input-sm" style="width:66px;margin-left:4px;" value="${sharePct}" />
            </label>
            <select id="adm-share-base" class="inline-input" style="width:150px;">
              <option value="net" ${shareBase === "net" ? "selected" : ""}>Sur Bénéfice Net</option>
              <option value="revenue" ${shareBase === "revenue" ? "selected" : ""}>Sur Recettes Totales</option>
            </select>
            <label style="font-size:0.78rem;font-weight:700;color:var(--navy);">1 $ CAD =
              <input type="number" id="adm-cad-rate" min="100" max="2000" step="5" class="inline-input inline-input-sm" style="width:74px;margin-left:4px;" value="${cadRate}" /> FCFA
            </label>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
          <div style="background:#fff;border:1px solid var(--border);border-radius:10px;padding:12px 14px;">
            <div style="font-size:0.74rem;text-transform:uppercase;font-weight:800;color:var(--text-muted);">Ma Part Administrateur (${sharePct} %)</div>
            <div style="font-family:var(--font-display);font-size:1.4rem;font-weight:800;color:var(--orange-hover);margin-top:4px;">${S.formatFCFA(adminShareFcfa)}</div>
            <div style="font-size:0.9rem;font-weight:800;color:var(--green);">≈ ${adminShareCad} $ CAD</div>
          </div>
          <div style="background:#fff;border:1px solid var(--border);border-radius:10px;padding:12px 14px;">
            <div style="font-size:0.74rem;text-transform:uppercase;font-weight:800;color:var(--text-muted);">Part Atelier / Tom (${100 - sharePct} %)</div>
            <div style="font-family:var(--font-display);font-size:1.4rem;font-weight:800;color:var(--navy);margin-top:4px;">${S.formatFCFA(tomShareFcfa)}</div>
            <div style="font-size:0.78rem;color:var(--text-muted);">Base : ${shareBase === "revenue" ? "Recettes" : "Bénéfice Net"} (${periodLabel})</div>
          </div>
        </div>
      </div>
      ` : ""}

      <div class="card" style="padding:20px;margin-bottom:18px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <strong style="font-family:var(--font-display);font-size:1.02rem;color:var(--navy);">Dépenses de l'Atelier (Tissus, Fils, Loyer, Transport...)</strong>
            <div style="font-size:0.82rem;color:var(--text-muted);">Notez chaque achat ou charge pour calculer votre vrai bénéfice net automatiquement.</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="toggle-add-exp-btn">${showAddExpForm ? "Fermer le formulaire" : "+ Ajouter une dépense"}</button>
        </div>

        <form id="add-expense-form" class="quote-form" style="padding:16px 0 0;margin-top:14px;border-top:1px solid var(--border);box-shadow:none;" ${showAddExpForm ? "" : "hidden"}>
          <div class="form-row-3">
            <div class="field">
              <label for="exp-date">Date</label>
              <input type="date" id="exp-date" value="${new Date().toISOString().slice(0, 10)}" required />
            </div>
            <div class="field">
              <label for="exp-cat">Catégorie</label>
              <select id="exp-cat">${EXPENSE_CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select>
            </div>
            <div class="field">
              <label for="exp-amount">Montant (FCFA)</label>
              <input type="number" id="exp-amount" min="0" step="500" placeholder="Ex : 35000" required />
            </div>
          </div>
          <div class="field">
            <label for="exp-label">Description de la dépense</label>
            <input type="text" id="exp-label" placeholder="Ex : 2 rouleaux de Tissu Grim bleu nuit + fil broderie" required />
          </div>
          <div>
            <button type="submit" class="btn btn-primary">Enregistrer cette dépense</button>
          </div>
        </form>

        <div class="table-wrap" style="margin-top:14px;">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Catégorie</th>
                <th>Description</th>
                <th>Montant</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${periodExpenses.length ? periodExpenses.map((x) => `
                <tr>
                  <td>${esc(x.date)}</td>
                  <td><span class="stock-pill stock-ok">${esc(x.category)}</span></td>
                  <td><strong>${esc(x.label)}</strong></td>
                  <td><strong style="color:var(--red);">-${S.formatFCFA(x.amount)}</strong></td>
                  <td><button type="button" class="btn btn-outline btn-sm" data-del-exp="${x.id}" title="Supprimer">&times;</button></td>
                </tr>
              `).join("") : `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:18px;">Aucune dépense enregistrée. Cliquez sur <strong>+ Ajouter une dépense</strong> ci-dessus.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card table-card">
        <div class="table-toolbar" style="flex-wrap:wrap;gap:10px;">
          <div>
            <strong style="color:var(--navy);">Historique &amp; Archives des Commandes (${allOrders.length})</strong>
            <div style="font-size:0.8rem;color:var(--text-muted);">Archivez les commandes livrées pour garder la File de Production propre tout en gardant leur historique financier.</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm ${archiveFilter === "all" ? "btn-navy" : "btn-outline"}" data-arch-filter="all">Toutes (${allOrders.length})</button>
            <button type="button" class="btn btn-sm ${archiveFilter === "active" ? "btn-navy" : "btn-outline"}" data-arch-filter="active">En cours (${allOrders.filter((o) => !o.archived && o.status !== "Livrée").length})</button>
            <button type="button" class="btn btn-sm ${archiveFilter === "archived" ? "btn-navy" : "btn-outline"}" data-arch-filter="archived">Archivées / Livrées (${allOrders.filter((o) => o.archived || o.status === "Livrée").length})</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Réf. &amp; Date</th>
                <th>Client</th>
                <th>Article &amp; Qté</th>
                <th>Montant</th>
                <th>État</th>
                <th>Archive</th>
              </tr>
            </thead>
            <tbody>
              ${filteredOrders.length ? filteredOrders.map((o) => `
                <tr>
                  <td><strong>${esc(o.id)}</strong><div style="font-size:0.75rem;color:var(--text-muted);">${esc(o.date)}</div></td>
                  <td><strong>${esc(o.customer)}</strong><div style="font-size:0.75rem;color:var(--text-muted);">${esc(o.phone || "")}</div></td>
                  <td><strong>${o.qty}x ${esc(o.productName)}</strong><div style="font-size:0.75rem;color:var(--text-muted);">${esc(o.fabricName || "")}</div></td>
                  <td><strong>${S.formatFCFA(o.total)}</strong></td>
                  <td><span class="stock-pill ${o.archived || o.status === "Livrée" ? "stock-ok" : "stock-low"}">${o.archived ? "Archivée (Livrée)" : esc(o.status)}</span></td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-sm btn-outline" data-fin-rcpt="${o.id}">Reçu</button>
                      <button type="button" class="btn btn-sm ${o.archived ? "btn-outline" : "btn-navy"}" data-fin-toggle-arch="${o.id}">
                        ${o.archived ? "Restaurer" : "Archiver"}
                      </button>
                    </div>
                  </td>
                </tr>
              `).join("") : `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:20px;">Aucune commande dans ce filtre.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll("[data-fin-period]").forEach((b) => {
      b.addEventListener("click", () => {
        financePeriod = b.getAttribute("data-fin-period");
        mountFinanceAndArchives(el, opts);
      });
    });

    el.querySelectorAll("[data-arch-filter]").forEach((b) => {
      b.addEventListener("click", () => {
        archiveFilter = b.getAttribute("data-arch-filter");
        mountFinanceAndArchives(el, opts);
      });
    });

    if (isAdmin) {
      const pctInp = document.getElementById("adm-share-pct");
      const baseSel = document.getElementById("adm-share-base");
      const rateInp = document.getElementById("adm-cad-rate");
      if (pctInp) pctInp.addEventListener("change", () => { S.updateSettings({ adminSharePct: pctInp.value }); S.showToast(`Part Administrateur : ${pctInp.value} %`); });
      if (baseSel) baseSel.addEventListener("change", () => { S.updateSettings({ adminShareBase: baseSel.value }); S.showToast("Base de calcul mise à jour"); });
      if (rateInp) rateInp.addEventListener("change", () => { S.updateSettings({ cadRate: rateInp.value }); S.showToast(`Taux CAD mis à jour (${rateInp.value} FCFA)`); });
    }

    document.getElementById("print-finance-pdf-btn").addEventListener("click", () => {
      printFinancialReport(periodLabel, periodOrders, employees, periodExpenses, isAdmin);
    });

    document.getElementById("export-finance-csv-btn").addEventListener("click", () => {
      exportFinanceCSV(S.getState());
    });

    document.getElementById("toggle-add-exp-btn").addEventListener("click", () => {
      showAddExpForm = !showAddExpForm;
      mountFinanceAndArchives(el, opts);
    });

    const expForm = document.getElementById("add-expense-form");
    if (expForm) {
      expForm.addEventListener("submit", (ev) => {
        ev.preventDefault();
        S.addExpense({
          date: document.getElementById("exp-date").value,
          category: document.getElementById("exp-cat").value,
          label: document.getElementById("exp-label").value,
          amount: document.getElementById("exp-amount").value
        });
        showAddExpForm = false;
        S.showToast("Dépense atelier enregistrée !");
      });
    }

    el.querySelectorAll("[data-del-exp]").forEach((b) => {
      b.addEventListener("click", () => {
        if (window.confirm("Supprimer cette dépense ?")) {
          S.deleteExpense(b.getAttribute("data-del-exp"));
          S.showToast("Dépense supprimée");
        }
      });
    });

    el.querySelectorAll("[data-fin-rcpt]").forEach((b) => {
      b.addEventListener("click", () => {
        const ord = S.getState().orders.find((x) => x.id === b.getAttribute("data-fin-rcpt"));
        if (ord) window.THOMSPORT_STOREFRONT.openOfficialReceiptModal(ord);
      });
    });

    el.querySelectorAll("[data-fin-toggle-arch]").forEach((b) => {
      b.addEventListener("click", () => {
        S.toggleOrderArchive(b.getAttribute("data-fin-toggle-arch"));
        S.showToast("Statut d'archive mis à jour !");
      });
    });
  }

  function mountReceiptsList(el) {
    const orders = S.getState().orders || [];
    el.innerHTML = `
      <div class="card table-card">
        <div class="table-toolbar" style="flex-wrap:wrap;gap:10px;">
          <div>
            <strong style="color:var(--navy);">Reçus Officiels des Clients (${orders.length})</strong>
            <div style="font-size:0.8rem;color:var(--text-muted);">Cliquez sur <strong>Voir Reçu</strong> ou <strong>PDF</strong> pour afficher, imprimer ou partager le reçu officiel d'une commande.</div>
          </div>
          <input type="search" id="tom-receipt-search" class="inline-input" style="width:230px;font-weight:500;" placeholder="Rechercher nom, tél, réf..." />
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>N° Reçu &amp; Date</th>
                <th>Client</th>
                <th>Commande</th>
                <th>Paiement</th>
                <th>Montant</th>
                <th>Reçu Officiel</th>
              </tr>
            </thead>
            <tbody>
              ${orders.length ? orders.map((o) => `
                <tr data-tom-rcpt-row="${esc((o.id + " " + o.customer + " " + (o.phone || "") + " " + o.productName).toLowerCase())}">
                  <td><strong>${esc(o.id)}</strong><div style="font-size:0.75rem;color:var(--text-muted);">${esc(o.date)} ${esc(o.receiptTime || "")}</div></td>
                  <td><strong>${esc(o.customer)}</strong><div style="font-size:0.75rem;color:var(--text-muted);">${esc(o.phone || "—")}</div></td>
                  <td><strong>${o.qty}x ${esc(o.productName)}</strong><div style="font-size:0.75rem;color:var(--text-muted);">${esc(o.fabricName || "")}</div></td>
                  <td><span class="stock-pill stock-ok">${esc(o.paymentMethod || "MTN MoMo / OM")}</span></td>
                  <td><strong style="color:var(--orange-hover);">${S.formatFCFA(o.total)}</strong></td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-primary btn-sm" data-tom-view-rcpt="${o.id}">Voir Reçu</button>
                      <button type="button" class="btn btn-navy btn-sm" data-tom-pdf-rcpt="${o.id}">PDF</button>
                    </div>
                  </td>
                </tr>
              `).join("") : `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:20px;">Aucun reçu enregistré pour le moment.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const searchInp = document.getElementById("tom-receipt-search");
    if (searchInp) {
      searchInp.addEventListener("input", () => {
        const q = searchInp.value.trim().toLowerCase();
        el.querySelectorAll("[data-tom-rcpt-row]").forEach((tr) => {
          tr.hidden = q && !tr.getAttribute("data-tom-rcpt-row").includes(q);
        });
      });
    }

    el.querySelectorAll("[data-tom-view-rcpt]").forEach((b) => {
      b.addEventListener("click", () => {
        const ord = S.getState().orders.find((x) => x.id === b.getAttribute("data-tom-view-rcpt"));
        if (ord) window.THOMSPORT_STOREFRONT.openOfficialReceiptModal(ord);
      });
    });

    el.querySelectorAll("[data-tom-pdf-rcpt]").forEach((b) => {
      b.addEventListener("click", () => {
        const ord = S.getState().orders.find((x) => x.id === b.getAttribute("data-tom-pdf-rcpt"));
        if (ord) window.THOMSPORT_STOREFRONT.printOrderProforma(ord);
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

  return { init, render, mountEmployeesManager, mountFinanceAndArchives };
})();
