window.THOMSPORT_STOREFRONT = (function () {
  const D = window.THOMSPORT_DATA;
  const S = window.THOMSPORT_STATE;

  let activeCategory = "all";
  let activeFabricGroup = "all";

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

      return `
        <article class="card product-card" data-product-id="${p.id}">
          <div class="product-media" data-open-modal="${p.id}">
            <img src="${esc(p.image)}" alt="${esc(p.name)}" />
            <span class="product-badge ${p.isPro ? "pro" : ""}">${esc(p.badge)}</span>
            <button type="button" class="wish-toggle ${isWish ? "active" : ""}" data-wish="${p.id}" aria-label="Ajouter aux favoris">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="${isWish ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
            </button>
          </div>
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
              <button type="button" class="btn btn-outline btn-sm" data-quick-add="${p.id}">+ Panier</button>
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

    grid.querySelectorAll("[data-quick-add]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = S.getProductById(btn.getAttribute("data-quick-add"));
        if (!p) return;
        const st = S.getState();
        const fab = S.getFabricById(p.fabrics[0]);
        const complexity = st.priceMode;
        const unitPrice = S.computeUnitPrice(p, {
          complexity,
          fabricId: fab.id,
          markingId: "standard"
        });
        S.addToCart({
          productId: p.id,
          name: p.name,
          image: p.image,
          size: p.sizes[Math.min(1, p.sizes.length - 1)],
          color: p.colors[0],
          fabricId: fab.id,
          fabricName: fab.name,
          complexity,
          markingId: "standard",
          markingLabel: "Standard",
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
      qty: 1
    };

    function draw() {
      const fab = S.getFabricById(sel.fabricId);
      const mark = S.getMarkingById(sel.markingId);
      const unitPrice = S.computeUnitPrice(p, sel);
      const total = unitPrice * sel.qty;
      const sizeStock = p.stock ? (p.stock[sel.size] || 0) : 0;

      body.innerHTML = `
        <div class="modal-product-grid">
          <div class="modal-img-wrap">
            <img src="${esc(p.image)}" alt="${esc(p.name)}" />
          </div>
          <div>
            <div class="product-meta">
              <span class="product-sku">${esc(p.id)}</span>
              <span class="stock-pill ${sizeStock > 0 ? "stock-ok" : "stock-out"}">
                ${sizeStock > 0 ? `Taille ${esc(sel.size)} : ${sizeStock} en stock` : `Taille ${esc(sel.size)} : sur commande`}
              </span>
            </div>
            <h2 id="modal-title" style="margin:6px 0 4px;font-family:var(--font-display);color:var(--navy);">${esc(p.name)}</h2>
            <p style="margin:0 0 12px;color:var(--text-muted);font-size:0.88rem;">
              ${esc(sel.complexity === "complex" ? p.complexDesc : p.simpleDesc)}
            </p>

            <div class="option-group">
              <span class="option-label">1. Modèle</span>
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

            <div class="option-group">
              <span class="option-label">2. Tissu</span>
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
              <span class="option-label">3. Taille</span>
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
              <span class="option-label">5. Marquage</span>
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
        S.addToCart({
          productId: p.id,
          name: p.name,
          image: p.image,
          size: sel.size,
          color: sel.color,
          fabricId: fab.id,
          fabricName: fab.name,
          complexity: sel.complexity,
          markingId: mark.id,
          markingLabel: mark.label,
          unitPrice,
          qty: sel.qty
        });
        modal.hidden = true;
        S.showToast(`${p.name} ajouté au panier`);
      });

      document.getElementById("m-order-wa").addEventListener("click", () => {
        const msg = `Bonjour Thom'Sport COLLECTION ! Je souhaite commander : ${sel.qty}x ${p.name} | ${sel.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} | Tissu : ${fab.name} | Taille : ${sel.size} | Couleur : ${sel.color} | Marquage : ${mark.label} | Total : ${S.formatFCFA(total)}`;
        window.open(`https://wa.me/${D.WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      });
    }

    draw();
    modal.hidden = false;
  }

  // LARGE ZOOMABLE FABRIC CARDS
  function openFabricZoom(fabricId) {
    const f = S.getFabricById(fabricId);
    const modal = document.getElementById("fabric-zoom-modal");
    const body = document.getElementById("fabric-zoom-body");
    if (!f || !modal || !body) return;
    body.innerHTML = `
      <img src="${esc(f.image)}" alt="Gros plan ${esc(f.name)}" class="fabric-zoom-img" />
      <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <h2 style="margin:0;font-family:var(--font-display);color:var(--navy);">${esc(f.name)}</h2>
        <span style="font-weight:800;color:var(--orange-hover);">${f.extra > 0 ? `+${S.formatFCFA(f.extra)}` : "Inclus dans le tarif"}</span>
      </div>
      <div class="fabric-alias" style="margin:4px 0 10px;">${esc(f.alias)}</div>
      <p style="margin:0 0 14px;color:var(--text-muted);">${esc(f.description)}</p>
      <div class="fabric-uses">
        ${f.uses.map((u) => `<span class="use-chip">${esc(u)}</span>`).join("")}
      </div>
    `;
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
        <article class="card fabric-large-card">
          <div class="fabric-large-media" data-zoom-fabric="${f.id}" title="Cliquer pour agrandir le tissu">
            <img src="${esc(f.image)}" alt="Texture gros plan ${esc(f.name)}" />
            <span class="fabric-price-overlay">${f.extra > 0 ? `+${S.formatFCFA(f.extra)}` : "Inclus"}</span>
            <span class="fabric-zoom-hint">Agrandir le tissu</span>
          </div>
          <div class="fabric-large-body">
            <div class="fabric-large-head">
              <h3>${esc(f.name)}</h3>
              <span class="stock-pill ${isLow ? "stock-low" : "stock-ok"}">
                Atelier : ${f.metersAvailable} m (${f.rolls} rouleaux)
              </span>
            </div>
            <div class="fabric-alias">${esc(f.alias)}</div>
            <p>${esc(f.description)}</p>
            <div class="fabric-uses">
              ${f.uses.map((u) => `<span class="use-chip">${esc(u)}</span>`).join("")}
            </div>
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll("[data-zoom-fabric]").forEach((el) => {
      el.addEventListener("click", () => openFabricZoom(el.getAttribute("data-zoom-fabric")));
    });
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

  // DEDICATED MODELS PAGE (Simple vs Complex, NO Quote form)
  function renderModelsGallery() {
    const el = document.getElementById("models-gallery");
    if (!el) return;
    const featured = S.getState().products.slice(0, 10);
    el.innerHTML = featured.map((p) => `
      <article class="card model-cut-card">
        <img src="${esc(p.image)}" alt="${esc(p.name)}" />
        <div class="model-cut-body">
          <h3>${esc(p.name)}</h3>
          <div class="model-cut-row"><strong>Modèle simple (${S.formatFCFA(p.simplePrice)}) :</strong> ${esc(p.simpleDesc)}</div>
          <div class="model-cut-row"><strong>Modèle compliqué (+${S.formatFCFA(p.complexExtra)}) :</strong> ${esc(p.complexDesc)}</div>
          <button type="button" class="btn btn-navy btn-sm" style="margin-top:auto;" data-model-open="${p.id}">Voir cet article</button>
        </div>
      </article>
    `).join("");

    el.querySelectorAll("[data-model-open]").forEach((btn) => {
      btn.addEventListener("click", () => openProductModal(btn.getAttribute("data-model-open")));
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

    const cartEl = document.getElementById("cart-items");
    const footEl = document.getElementById("cart-footer");
    if (cartEl && footEl) {
      if (!st.cart.length) {
        cartEl.innerHTML = `<p style="color:var(--text-muted);text-align:center;margin-top:40px;">Votre panier est vide.</p>`;
        footEl.innerHTML = `<a href="#boutique" class="btn btn-navy" style="width:100%;" id="cart-browse-btn">Ouvrir la boutique</a>`;
        const b = document.getElementById("cart-browse-btn");
        if (b) b.addEventListener("click", () => { document.getElementById("cart-drawer").hidden = true; });
      } else {
        cartEl.innerHTML = st.cart.map((item) => `
          <div class="cart-item">
            <img src="${esc(item.image)}" alt="${esc(item.name)}" />
            <div>
              <strong style="font-size:0.9rem;color:var(--navy);">${esc(item.name)}</strong>
              <div style="font-size:0.76rem;color:var(--text-muted);">
                ${item.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} · ${esc(item.fabricName)} · Taille ${esc(item.size)}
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
            <input type="text" id="promo-input" value="${esc(st.promoCode)}" placeholder="Code promo (THOM15)" style="flex:1;padding:8px 10px;border:1px solid var(--border);border-radius:8px;" />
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
          S.showToast(D.PROMO_CODES[val] ? `Code ${val} appliqué (-15%) !` : "Code non reconnu (essayez THOM15)");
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
          S.showToast(`Commande ${order.id} enregistrée !`);
        });

        document.getElementById("checkout-wa-btn").addEventListener("click", () => {
          const lines = st.cart.map((i) =>
            `- ${i.qty}x ${i.name} | ${i.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} | ${i.fabricName} | Taille ${i.size} = ${S.formatFCFA(i.unitPrice * i.qty)}`
          ).join("\n");
          const msg = `Bonjour Thom'Sport COLLECTION ! Voici ma commande :\n${lines}\nTotal : ${S.formatFCFA(finalTotal)}`;
          window.open(`https://wa.me/${D.WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
        });
      }
    }

    const wishEl = document.getElementById("wishlist-items");
    if (wishEl) {
      if (!st.wishlist.length) {
        wishEl.innerHTML = `<p style="color:var(--text-muted);text-align:center;margin-top:40px;">Aucun favori pour le moment.</p>`;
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
                <span style="font-size:0.78rem;color:var(--text-muted);">Simple : ${S.formatFCFA(p.simplePrice)} · Compliqué : +${S.formatFCFA(p.complexExtra)}</span>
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

  // Reusable Internal Quote Tool (MOUNTED ONLY inside Admin & Thomas views — NEVER in customer UI)
  function mountInternalQuoteBuilder(container, prefix, sourceLabel) {
    const st = S.getState();
    container.innerHTML = `
      <div class="quote-layout">
        <form class="quote-form card" id="${prefix}-quote-form">
          <h3 style="margin:0;font-family:var(--font-display);color:var(--navy);">Créer un devis interne (${esc(sourceLabel)})</h3>
          <div class="form-row-2">
            <div class="field">
              <label for="${prefix}-q-client">Client / Entreprise / Club</label>
              <input type="text" id="${prefix}-q-client" placeholder="Ex : SOCA BTP Douala" required />
            </div>
            <div class="field">
              <label for="${prefix}-q-phone">Téléphone / WhatsApp</label>
              <input type="tel" id="${prefix}-q-phone" placeholder="+237 6XX XXX XXX" required />
            </div>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label for="${prefix}-q-product">Article</label>
              <select id="${prefix}-q-product">
                ${st.products.map((p) => `<option value="${p.id}">${esc(p.name)} (Simple : ${S.formatFCFA(p.simplePrice)})</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="${prefix}-q-complexity">Complexité du modèle</label>
              <select id="${prefix}-q-complexity">
                <option value="simple">Modèle simple (prix de base)</option>
                <option value="complex">Modèle compliqué (supplément technique)</option>
              </select>
            </div>
          </div>
          <div class="form-row-3">
            <div class="field">
              <label for="${prefix}-q-fabric">Tissu</label>
              <select id="${prefix}-q-fabric">
                ${st.fabrics.map((f) => `<option value="${f.id}">${esc(f.name)}${f.extra ? ` (+${S.formatFCFA(f.extra)})` : " (Inclus)"}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="${prefix}-q-marking">Marquage</label>
              <select id="${prefix}-q-marking">
                ${D.MARKING_OPTIONS.map((m) => `<option value="${m.id}">${esc(m.label)}${m.extra ? ` (+${S.formatFCFA(m.extra)})` : ""}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="${prefix}-q-qty">Quantité (pièces)</label>
              <input type="number" id="${prefix}-q-qty" min="1" max="5000" value="25" required />
            </div>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label for="${prefix}-q-color">Couleur</label>
              <input type="text" id="${prefix}-q-color" value="Bleu Nuit / Orange" required />
            </div>
            <div class="field">
              <label for="${prefix}-q-sizes">Répartition des tailles</label>
              <input type="text" id="${prefix}-q-sizes" placeholder="Ex : 10x M, 10x L, 5x XL" />
            </div>
          </div>
          <div class="field">
            <label for="${prefix}-q-notes">Notes internes (atelier / livraison)</label>
            <textarea id="${prefix}-q-notes" rows="2" placeholder="Détails bandes ISO, broderie poitrine/dos, délai souhaité..."></textarea>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Enregistrer ce devis</button>
            <button type="button" class="btn btn-whatsapp" id="${prefix}-q-wa">Envoyer le devis par WhatsApp</button>
          </div>
        </form>

        <aside class="quote-summary card">
          <h3>Calcul du devis (FCFA)</h3>
          <dl class="summary-list" id="${prefix}-q-breakdown"></dl>
        </aside>
      </div>
    `;

    function calc() {
      const p = S.getProductById(document.getElementById(`${prefix}-q-product`).value) || S.getState().products[0];
      const complexity = document.getElementById(`${prefix}-q-complexity`).value;
      const fabricId = document.getElementById(`${prefix}-q-fabric`).value;
      const markingId = document.getElementById(`${prefix}-q-marking`).value;
      const qty = Math.max(1, Number(document.getElementById(`${prefix}-q-qty`).value) || 1);
      const fab = S.getFabricById(fabricId);
      const mark = S.getMarkingById(markingId);
      const unit = S.computeUnitPrice(p, { complexity, fabricId, markingId });
      const subtotal = unit * qty;
      const discRate = S.getBulkDiscount(qty);
      const discount = subtotal * discRate;
      const total = subtotal - discount;

      document.getElementById(`${prefix}-q-breakdown`).innerHTML = `
        <div class="summary-row"><dt>Article</dt><dd>${esc(p.name)}</dd></div>
        <div class="summary-row"><dt>Modèle simple</dt><dd>${S.formatFCFA(p.simplePrice)}</dd></div>
        <div class="summary-row"><dt>Complexité</dt><dd>${complexity === "complex" ? `+${S.formatFCFA(p.complexExtra)}` : "Simple (0)"}</dd></div>
        <div class="summary-row"><dt>Tissu (${esc(fab.name)})</dt><dd>${fab.extra ? `+${S.formatFCFA(fab.extra)}` : "Inclus"}</dd></div>
        <div class="summary-row"><dt>Marquage</dt><dd>${mark.extra ? `+${S.formatFCFA(mark.extra)}` : "Inclus"}</dd></div>
        <div class="summary-row"><dt>Prix unitaire</dt><dd>${S.formatFCFA(unit)}</dd></div>
        <div class="summary-row"><dt>Quantité</dt><dd>${qty} pcs</dd></div>
        ${discRate > 0 ? `<div class="summary-row"><dt>Remise (-${Math.round(discRate * 100)}%)</dt><dd>-${S.formatFCFA(discount)}</dd></div>` : ""}
        <div class="summary-row summary-total"><dt>Total Devis</dt><dd>${S.formatFCFA(total)}</dd></div>
      `;
      return { p, complexity, fab, mark, qty, total };
    }

    calc();
    [`${prefix}-q-product`, `${prefix}-q-complexity`, `${prefix}-q-fabric`, `${prefix}-q-marking`, `${prefix}-q-qty`].forEach((id) => {
      const el = document.getElementById(id);
      if (el) { el.addEventListener("input", calc); el.addEventListener("change", calc); }
    });

    document.getElementById(`${prefix}-quote-form`).addEventListener("submit", (e) => {
      e.preventDefault();
      const q = calc();
      const order = S.createOrder({
        customer: document.getElementById(`${prefix}-q-client`).value.trim(),
        phone: document.getElementById(`${prefix}-q-phone`).value.trim(),
        profile: sourceLabel,
        productId: q.p.id,
        productName: q.p.name,
        complexity: q.complexity,
        fabricId: q.fab.id,
        fabricName: q.fab.name,
        marking: q.mark.id,
        qty: q.qty,
        color: document.getElementById(`${prefix}-q-color`).value.trim(),
        sizeNotes: document.getElementById(`${prefix}-q-sizes`).value.trim() || "À préciser",
        total: q.total,
        notes: document.getElementById(`${prefix}-q-notes`).value.trim()
      });
      S.showToast(`Devis ${order.id} enregistré (${S.formatFCFA(q.total)})`);
    });

    document.getElementById(`${prefix}-q-wa`).addEventListener("click", () => {
      const q = calc();
      const client = document.getElementById(`${prefix}-q-client`).value.trim() || "Client";
      const msg = `Devis Thom'Sport COLLECTION (${client}) : ${q.qty}x ${q.p.name} | ${q.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} | Tissu : ${q.fab.name} | Marquage : ${q.mark.label} | Total : ${S.formatFCFA(q.total)}`;
      window.open(`https://wa.me/${D.WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    });
  }

  const MARKING_COLORS = [
    { name: "Orange Énergie", hex: "#F97316" },
    { name: "Blanc Pur", hex: "#FFFFFF" },
    { name: "Noir Mat", hex: "#111827" },
    { name: "Or Champion", hex: "#EAB308" },
    { name: "Argent Métal", hex: "#CBD5E1" },
    { name: "Bleu Nuit", hex: "#0C172B" },
    { name: "Bleu Royal", hex: "#1D4ED8" },
    { name: "Bleu Ciel", hex: "#38BDF8" },
    { name: "Rouge Vif", hex: "#DC2626" },
    { name: "Bordeaux", hex: "#7F1D1D" },
    { name: "Vert Cameroun", hex: "#15803D" },
    { name: "Vert Fluo", hex: "#A3E635" },
    { name: "Jaune Soleil", hex: "#FACC15" },
    { name: "Violet Pro", hex: "#7C3AED" }
  ];

  function initAtelierStudio() {
    const root = document.getElementById("atelier-studio");
    if (!root) return;
    const st0 = S.getState();
    const cur = {
      productId: st0.products[0].id,
      complexity: "simple",
      fabricId: st0.products[0].fabrics[0],
      markingId: "broderie",
      text: "MON ENTREPRISE",
      number: "10",
      threadColor: MARKING_COLORS[0]
    };

    function draw() {
      const st = S.getState();
      const p = S.getProductById(cur.productId) || st.products[0];
      const fab = S.getFabricById(cur.fabricId);
      const mark = S.getMarkingById(cur.markingId);
      const unit = S.computeUnitPrice(p, { complexity: cur.complexity, fabricId: fab.id, markingId: mark.id });

      root.innerHTML = `
        <div class="card atelier-preview">
          <div class="atelier-stage">
            <img src="${esc(p.image)}" alt="${esc(p.name)}" />
            <div class="atelier-overlay-badge">
              <div>
                <div style="font-size:0.72rem;color:#94a3b8;text-transform:uppercase;">Aperçu marquage (${esc(mark.label)})</div>
                <strong style="font-size:1.05rem;color:${esc(cur.threadColor.hex)};letter-spacing:0.04em;">${esc(cur.text || "VOTRE NOM")} ${cur.number ? "#" + esc(cur.number) : ""}</strong>
              </div>
              <div style="text-align:right;">
                <div style="font-size:0.72rem;color:#94a3b8;">${esc(fab.name)}</div>
                <strong style="color:#fdba74;">${S.formatFCFA(unit)}</strong>
              </div>
            </div>
          </div>
        </div>

        <div class="card quote-form">
          <h3 style="margin:0;font-family:var(--font-display);color:var(--navy);">Configurer votre pièce</h3>
          <div class="form-row-2">
            <div class="field">
              <label for="at-prod">Article (19 collections)</label>
              <select id="at-prod">
                ${st.products.map((item) => `<option value="${item.id}" ${item.id === p.id ? "selected" : ""}>${esc(item.name)} (${S.formatFCFA(item.simplePrice)})</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="at-complex">Modèle</label>
              <select id="at-complex">
                <option value="simple" ${cur.complexity === "simple" ? "selected" : ""}>Modèle simple (${S.formatFCFA(p.simplePrice)})</option>
                <option value="complex" ${cur.complexity === "complex" ? "selected" : ""}>Modèle compliqué (+${S.formatFCFA(p.complexExtra)})</option>
              </select>
            </div>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label for="at-fab">Tissu (11 tissus)</label>
              <select id="at-fab">
                ${st.fabrics.map((f) => `<option value="${f.id}" ${f.id === fab.id ? "selected" : ""}>${esc(f.name)}${f.extra ? ` (+${S.formatFCFA(f.extra)})` : " (Inclus)"}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="at-mark">Marquage</label>
              <select id="at-mark">
                ${D.MARKING_OPTIONS.map((m) => `<option value="${m.id}" ${m.id === mark.id ? "selected" : ""}>${esc(m.label)}${m.extra ? ` (+${S.formatFCFA(m.extra)})` : ""}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label for="at-text">Nom / Entreprise / Club</label>
              <input type="text" id="at-text" maxlength="28" value="${esc(cur.text)}" placeholder="Ex : THOM'SPORT" />
            </div>
            <div class="field">
              <label for="at-num">Numéro (optionnel)</label>
              <input type="text" id="at-num" maxlength="4" value="${esc(cur.number)}" placeholder="Ex : 10" />
            </div>
          </div>
          <div class="field">
            <label>Couleur du fil / flocage : <strong>${esc(cur.threadColor.name)}</strong></label>
            <div class="color-dots">
              ${MARKING_COLORS.map((c, idx) => `<button type="button" class="color-dot ${c.hex === cur.threadColor.hex ? "active" : ""}" style="background:${c.hex};" title="${esc(c.name)}" data-at-color="${idx}"></button>`).join("")}
            </div>
          </div>
          <div class="form-actions" style="padding-top:6px;">
            <button type="button" class="btn btn-primary btn-lg" id="at-add-cart">Ajouter au panier (${S.formatFCFA(unit)})</button>
            <button type="button" class="btn btn-whatsapp btn-lg" id="at-wa">Commander sur WhatsApp</button>
          </div>
        </div>
      `;

      document.getElementById("at-prod").addEventListener("change", (e) => {
        cur.productId = e.target.value;
        const np = S.getProductById(cur.productId);
        if (np) cur.fabricId = np.fabrics[0];
        draw();
      });
      document.getElementById("at-complex").addEventListener("change", (e) => { cur.complexity = e.target.value; draw(); });
      document.getElementById("at-fab").addEventListener("change", (e) => { cur.fabricId = e.target.value; draw(); });
      document.getElementById("at-mark").addEventListener("change", (e) => { cur.markingId = e.target.value; draw(); });
      document.getElementById("at-text").addEventListener("input", (e) => {
        cur.text = e.target.value;
        const strong = root.querySelector(".atelier-overlay-badge strong");
        if (strong) strong.textContent = `${cur.text || "VOTRE NOM"} ${cur.number ? "#" + cur.number : ""}`;
      });
      document.getElementById("at-num").addEventListener("input", (e) => {
        cur.number = e.target.value;
        const strong = root.querySelector(".atelier-overlay-badge strong");
        if (strong) strong.textContent = `${cur.text || "VOTRE NOM"} ${cur.number ? "#" + cur.number : ""}`;
      });
      root.querySelectorAll("[data-at-color]").forEach((btn) => {
        btn.addEventListener("click", () => {
          cur.threadColor = MARKING_COLORS[Number(btn.getAttribute("data-at-color"))] || MARKING_COLORS[0];
          draw();
        });
      });
      document.getElementById("at-add-cart").addEventListener("click", () => {
        S.addToCart({
          productId: p.id,
          name: `${p.name} [${cur.text || "Perso"}${cur.number ? " #" + cur.number : ""}]`,
          image: p.image,
          size: p.sizes[Math.min(1, p.sizes.length - 1)],
          color: `${p.colors[0]} / Fil ${cur.threadColor.name}`,
          fabricId: fab.id,
          fabricName: fab.name,
          complexity: cur.complexity,
          markingId: mark.id,
          markingLabel: mark.label,
          unitPrice: unit,
          qty: 1
        });
        S.showToast("Création Atelier ajoutée au panier !");
      });
      document.getElementById("at-wa").addEventListener("click", () => {
        const msg = `Bonjour Thom'Sport COLLECTION ! Personnalisation Atelier : ${p.name} | ${cur.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} | Tissu : ${fab.name} | Marquage : ${mark.label} (${cur.threadColor.name}) | Texte : ${cur.text} ${cur.number ? "#" + cur.number : ""} | Prix : ${S.formatFCFA(unit)}`;
        window.open(`https://wa.me/${D.WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      });
    }

    draw();
  }

  function initMachinesVideo() {
    const inp = document.getElementById("machine-video-upload");
    const box = document.getElementById("custom-video-preview");
    if (!inp || !box) return;
    inp.addEventListener("change", () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const url = URL.createObjectURL(f);
      box.hidden = false;
      box.innerHTML = `<div class="card" style="padding:16px;"><strong style="display:block;margin-bottom:8px;color:var(--navy);">Aperçu de votre vidéo atelier : ${esc(f.name)}</strong><video controls src="${url}" style="width:100%;max-height:420px;border-radius:10px;background:#000;"></video></div>`;
      S.showToast("Vidéo MP4 chargée pour aperçu !");
    });
  }

  function initCompteProTracker() {
    const form = document.getElementById("track-order-form");
    const result = document.getElementById("track-order-result");
    if (!form || !result) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const ref = document.getElementById("track-order-input").value.trim().toUpperCase();
      const found = S.getState().orders.find((o) => o.id.toUpperCase() === ref);
      if (!found) {
        result.innerHTML = `<div style="padding:12px;border-radius:9px;background:var(--red-soft);color:var(--red);font-size:0.86rem;">Aucune commande trouvée avec la référence <strong>${esc(ref)}</strong>. Essayez par exemple <strong>CMD-2026-104</strong>.</div>`;
        return;
      }
      const stepIdx = D.ORDER_STATUSES.indexOf(found.status);
      result.innerHTML = `
        <div style="padding:14px;border-radius:10px;background:var(--surface-alt);border:1px solid var(--border);">
          <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <strong style="color:var(--navy);">${esc(found.id)} &mdash; ${esc(found.customer)}</strong>
            <span class="stock-pill stock-ok">${esc(found.status)}</span>
          </div>
          <div style="font-size:0.84rem;color:var(--text-muted);margin-bottom:10px;">
            ${found.qty}x ${esc(found.productName)} · ${esc(found.fabricName)} · ${found.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${D.ORDER_STATUSES.map((stName, i) => `
              <span class="use-chip" style="${i <= stepIdx ? "background:var(--navy);color:#fff;" : ""}">${i + 1}. ${esc(stName)}</span>
            `).join("")}
          </div>
        </div>
      `;
    });
  }

  function init() {
    const simpleBtn = document.getElementById("mode-simple-btn");
    const complexBtn = document.getElementById("mode-complex-btn");
    if (simpleBtn) simpleBtn.addEventListener("click", () => S.setPriceMode("simple"));
    if (complexBtn) complexBtn.addEventListener("click", () => S.setPriceMode("complex"));

    const goSimple = document.getElementById("models-go-simple");
    const goComplex = document.getElementById("models-go-complex");
    if (goSimple) goSimple.addEventListener("click", () => S.setPriceMode("simple"));
    if (goComplex) goComplex.addEventListener("click", () => S.setPriceMode("complex"));

    initFabricFilters();
    initSearch();
    initAtelierStudio();
    initMachinesVideo();
    initCompteProTracker();

    const renderAll = () => {
      renderPriceModeBar();
      renderCategoryFilters();
      renderProducts();
      renderFabrics();
      renderModelsGallery();
      renderPacks();
      renderCartAndWishlist();
    };
    renderAll();
    S.subscribe(renderAll);
  }

  return { init, openProductModal, mountInternalQuoteBuilder };
})();
