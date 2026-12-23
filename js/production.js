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
            <h1>Rayon Thomas — Couture, Devis Atelier &amp; Tissus</h1>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <a href="#boutique" class="btn btn-outline-light btn-sm">Boutique</a>
            <button type="button" class="btn btn-outline-light btn-sm" id="prod-lock-btn">Verrouiller</button>
          </div>
        </div>

        <div class="tabs-bar">
          <button type="button" class="tab-btn ${activeTab === "board" ? "active" : ""}" data-ptab="board">File de Production (${st.orders.length})</button>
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
    if (activeTab === "devis") {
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

  function render() {
    const container = document.getElementById("view-production");
    if (!container || container.hidden) return;
    if (!unlocked) renderLock(container);
    else renderWorkshop(container);
  }

  function init() { S.subscribe(render); }

  return { init, render };
})();
