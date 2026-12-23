window.THOMSPORT_STOREFRONT = (function () {
  const D = window.THOMSPORT_DATA;
  const S = window.THOMSPORT_STATE;

  let activeCategory = "all";
  let activeFabricGroup = "all";
  const cardStyleSelection = {}; // productId -> style index

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderCategoryFilters() {
    const el = document.getElementById("category-filters");
    if (!el) return;
    const products = S.getState().products;
    el.innerHTML = D.CATEGORIES.map((cat) => {
      const count = cat.id === "all"
        ? products.length
        : products.filter((p) => p.category === cat.id).length;
      const activeCls = cat.id === activeCategory ? "active" : "";
      return `<button type="button" class="filter-chip ${activeCls}" data-cat="${cat.id}">${esc(cat.label)} (${count})</button>`;
    }).join("");

    el.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCategory = btn.getAttribute("data-cat");
        renderCategoryFilters();
        renderProducts();
      });
    });
  }

  function renderPriceModeBar() {
    const mode = S.getState().priceMode;
    const simpleBtn = document.getElementById("mode-simple-btn");
    const complexBtn = document.getElementById("mode-complex-btn");
    if (simpleBtn) simpleBtn.classList.toggle("active", mode === "simple");
    if (complexBtn) complexBtn.classList.toggle("active", mode === "complex");
  }

  function renderProducts() {
    const grid = document.getElementById("product-grid");
    if (!grid) return;
    const st = S.getState();
    const list = activeCategory === "all"
      ? st.products
      : st.products.filter((p) => p.category === activeCategory);

    grid.innerHTML = list.map((p) => {
      const totalStock = S.getProductTotalStock(p);
      const stockInfo = S.getStockStatus(totalStock);
      const isWish = st.wishlist.includes(p.id);
      const styleIdx = cardStyleSelection[p.id] || 0;
      const activeImg = (p.styles && p.styles[styleIdx]) ? p.styles[styleIdx].image : p.image;
      const displayPrice = st.priceMode === "complex"
        ? p.simplePrice + p.complexExtra
        : p.simplePrice;
      const priceNote = st.priceMode === "complex"
        ? `Modèle compliqué (Base simple : ${S.formatFCFA(p.simplePrice)})`
        : `Prix modèle simple · Compliqué : <strong>+${S.formatFCFA(p.complexExtra)}</strong>`;

      const fabricNames = p.fabrics
        .map((fid) => S.getFabricById(fid))
        .filter(Boolean)
        .map((f) => f.name)
        .slice(0, 3)
        .join(" · ");

      const styleButtons = p.styles ? `
        <div class="style-switcher" role="group" aria-label="Style visuel">
          ${p.styles.map((stl, idx) => `
            <button type="button" class="style-pill ${idx === styleIdx ? "active" : ""}" data-style-product="${p.id}" data-style-idx="${idx}">${esc(stl.label)}</button>
          `).join("")}
        </div>` : "";

      return `
        <article class="card product-card" data-product-id="${p.id}">
          <div class="product-media" data-open-modal="${p.id}">
            <img src="${esc(activeImg)}" alt="${esc(p.name)}" />
            <span class="product-badge ${p.isPro ? "pro" : ""}">${esc(p.badge)}</span>
            <button type="button" class="wish-toggle ${isWish ? "active" : ""}" data-wish="${p.id}" aria-label="Ajouter aux favoris">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="${isWish ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
            </button>
          </div>
          ${styleButtons}
          <div class="product-body">
            <div class="product-meta">
              <span class="product-sku">${esc(p.id)}</span>
              <span class="stock-pill ${stockInfo.cls}">${esc(stockInfo.label)}</span>
            </div>
            <h3 class="product-title" data-open-modal="${p.id}">${esc(p.name)}</h3>
            <p class="product-fabrics-line">${esc(fabricNames)}</p>
            <div class="price-box">
              <div class="price-main">${S.formatFCFA(displayPrice)}</div>
              <span class="price-note">${priceNote}</span>
            </div>
            <div class="product-actions">
              <button type="button" class="btn btn-navy btn-sm" data-open-modal="${p.id}">Choisir &amp; Commander</button>
              <button type="button" class="btn btn-outline btn-sm" data-quick-add="${p.id}" title="Ajout rapide au panier">+ Panier</button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll("[data-open-modal]").forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.target.closest("[data-wish]")) return;
        openProductModal(el.getAttribute("data-open-modal"));
      });
    });

    grid.querySelectorAll("[data-wish]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const added = S.toggleWishlist(btn.getAttribute("data-wish"));
        S.showToast(added ? "Ajouté à vos favoris" : "Retiré des favoris");
      });
    });

    grid.querySelectorAll("[data-style-product]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.getAttribute("data-style-product");
        const idx = Number(btn.getAttribute("data-style-idx")) || 0;
        cardStyleSelection[pid] = idx;
        renderProducts();
      });
    });

    grid.querySelectorAll("[data-quick-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = S.getProductById(btn.getAttribute("data-quick-add"));
        if (!p) return;
        const st = S.getState();
        const fab = S.getFabricById(p.fabrics[0]);
        const styleIdx = cardStyleSelection[p.id] || 0;
        const styleObj = p.styles && p.styles[styleIdx];
        const complexity = st.priceMode;
        const unitPrice = S.computeUnitPrice(p, {
          complexity,
          fabricId: fab.id,
          markingId: "standard"
        });
        S.addToCart({
          productId: p.id,
          name: p.name,
          image: styleObj ? styleObj.image : p.image,
          size: p.sizes[Math.min(1, p.sizes.length - 1)],
          color: p.colors[0],
          fabricId: fab.id,
          fabricName: fab.name,
          complexity,
          markingId: "standard",
          markingLabel: "Standard",
          styleLabel: styleObj ? styleObj.label : "",
          unitPrice,
          qty: 1
        });
        S.showToast(`${p.name} ajouté au panier`);
      });
    });
  }

  function openProductModal(productId) {
    const p = S.getProductById(productId);
    const modal = document.getElementById("product-modal");
    const body = document.getElementById("product-modal-body");
    if (!p || !modal || !body) return;

    const st = S.getState();
    const sel = {
      complexity: st.priceMode,
      fabricId: p.fabrics[0],
      color: p.colors[0],
      size: p.sizes.find((sz) => (p.stock[sz] || 0) > 0) || p.sizes[0],
      markingId: "standard",
      styleIdx: cardStyleSelection[p.id] || 0,
      qty: 1
    };

    function draw() {
      const fab = S.getFabricById(sel.fabricId);
      const mark = S.getMarkingById(sel.markingId);
      const unitPrice = S.computeUnitPrice(p, sel);
      const total = unitPrice * sel.qty;
      const activeImg = (p.styles && p.styles[sel.styleIdx]) ? p.styles[sel.styleIdx].image : p.image;
      const sizeStock = p.stock ? (p.stock[sel.size] || 0) : 0;

      body.innerHTML = `
        <div class="modal-product-grid">
          <div>
            <div class="modal-img-wrap">
              <img src="${esc(activeImg)}" alt="${esc(p.name)}" />
            </div>
            ${p.styles ? `
              <div class="modal-thumbs">
                ${p.styles.map((stl, idx) => `
                  <button type="button" class="modal-thumb-btn ${idx === sel.styleIdx ? "active" : ""}" data-m-style="${idx}" title="${esc(stl.label)}">
                    <img src="${esc(stl.image)}" alt="${esc(stl.label)}" />
                  </button>
                `).join("")}
              </div>` : ""}
          </div>

          <div>
            <div class="product-meta">
              <span class="product-sku">${esc(p.id)}</span>
              <span class="stock-pill ${sizeStock > 0 ? "stock-ok" : "stock-out"}">
                ${sizeStock > 0 ? `Taille ${esc(sel.size)} : ${sizeStock} en stock` : `Taille ${esc(sel.size)} : sur commande atelier`}
              </span>
            </div>
            <h2 id="modal-title" style="margin:6px 0 4px;font-family:var(--font-display);color:var(--navy);">${esc(p.name)}</h2>
            <p style="margin:0 0 12px;color:var(--text-muted);font-size:0.88rem;">
              ${esc(sel.complexity === "complex" ? p.complexDesc : p.simpleDesc)}
            </p>

            <div class="option-group">
              <span class="option-label">1. Type de modèle (Tarification)</span>
              <div class="complexity-cards">
                <button type="button" class="complexity-card ${sel.complexity === "simple" ? "active" : ""}" data-m-complex="simple">
                  <strong>Modèle simple</strong>
                  <span>${S.formatFCFA(p.simplePrice)} (base)</span>
                </button>
                <button type="button" class="complexity-card ${sel.complexity === "complex" ? "active" : ""}" data-m-complex="complex">
                  <strong>Modèle compliqué</strong>
                  <span>+${S.formatFCFA(p.complexExtra)} (finition technique)</span>
                </button>
              </div>
            </div>

            ${p.styles ? `
              <div class="option-group">
                <span class="option-label">Style du chapeau / casquette</span>
                <div class="pill-choices">
                  ${p.styles.map((stl, idx) => `
                    <button type="button" class="choice-pill ${idx === sel.styleIdx ? "active" : ""}" data-m-style="${idx}">${esc(stl.label)}</button>
                  `).join("")}
                </div>
              </div>` : ""}

            <div class="option-group">
              <span class="option-label">2. Tissu choisi</span>
              <div class="pill-choices">
                ${p.fabrics.map((fid) => {
                  const f = S.getFabricById(fid);
                  if (!f) return "";
                  const extraTxt = f.extra > 0 ? ` (+${S.formatFCFA(f.extra)})` : " (Inclus)";
                  return `<button type="button" class="choice-pill ${fid === sel.fabricId ? "active" : ""}" data-m-fabric="${fid}">${esc(f.name)}${extraTxt}</button>`;
                }).join("")}
              </div>
            </div>

            <div class="option-group">
              <span class="option-label">3. Taille (stock réel)</span>
              <div class="pill-choices">
                ${p.sizes.map((sz) => {
                  const q = (p.stock && p.stock[sz]) || 0;
                  return `<button type="button" class="choice-pill ${sz === sel.size ? "active" : ""} ${q === 0 ? "out" : ""}" data-m-size="${sz}">${esc(sz)} (${q})</button>`;
                }).join("")}
              </div>
            </div>

            <div class="option-group">
              <span class="option-label">4. Couleur</span>
              <div class="pill-choices">
                ${p.colors.map((c) => `
                  <button type="button" class="choice-pill ${c === sel.color ? "active" : ""}" data-m-color="${esc(c)}">${esc(c)}</button>
                `).join("")}
              </div>
            </div>

            <div class="option-group">
              <span class="option-label">5. Marquage atelier</span>
              <div class="pill-choices">
                ${D.MARKING_OPTIONS.map((m) => `
                  <button type="button" class="choice-pill ${m.id === sel.markingId ? "active" : ""}" data-m-mark="${m.id}">
                    ${esc(m.label)}${m.extra ? ` (+${S.formatFCFA(m.extra)})` : ""}
                  </button>
                `).join("")}
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 0;border-top:1px solid var(--border);margin-top:14px;">
              <div>
                <div style="font-size:0.78rem;color:var(--text-muted);">Total (${sel.qty} pièce${sel.qty > 1 ? "s" : ""})</div>
                <div style="font-family:var(--font-display);font-size:1.35rem;font-weight:800;color:var(--orange-hover);">${S.formatFCFA(total)}</div>
              </div>
              <div class="qty-stepper">
                <button type="button" id="m-qty-minus">-</button>
                <span>${sel.qty}</span>
                <button type="button" id="m-qty-plus">+</button>
              </div>
            </div>

            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-lg" id="m-add-cart" style="flex:1;">Ajouter au panier</button>
              <button type="button" class="btn btn-whatsapp btn-lg" id="m-order-wa">WhatsApp</button>
            </div>
          </div>
        </div>
      `;

      body.querySelectorAll("[data-m-complex]").forEach((b) => {
        b.addEventListener("click", () => { sel.complexity = b.getAttribute("data-m-complex"); draw(); });
      });
      body.querySelectorAll("[data-m-style]").forEach((b) => {
        b.addEventListener("click", () => { sel.styleIdx = Number(b.getAttribute("data-m-style")) || 0; draw(); });
      });
      body.querySelectorAll("[data-m-fabric]").forEach((b) => {
        b.addEventListener("click", () => { sel.fabricId = b.getAttribute("data-m-fabric"); draw(); });
      });
      body.querySelectorAll("[data-m-size]").forEach((b) => {
        b.addEventListener("click", () => { sel.size = b.getAttribute("data-m-size"); draw(); });
      });
      body.querySelectorAll("[data-m-color]").forEach((b) => {
        b.addEventListener("click", () => { sel.color = b.getAttribute("data-m-color"); draw(); });
      });
      body.querySelectorAll("[data-m-mark]").forEach((b) => {
        b.addEventListener("click", () => { sel.markingId = b.getAttribute("data-m-mark"); draw(); });
      });
      const minus = document.getElementById("m-qty-minus");
      const plus = document.getElementById("m-qty-plus");
      if (minus) minus.addEventListener("click", () => { sel.qty = Math.max(1, sel.qty - 1); draw(); });
      if (plus) plus.addEventListener("click", () => { sel.qty = Math.min(500, sel.qty + 1); draw(); });

      document.getElementById("m-add-cart").addEventListener("click", () => {
        const styleObj = p.styles && p.styles[sel.styleIdx];
        S.addToCart({
          productId: p.id,
          name: p.name,
          image: activeImg,
          size: sel.size,
          color: sel.color,
          fabricId: fab.id,
          fabricName: fab.name,
          complexity: sel.complexity,
          markingId: mark.id,
          markingLabel: mark.label,
          styleLabel: styleObj ? styleObj.label : "",
          unitPrice,
          qty: sel.qty
        });
        modal.hidden = true;
        S.showToast(`${p.name} ajouté au panier`);
      });

      document.getElementById("m-order-wa").addEventListener("click", () => {
        const styleTxt = (p.styles && p.styles[sel.styleIdx]) ? ` (${p.styles[sel.styleIdx].label})` : "";
        const msg = `Bonjour Thom'Sport COLLECTION ! Je souhaite commander : ${sel.qty}x ${p.name}${styleTxt} | ${sel.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} | Tissu : ${fab.name} | Taille : ${sel.size} | Couleur : ${sel.color} | Marquage : ${mark.label} | Total estimé : ${S.formatFCFA(total)}`;
        window.open(`https://wa.me/${D.WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      });
    }

    draw();
    modal.hidden = false;
  }

  function renderFabrics() {
    const grid = document.getElementById("fabric-grid");
    if (!grid) return;
    const fabrics = S.getState().fabrics;
    const list = activeFabricGroup === "all"
      ? fabrics
      : fabrics.filter((f) => f.group === activeFabricGroup);

    grid.innerHTML = list.map((f) => {
      const isLow = f.metersAvailable <= f.minAlertMeters;
      return `
        <article class="card fabric-card">
          <div class="fabric-card-top">
            <div class="fabric-title-wrap">
              <span class="fabric-swatch" style="background:${esc(f.color)};"></span>
              <div>
                <h3>${esc(f.name)}</h3>
                <span class="fabric-alias">${esc(f.alias)}</span>
              </div>
            </div>
            <span class="fabric-price-tag">${f.extra > 0 ? `+${S.formatFCFA(f.extra)}` : "Inclus"}</span>
          </div>
          <p>${esc(f.description)}</p>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:0.78rem;">
            <span class="stock-pill ${isLow ? "stock-low" : "stock-ok"}">
              Atelier : ${f.metersAvailable} m (${f.rolls} rouleaux)
            </span>
          </div>
          <div class="fabric-uses">
            ${f.uses.map((u) => `<span class="use-chip">${esc(u)}</span>`).join("")}
          </div>
        </article>
      `;
    }).join("");
  }

  function initFabricFilters() {
    const wrap = document.getElementById("fabric-filters");
    if (!wrap) return;
    wrap.querySelectorAll("[data-fabric-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFabricGroup = btn.getAttribute("data-fabric-group");
        wrap.querySelectorAll("[data-fabric-group]").forEach((b) => b.classList.toggle("active", b === btn));
        renderFabrics();
      });
    });
  }

  function initQuoteStudio() {
    const prodSelect = document.getElementById("q-product");
    const fabSelect = document.getElementById("q-fabric");
    const form = document.getElementById("custom-quote-form");
    if (!prodSelect || !fabSelect || !form) return;

    function populateSelects() {
      const st = S.getState();
      const prevP = prodSelect.value;
      const prevF = fabSelect.value;
      prodSelect.innerHTML = st.products.map((p) =>
        `<option value="${p.id}">${esc(p.name)} (Simple : ${S.formatFCFA(p.simplePrice)})</option>`
      ).join("");
      fabSelect.innerHTML = st.fabrics.map((f) =>
        `<option value="${f.id}">${esc(f.name)}${f.extra ? ` (+${S.formatFCFA(f.extra)})` : " (Inclus)"}</option>`
      ).join("");
      if (prevP && st.products.some((p) => p.id === prevP)) prodSelect.value = prevP;
      if (prevF && st.fabrics.some((f) => f.id === prevF)) fabSelect.value = prevF;
    }

    function calculateQuote() {
      const p = S.getProductById(prodSelect.value) || S.getState().products[0];
      const complexity = document.getElementById("q-complexity").value;
      const fabricId = fabSelect.value;
      const markingId = document.getElementById("q-marking").value;
      const qty = Math.max(1, Number(document.getElementById("q-qty").value) || 1);
      const fab = S.getFabricById(fabricId);
      const mark = S.getMarkingById(markingId);
      const unit = S.computeUnitPrice(p, { complexity, fabricId, markingId });
      const subtotal = unit * qty;
      const discRate = S.getBulkDiscount(qty);
      const discount = subtotal * discRate;
      const total = subtotal - discount;

      const img = document.getElementById("q-preview-img");
      if (img) img.src = p.image;

      const breakdown = document.getElementById("quote-breakdown");
      if (breakdown) {
        breakdown.innerHTML = `
          <div class="summary-row"><dt>Article</dt><dd>${esc(p.name)}</dd></div>
          <div class="summary-row"><dt>Prix modèle simple</dt><dd>${S.formatFCFA(p.simplePrice)}</dd></div>
          <div class="summary-row"><dt>Complexité</dt><dd>${complexity === "complex" ? `Compliqué (+${S.formatFCFA(p.complexExtra)})` : "Simple (0 FCFA)"}</dd></div>
          <div class="summary-row"><dt>Tissu (${esc(fab.name)})</dt><dd>${fab.extra ? `+${S.formatFCFA(fab.extra)}` : "Inclus"}</dd></div>
          <div class="summary-row"><dt>Marquage</dt><dd>${mark.extra ? `+${S.formatFCFA(mark.extra)}` : "Inclus"}</dd></div>
          <div class="summary-row"><dt>Prix unitaire</dt><dd>${S.formatFCFA(unit)}</dd></div>
          <div class="summary-row"><dt>Quantité</dt><dd>${qty} pièces</dd></div>
          ${discRate > 0 ? `<div class="summary-row"><dt>Remise volume (-${Math.round(discRate * 100)}%)</dt><dd>-${S.formatFCFA(discount)}</dd></div>` : ""}
          <div class="summary-row summary-total"><dt>Total estimé</dt><dd>${S.formatFCFA(total)}</dd></div>
        `;
      }
      return { p, complexity, fab, mark, qty, unit, total };
    }

    populateSelects();
    calculateQuote();

    ["q-product", "q-complexity", "q-fabric", "q-marking", "q-qty"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", calculateQuote);
      if (el) el.addEventListener("change", calculateQuote);
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = calculateQuote();
      const order = S.createOrder({
        customer: document.getElementById("q-name").value.trim(),
        phone: document.getElementById("q-phone").value.trim(),
        profile: document.getElementById("q-profile").value,
        productId: q.p.id,
        productName: q.p.name,
        complexity: q.complexity,
        fabricId: q.fab.id,
        fabricName: q.fab.name,
        marking: q.mark.id,
        qty: q.qty,
        color: document.getElementById("q-color").value.trim(),
        sizeNotes: document.getElementById("q-notes").value.trim() || "À préciser avec l'atelier",
        total: q.total,
        notes: document.getElementById("q-notes").value.trim()
      });
      S.showToast(`Devis ${order.id} enregistré et transmis à l'atelier !`);
      form.reset();
      document.getElementById("q-qty").value = 25;
      document.getElementById("q-color").value = "Bleu Nuit / Orange";
      calculateQuote();
    });

    const waBtn = document.getElementById("quote-whatsapp-btn");
    if (waBtn) {
      waBtn.addEventListener("click", () => {
        const q = calculateQuote();
        const name = document.getElementById("q-name").value.trim() || "Client";
        const notes = document.getElementById("q-notes").value.trim();
        const msg = `Bonjour Thom'Sport COLLECTION ! Devis (${name}) : ${q.qty}x ${q.p.name} | ${q.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} | Tissu : ${q.fab.name} | Marquage : ${q.mark.label} | Total estimé : ${S.formatFCFA(q.total)}${notes ? " | Notes : " + notes : ""}`;
        window.open(`https://wa.me/${D.WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      });
    }

    S.subscribe(() => {
      populateSelects();
      calculateQuote();
    });
  }

  function renderPacks() {
    const grid = document.getElementById("packs-grid");
    if (!grid) return;
    grid.innerHTML = D.PACKS.map((pk) => {
      const items = pk.productIds.map((id) => S.getProductById(id)).filter(Boolean);
      const rawTotal = items.reduce((sum, p) => sum + p.simplePrice, 0);
      const finalTotal = Math.round(rawTotal * (1 - pk.discount));
      return `
        <article class="card pack-card">
          <div class="pack-thumbs">
            ${items.map((p) => `<img src="${esc(p.image)}" alt="${esc(p.name)}" />`).join("")}
          </div>
          <h3>${esc(pk.title)}</h3>
          <p style="margin:0;font-size:0.86rem;color:var(--text-muted);">${esc(pk.desc)}</p>
          <ul class="pack-items-list">
            ${items.map((p) => `<li>${esc(p.name)} (${S.formatFCFA(p.simplePrice)})</li>`).join("")}
          </ul>
          <div class="pack-price-row">
            <span class="pack-old-price">${S.formatFCFA(rawTotal)}</span>
            <span class="pack-new-price">${S.formatFCFA(finalTotal)}</span>
          </div>
          <button type="button" class="btn btn-primary" data-add-pack="${pk.id}">Ajouter le pack au panier</button>
        </article>
      `;
    }).join("");

    grid.querySelectorAll("[data-add-pack]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pk = D.PACKS.find((x) => x.id === btn.getAttribute("data-add-pack"));
        if (!pk) return;
        pk.productIds.forEach((pid) => {
          const p = S.getProductById(pid);
          if (!p) return;
          const fab = S.getFabricById(p.fabrics[0]);
          S.addToCart({
            productId: p.id,
            name: p.name + " (Pack -15%)",
            image: p.image,
            size: p.sizes[Math.min(1, p.sizes.length - 1)],
            color: p.colors[0],
            fabricId: fab.id,
            fabricName: fab.name,
            complexity: "simple",
            markingId: "standard",
            markingLabel: "Standard",
            unitPrice: Math.round(p.simplePrice * (1 - pk.discount)),
            qty: 1
          });
        });
        S.showToast(`${pk.title} ajouté au panier !`);
      });
    });
  }

  function renderCartAndWishlist() {
    const st = S.getState();
    const totalQty = st.cart.reduce((s, i) => s + i.qty, 0);
    const cartBadge = document.getElementById("cart-count");
    const wishBadge = document.getElementById("wishlist-count");
    if (cartBadge) cartBadge.textContent = String(totalQty);
    if (wishBadge) wishBadge.textContent = String(st.wishlist.length);

    // Cart Drawer Body
    const cartEl = document.getElementById("cart-items");
    const footEl = document.getElementById("cart-footer");
    if (cartEl && footEl) {
      if (!st.cart.length) {
        cartEl.innerHTML = `<p style="color:var(--text-muted);text-align:center;margin-top:40px;">Votre panier est vide. Parcourez nos tenues de travail et articles de sport !</p>`;
        footEl.innerHTML = `<button type="button" class="btn btn-navy" style="width:100%;" id="cart-browse-btn">Voir la boutique</button>`;
        const b = document.getElementById("cart-browse-btn");
        if (b) b.addEventListener("click", () => { document.getElementById("cart-drawer").hidden = true; });
      } else {
        cartEl.innerHTML = st.cart.map((item) => `
          <div class="cart-item">
            <img src="${esc(item.image)}" alt="${esc(item.name)}" />
            <div>
              <strong style="font-size:0.9rem;color:var(--navy);">${esc(item.name)}</strong>
              <div style="font-size:0.76rem;color:var(--text-muted);">
                ${item.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} · ${esc(item.fabricName)} · Taille ${esc(item.size)}${item.styleLabel ? " · " + esc(item.styleLabel) : ""}
              </div>
              <div style="font-size:0.76rem;color:var(--text-muted);">${esc(item.color)} · ${esc(item.markingLabel)}</div>
              <div class="cart-qty-row">
                <div class="qty-stepper">
                  <button type="button" data-cart-dec="${esc(item.key)}">-</button>
                  <span>${item.qty}</span>
                  <button type="button" data-cart-inc="${esc(item.key)}">+</button>
                </div>
                <strong style="color:var(--navy);">${S.formatFCFA(item.unitPrice * item.qty)}</strong>
              </div>
            </div>
          </div>
        `).join("");

        const subtotal = st.cart.reduce((s, i) => s + i.unitPrice * i.qty, 0);
        const promoRate = D.PROMO_CODES[st.promoCode] || 0;
        const promoAmount = Math.round(subtotal * promoRate);
        const finalTotal = subtotal - promoAmount;

        footEl.innerHTML = `
          <div style="display:flex;gap:8px;margin-bottom:12px;">
            <input type="text" id="promo-input" value="${esc(st.promoCode)}" placeholder="Code promo (ex : THOM15)" style="flex:1;padding:8px 10px;border:1px solid var(--border);border-radius:8px;" />
            <button type="button" class="btn btn-outline btn-sm" id="apply-promo-btn">Appliquer</button>
          </div>
          <div class="summary-row" style="font-size:0.88rem;margin-bottom:4px;"><dt>Sous-total</dt><dd>${S.formatFCFA(subtotal)}</dd></div>
          ${promoRate > 0 ? `<div class="summary-row" style="font-size:0.88rem;color:var(--green);margin-bottom:4px;"><dt>Promo ${esc(st.promoCode)} (-15%)</dt><dd>-${S.formatFCFA(promoAmount)}</dd></div>` : ""}
          <div class="summary-row summary-total" style="margin-bottom:12px;"><dt>Total à payer</dt><dd>${S.formatFCFA(finalTotal)}</dd></div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <button type="button" class="btn btn-primary" id="checkout-order-btn">Valider la commande (MTN MoMo / OM)</button>
            <button type="button" class="btn btn-whatsapp" id="checkout-wa-btn">Commander via WhatsApp</button>
          </div>
        `;

        cartEl.querySelectorAll("[data-cart-dec]").forEach((b) => {
          b.addEventListener("click", () => S.updateCartQty(b.getAttribute("data-cart-dec"), -1));
        });
        cartEl.querySelectorAll("[data-cart-inc]").forEach((b) => {
          b.addEventListener("click", () => S.updateCartQty(b.getAttribute("data-cart-inc"), 1));
        });

        document.getElementById("apply-promo-btn").addEventListener("click", () => {
          const val = document.getElementById("promo-input").value.trim().toUpperCase();
          S.setPromoCode(val);
          S.showToast(D.PROMO_CODES[val] ? `Code ${val} appliqué (-15%) !` : "Code promo non reconnu (essayez THOM15)");
        });

        document.getElementById("checkout-order-btn").addEventListener("click", () => {
          const summaryTxt = st.cart.map((i) => `${i.qty}x ${i.name} (${i.size}, ${i.complexity})`).join(" ; ");
          const first = st.cart[0];
          const order = S.createOrder({
            customer: "Client Boutique en ligne",
            phone: "À confirmer WhatsApp / MoMo",
            profile: "Boutique",
            productId: first.productId,
            productName: st.cart.length > 1 ? `${first.name} (+${st.cart.length - 1} autres)` : first.name,
            complexity: first.complexity,
            fabricId: first.fabricId,
            fabricName: first.fabricName,
            marking: first.markingId,
            qty: totalQty,
            color: first.color,
            sizeNotes: summaryTxt,
            total: finalTotal,
            notes: "Commande passée depuis le panier boutique."
          });
          S.clearCart();
          document.getElementById("cart-drawer").hidden = true;
          S.showToast(`Commande ${order.id} enregistrée ! Suivie dans Admin & Atelier.`);
        });

        document.getElementById("checkout-wa-btn").addEventListener("click", () => {
          const lines = st.cart.map((i) =>
            `- ${i.qty}x ${i.name} | ${i.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} | ${i.fabricName} | Taille ${i.size} | ${i.color} = ${S.formatFCFA(i.unitPrice * i.qty)}`
          ).join("\n");
          const msg = `Bonjour Thom'Sport COLLECTION ! Voici ma commande :\n${lines}\nTotal : ${S.formatFCFA(finalTotal)}`;
          window.open(`https://wa.me/${D.WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
        });
      }
    }

    // Wishlist Drawer
    const wishEl = document.getElementById("wishlist-items");
    if (wishEl) {
      if (!st.wishlist.length) {
        wishEl.innerHTML = `<p style="color:var(--text-muted);text-align:center;margin-top:40px;">Aucun article en favori pour le moment.</p>`;
      } else {
        wishEl.innerHTML = st.wishlist.map((pid) => {
          const p = S.getProductById(pid);
          if (!p) return "";
          return `
            <div class="cart-item">
              <img src="${esc(p.image)}" alt="${esc(p.name)}" />
              <div>
                <strong style="font-size:0.9rem;color:var(--navy);">${esc(p.name)}</strong>
                <div style="font-size:0.82rem;color:var(--orange-hover);font-weight:700;">${S.formatFCFA(p.simplePrice)}</div>
                <div style="display:flex;gap:8px;margin-top:8px;">
                  <button type="button" class="btn btn-navy btn-sm" data-wish-open="${p.id}">Configurer</button>
                  <button type="button" class="btn btn-outline btn-sm" data-wish-rm="${p.id}">Retirer</button>
                </div>
              </div>
            </div>
          `;
        }).join("");
        wishEl.querySelectorAll("[data-wish-open]").forEach((b) => {
          b.addEventListener("click", () => {
            document.getElementById("wishlist-drawer").hidden = true;
            openProductModal(b.getAttribute("data-wish-open"));
          });
        });
        wishEl.querySelectorAll("[data-wish-rm]").forEach((b) => {
          b.addEventListener("click", () => S.toggleWishlist(b.getAttribute("data-wish-rm")));
        });
      }
    }
  }

  function initSearch() {
    const input = document.getElementById("search-input");
    const results = document.getElementById("search-results");
    if (!input || !results) return;

    function run() {
      const q = input.value.trim().toLowerCase();
      const st = S.getState();
      const matches = st.products.filter((p) => {
        const fabNames = p.fabrics.map((fid) => (S.getFabricById(fid) || {}).name || "").join(" ").toLowerCase();
        return !q ||
          p.name.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q) ||
          p.simpleDesc.toLowerCase().includes(q) ||
          fabNames.includes(q);
      });

      results.innerHTML = matches.length
        ? matches.map((p) => `
            <div class="search-row" data-sr-id="${p.id}">
              <img src="${esc(p.image)}" alt="${esc(p.name)}" />
              <div style="flex:1;">
                <strong style="display:block;color:var(--navy);font-size:0.9rem;">${esc(p.name)}</strong>
                <span style="font-size:0.78rem;color:var(--text-muted);">Modèle simple : ${S.formatFCFA(p.simplePrice)} · Compliqué : +${S.formatFCFA(p.complexExtra)}</span>
              </div>
            </div>
          `).join("")
        : `<p style="color:var(--text-muted);text-align:center;">Aucun résultat pour « ${esc(q)} ».</p>`;

      results.querySelectorAll("[data-sr-id]").forEach((row) => {
        row.addEventListener("click", () => {
          document.getElementById("search-modal").hidden = true;
          openProductModal(row.getAttribute("data-sr-id"));
        });
      });
    }

    input.addEventListener("input", run);
    document.getElementById("open-search-btn").addEventListener("click", () => {
      document.getElementById("search-modal").hidden = false;
      run();
      setTimeout(() => input.focus(), 50);
    });
  }

  function init() {
    const simpleBtn = document.getElementById("mode-simple-btn");
    const complexBtn = document.getElementById("mode-complex-btn");
    if (simpleBtn) simpleBtn.addEventListener("click", () => S.setPriceMode("simple"));
    if (complexBtn) complexBtn.addEventListener("click", () => S.setPriceMode("complex"));

    document.querySelectorAll("[data-quick-product]").forEach((card) => {
      card.addEventListener("click", () => openProductModal(card.getAttribute("data-quick-product")));
    });

    initFabricFilters();
    initQuoteStudio();
    initSearch();

    const renderAll = () => {
      renderPriceModeBar();
      renderCategoryFilters();
      renderProducts();
      renderFabrics();
      renderPacks();
      renderCartAndWishlist();
    };
    renderAll();
    S.subscribe(renderAll);
  }

  return { init, openProductModal };
})();
