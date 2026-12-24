window.THOMSPORT_ADMIN = (function () {
  const D = window.THOMSPORT_DATA;
  const S = window.THOMSPORT_STATE;

  let unlocked = sessionStorage.getItem("thomsport_admin_ok") === "1";
  let activeTab = "inv-products"; // inv-products | inv-fabrics | prices | devis | orders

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
          <div class="admin-kicker" style="color:var(--orange);">Rayon Administrateur &middot; Accès privé</div>
          <h2>Espace Administrateur &middot; Letricia</h2>
          <p>Accès réservé à la Place Inventaire (produits &amp; tissus), aux prix (modèle simple / compliqué), aux photos et aux devis internes.</p>
          <form class="lock-form" id="admin-lock-form">
            <input type="password" id="admin-code-input" class="search-input" style="margin:0;text-align:center;letter-spacing:0.12em;" placeholder="Code secret personnel" autocomplete="off" required />
            <div class="lock-error" id="admin-lock-error"></div>
            <button type="submit" class="btn btn-primary btn-lg" id="admin-unlock-btn">Déverrouiller le rayon Administrateur</button>
            <a href="#boutique" class="btn btn-outline btn-sm">Retour à la boutique</a>
          </form>
        </div>
      </div>
    `;

    document.getElementById("admin-lock-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("admin-code-input").value;
      const ok = await S.verifyAccessCode("admin", input);
      if (ok) {
        unlocked = true;
        sessionStorage.setItem("thomsport_admin_ok", "1");
        render();
        S.showToast("Rayon Administrateur déverrouillé");
      } else {
        document.getElementById("admin-lock-error").textContent = "Code incorrect. Vérifiez votre code personnel.";
      }
    });
  }

  function renderDashboard(container) {
    const st = S.getState();
    const totalPieces = st.products.reduce((s, p) => s + S.getProductTotalStock(p), 0);
    const lowProducts = st.products.filter((p) => S.getProductTotalStock(p) <= 10).length;
    const lowFabrics = st.fabrics.filter((f) => f.metersAvailable <= f.minAlertMeters).length;
    const totalMeters = st.fabrics.reduce((s, f) => s + (Number(f.metersAvailable) || 0), 0);
    const revenue = st.orders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const activeOrders = st.orders.filter((o) => o.status !== "Livrée").length;

    container.innerHTML = `
      <div class="container">
        <div class="admin-header-bar">
          <div>
            <div class="admin-kicker">Thom'Sport COLLECTION &middot; Rayon Administrateur</div>
            <h1>Administrateur, Place Inventaire &amp; Devis</h1>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <a href="#production" class="btn btn-outline-light btn-sm">Rayon Thomas</a>
            <a href="#boutique" class="btn btn-outline-light btn-sm">Boutique</a>
            <button type="button" class="btn btn-primary btn-sm" id="admin-export-btn">Exporter JSON</button>
            <button type="button" class="btn btn-outline-light btn-sm" id="admin-lock-btn">Verrouiller</button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="card kpi-card">
            <div class="kpi-label">Stock Produits Finis</div>
            <div class="kpi-value">${totalPieces} pcs</div>
            <div class="kpi-sub">${st.products.length} articles · ${lowProducts} alerte(s)</div>
          </div>
          <div class="card kpi-card">
            <div class="kpi-label">Stock Tissus Atelier</div>
            <div class="kpi-value">${totalMeters} m</div>
            <div class="kpi-sub">${st.fabrics.length} tissus · ${lowFabrics} alerte(s)</div>
          </div>
          <div class="card kpi-card">
            <div class="kpi-label">Devis &amp; Commandes actifs</div>
            <div class="kpi-value">${activeOrders}</div>
            <div class="kpi-sub">${st.orders.length} au total</div>
          </div>
          <div class="card kpi-card">
            <div class="kpi-label">Volume FCFA</div>
            <div class="kpi-value">${S.formatFCFA(revenue)}</div>
            <div class="kpi-sub">Commandes &amp; devis suivis</div>
          </div>
        </div>

        <div class="tabs-bar" role="tablist">
          <button type="button" class="tab-btn ${activeTab === "inv-products" ? "active" : ""}" data-atab="inv-products">Place Inventaire — Produits</button>
          <button type="button" class="tab-btn ${activeTab === "inv-fabrics" ? "active" : ""}" data-atab="inv-fabrics">Place Inventaire — Tissus</button>
          <button type="button" class="tab-btn ${activeTab === "prices" ? "active" : ""}" data-atab="prices">Prix, Délais &amp; Photos</button>
          <button type="button" class="tab-btn ${activeTab === "employees" ? "active" : ""}" data-atab="employees">Employés &amp; Paie (${(st.employees || []).length})</button>
          <button type="button" class="tab-btn ${activeTab === "finance" ? "active" : ""}" data-atab="finance">Archives &amp; Bilan Financier</button>
          <button type="button" class="tab-btn ${activeTab === "devis" ? "active" : ""}" data-atab="devis">Nouveau Devis (Interne)</button>
          <button type="button" class="tab-btn ${activeTab === "orders" ? "active" : ""}" data-atab="orders">Suivi Commandes &amp; Devis (${st.orders.length})</button>
        </div>

        <div id="admin-tab-body"></div>
      </div>
    `;

    container.querySelectorAll("[data-atab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.getAttribute("data-atab");
        renderDashboard(container);
      });
    });

    document.getElementById("admin-lock-btn").addEventListener("click", () => {
      unlocked = false;
      sessionStorage.removeItem("thomsport_admin_ok");
      render();
    });

    document.getElementById("admin-export-btn").addEventListener("click", () => {
      const blob = new Blob([S.exportJSON()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `thomsport-admin-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      S.showToast("Sauvegarde JSON téléchargée");
    });

    const body = document.getElementById("admin-tab-body");
    if (activeTab === "inv-products") renderInventoryProducts(body);
    else if (activeTab === "inv-fabrics") renderInventoryFabrics(body);
    else if (activeTab === "prices") renderPricesAndPhotos(body);
    else if (activeTab === "employees") window.THOMSPORT_PRODUCTION.mountEmployeesManager(body);
    else if (activeTab === "finance") window.THOMSPORT_PRODUCTION.mountFinanceAndArchives(body);
    else if (activeTab === "devis") window.THOMSPORT_STOREFRONT.mountInternalQuoteBuilder(body, "admin", "Devis Administrateur");
    else renderOrders(body);
  }

  function renderInventoryProducts(el) {
    const products = S.getState().products;
    el.innerHTML = `
      <div class="card table-card">
        <div class="table-toolbar">
          <div>
            <strong style="color:var(--navy);">Place Inventaire — Tous les produits par taille</strong>
            <div style="font-size:0.8rem;color:var(--text-muted);">Chaque modification met à jour immédiatement le stock affiché en boutique.</div>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="reset-demo-btn">Réinitialiser par défaut</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Article</th>
                <th>Collection</th>
                <th>Quantités par taille</th>
                <th>Total</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              ${products.map((p) => {
                const total = S.getProductTotalStock(p);
                const stInfo = S.getStockStatus(total);
                return `
                  <tr>
                    <td>
                      <div class="td-product">
                        <img src="${esc(p.image)}" alt="${esc(p.name)}" />
                        <div>
                          <strong style="color:var(--navy);">${esc(p.name)}</strong>
                          <div style="font-size:0.75rem;color:var(--text-muted);">${esc(p.id)}</div>
                        </div>
                      </div>
                    </td>
                    <td>${esc(p.badge)}</td>
                    <td>
                      <div class="size-stock-grid">
                        ${p.sizes.map((sz) => `
                          <div class="size-stock-box">
                            <label>${esc(sz)}</label>
                            <input type="number" min="0" value="${(p.stock && p.stock[sz]) || 0}" data-stock-pid="${p.id}" data-stock-sz="${sz}" />
                          </div>
                        `).join("")}
                      </div>
                    </td>
                    <td><strong>${total} pcs</strong></td>
                    <td><span class="stock-pill ${stInfo.cls}">${esc(stInfo.label)}</span></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll("[data-stock-pid]").forEach((inp) => {
      inp.addEventListener("change", () => {
        S.updateProductStock(inp.getAttribute("data-stock-pid"), inp.getAttribute("data-stock-sz"), inp.value);
        S.showToast("Inventaire mis à jour");
      });
    });

    document.getElementById("reset-demo-btn").addEventListener("click", () => {
      if (window.confirm("Réinitialiser tous les prix, stocks et commandes aux valeurs d'origine ?")) {
        S.resetAllData();
        S.showToast("Données réinitialisées");
      }
    });
  }

  function renderInventoryFabrics(el) {
    const fabrics = S.getState().fabrics;
    el.innerHTML = `
      <div class="card table-card">
        <div class="table-toolbar">
          <div>
            <strong style="color:var(--navy);">Place Inventaire — 11 Tissus d'Atelier</strong>
            <div style="font-size:0.8rem;color:var(--text-muted);">Métrages et rouleaux disponibles (Tissu Grim, Coton Jogging, Coton Sous-Vêtements, Maillot Piqué/Lisse/Moulant, Tissu Polo...).</div>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Tissu</th>
                <th>Usages</th>
                <th>Mètres disponibles</th>
                <th>Rouleaux</th>
                <th>Seuil alerte</th>
                <th>État</th>
              </tr>
            </thead>
            <tbody>
              ${fabrics.map((f) => {
                const isLow = f.metersAvailable <= f.minAlertMeters;
                return `
                  <tr>
                    <td>
                      <div class="td-product">
                        <img src="${esc(f.image)}" alt="${esc(f.name)}" />
                        <div>
                          <strong style="color:var(--navy);">${esc(f.name)}</strong>
                          <div style="font-size:0.75rem;color:var(--text-muted);">${esc(f.alias)}</div>
                        </div>
                      </div>
                    </td>
                    <td>${esc(f.uses.join(", "))}</td>
                    <td><input type="number" min="0" class="inline-input" value="${f.metersAvailable}" data-fab-meters="${f.id}" /> m</td>
                    <td><input type="number" min="0" class="inline-input inline-input-sm" value="${f.rolls}" data-fab-rolls="${f.id}" /></td>
                    <td>${f.minAlertMeters} m</td>
                    <td><span class="stock-pill ${isLow ? "stock-low" : "stock-ok"}">${isLow ? "À réapprovisionner" : "Disponible"}</span></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll("[data-fab-meters]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const fid = inp.getAttribute("data-fab-meters");
        const rollsEl = el.querySelector(`[data-fab-rolls="${fid}"]`);
        S.updateFabricStock(fid, inp.value, rollsEl ? rollsEl.value : undefined);
        S.showToast("Métrage tissu mis à jour");
      });
    });

    el.querySelectorAll("[data-fab-rolls]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const fid = inp.getAttribute("data-fab-rolls");
        const metersEl = el.querySelector(`[data-fab-meters="${fid}"]`);
        S.updateFabricStock(fid, metersEl ? metersEl.value : 0, inp.value);
        S.showToast("Rouleaux mis à jour");
      });
    });
  }

  function renderPricesAndPhotos(el) {
    const products = S.getState().products;
    el.innerHTML = `
      <div class="card table-card">
        <div class="table-toolbar">
          <div>
            <strong style="color:var(--navy);">Gestion des prix (Modèle simple / compliqué), Délais de livraison &amp; Photos réelles</strong>
            <div style="font-size:0.8rem;color:var(--text-muted);">Ajustez vos prix FCFA, le délai de livraison estimé (en jours ouvrés) ou chargez vos vraies photos d'articles.</div>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Article</th>
                <th>Modèle Simple (FCFA)</th>
                <th>Supplément Compliqué</th>
                <th>Total Compliqué</th>
                <th>Délai (jours)</th>
                <th>Photo produit</th>
              </tr>
            </thead>
            <tbody>
              ${products.map((p) => {
                const del = S.getDeliveryEstimate(p);
                return `
                <tr>
                  <td>
                    <div class="td-product">
                      <img src="${esc(p.image)}" alt="${esc(p.name)}" />
                      <div>
                        <strong style="color:var(--navy);">${esc(p.name)}</strong>
                        <div style="font-size:0.75rem;color:var(--text-muted);">${esc(p.id)}</div>
                      </div>
                    </div>
                  </td>
                  <td><input type="number" step="500" min="0" class="inline-input" value="${p.simplePrice}" data-p-simple="${p.id}" /></td>
                  <td><input type="number" step="500" min="0" class="inline-input" value="${p.complexExtra}" data-p-complex="${p.id}" /></td>
                  <td><strong style="color:var(--orange-hover);">${S.formatFCFA(p.simplePrice + p.complexExtra)}</strong></td>
                  <td>
                    <div style="display:flex;align-items:center;gap:4px;">
                      <input type="number" min="1" max="30" class="inline-input inline-input-sm" style="width:48px;" value="${del.min}" data-p-dmin="${p.id}" aria-label="Jours min" />
                      <span>à</span>
                      <input type="number" min="1" max="30" class="inline-input inline-input-sm" style="width:48px;" value="${del.max}" data-p-dmax="${p.id}" aria-label="Jours max" />
                      <span style="font-size:0.75rem;color:var(--text-muted);">j</span>
                    </div>
                  </td>
                  <td>
                    <label class="btn btn-outline btn-sm" style="cursor:pointer;">
                      Changer photo
                      <input type="file" accept="image/*" hidden data-p-upload="${p.id}" />
                    </label>
                  </td>
                </tr>
              `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll("[data-p-simple], [data-p-complex]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const pid = inp.getAttribute("data-p-simple") || inp.getAttribute("data-p-complex");
        const sVal = el.querySelector(`[data-p-simple="${pid}"]`).value;
        const cVal = el.querySelector(`[data-p-complex="${pid}"]`).value;
        S.updateProductPrice(pid, sVal, cVal);
        S.showToast("Tarif mis à jour");
      });
    });

    el.querySelectorAll("[data-p-dmin], [data-p-dmax]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const pid = inp.getAttribute("data-p-dmin") || inp.getAttribute("data-p-dmax");
        const mn = el.querySelector(`[data-p-dmin="${pid}"]`).value;
        const mx = el.querySelector(`[data-p-dmax="${pid}"]`).value;
        S.updateProductDelivery(pid, mn, mx);
        S.showToast("Délai de livraison mis à jour");
      });
    });

    el.querySelectorAll("[data-p-upload]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const file = inp.files && inp.files[0];
        if (!file) return;
        const pid = inp.getAttribute("data-p-upload");
        const reader = new FileReader();
        reader.onload = () => {
          S.updateProductImage(pid, reader.result);
          S.showToast("Photo produit mise à jour !");
        };
        reader.readAsDataURL(file);
      });
    });
  }

  function renderOrders(el) {
    const orders = S.getState().orders;
    el.innerHTML = `
      <div class="card table-card">
        <div class="table-toolbar">
          <strong style="color:var(--navy);">Commandes clients &amp; Devis enregistrés</strong>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Réf.</th>
                <th>Client</th>
                <th>Article &amp; Modèle</th>
                <th>Tissu &amp; Qté</th>
                <th>Montant</th>
                <th>Statut Atelier</th>
              </tr>
            </thead>
            <tbody>
              ${orders.map((o) => `
                <tr>
                  <td><strong>${esc(o.id)}</strong><div style="font-size:0.75rem;color:var(--text-muted);">${esc(o.date)}</div></td>
                  <td><strong>${esc(o.customer)}</strong><div style="font-size:0.76rem;color:var(--text-muted);">${esc(o.phone)}</div></td>
                  <td><strong>${esc(o.productName)}</strong><div style="font-size:0.76rem;color:var(--text-muted);">${o.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} · ${esc(o.color || "")}</div></td>
                  <td>${esc(o.fabricName || "")}<div style="font-size:0.76rem;color:var(--text-muted);">${o.qty} pcs · ${esc(o.sizeNotes || "")}</div></td>
                  <td><strong>${S.formatFCFA(o.total)}</strong></td>
                  <td>
                    <select class="inline-input" style="width:155px;" data-order-status="${o.id}">
                      ${D.ORDER_STATUSES.map((st) => `<option value="${st}" ${st === o.status ? "selected" : ""}>${st}</option>`).join("")}
                    </select>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll("[data-order-status]").forEach((sel) => {
      sel.addEventListener("change", () => {
        S.updateOrderStatus(sel.getAttribute("data-order-status"), sel.value);
        S.showToast("Statut mis à jour");
      });
    });
  }

  function render() {
    const container = document.getElementById("view-admin");
    if (!container || container.hidden) return;
    if (!unlocked) renderLock(container);
    else renderDashboard(container);
  }

  function init() { S.subscribe(render); }

  return { init, render };
})();
