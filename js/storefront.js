window.THOMSPORT_STOREFRONT = (function () {
  const D = window.THOMSPORT_DATA;
  const S = window.THOMSPORT_STATE;

  let activeCategory = "all";
  let activeFabricGroup = "all";
  const cardSelectedColor = {};
  const garmentBaseCache = {};
  const recolorUrlCache = {};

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

  function colorNameToHex(part) {
    const s = String(part || "").trim().toLowerCase();
    if (s.includes("bleu nuit") || s.includes("marine")) return "#132445";
    if (s.includes("bleu royal")) return "#1d4ed8";
    if (s.includes("bleu ciel") || s.includes("ciel")) return "#38bdf8";
    if (s.includes("turquoise") || s.includes("cyan")) return "#06b6d4";
    if (s.includes("indigo")) return "#4338ca";
    if (s.includes("bleu")) return "#1e40af";
    if (s.includes("blanc") || s.includes("ivoire") || s.includes("crème") || s.includes("creme")) return "#f1f4f8";
    if (s.includes("noir")) return "#181b22";
    if (s.includes("bordeaux") || s.includes("grenat")) return "#7f1d1d";
    if (s.includes("rouge")) return "#d21c24";
    if (s.includes("corail") || s.includes("saumon")) return "#f97360";
    if (s.includes("vert fluo")) return "#4ade80";
    if (s.includes("vert forêt") || s.includes("vert foret")) return "#14532d";
    if (s.includes("menthe")) return "#34d399";
    if (s.includes("olive") || s.includes("kaki")) return "#5c6142";
    if (s.includes("vert")) return "#168a42";
    if (s.includes("bandes gris") || s.includes("gris") || s.includes("argent")) return "#848c98";
    if (s.includes("jaune fluo") || s === "fluo") return "#d9f93d";
    if (s.includes("jaune") || s.includes("doré") || s.includes("dore") || s === "or") return "#f4c81a";
    if (s.includes("orange fluo")) return "#ff5500";
    if (s.includes("orange")) return "#f26c16";
    if (s.includes("lilas") || s.includes("mauve")) return "#a78bfa";
    if (s.includes("violet") || s.includes("pourpre")) return "#7c3aed";
    if (s.includes("fuchsia") || s.includes("magenta")) return "#d946ef";
    if (s.includes("rose")) return "#ec4899";
    if (s.includes("marron") || s.includes("chocolat")) return "#78350f";
    if (s.includes("camel")) return "#b47b44";
    if (s.includes("beige") || s.includes("sable")) return "#d6c5a3";
    return null;
  }

  function getSwatchHex(colorLabel) {
    const parts = String(colorLabel || "").split(/[\/&+]/).map((x) => x.trim()).filter(Boolean);
    if (parts.length >= 2) {
      const c1 = colorNameToHex(parts[0]) || "#071226";
      const c2 = colorNameToHex(parts[1]) || "#ff6b00";
      return `linear-gradient(135deg, ${c1} 50%, ${c2} 50%)`;
    }
    return colorNameToHex(colorLabel) || "#071226";
  }

  function parseHexRgb(hex) {
    const clean = String(hex || "").replace("#", "");
    if (clean.length !== 6) return null;
    const n = parseInt(clean, 16);
    if (Number.isNaN(n)) return null;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function getProductBaseInfo(product) {
    if (!product) return { baseType: "navy", defaultColor: "Bleu Nuit" };
    if (product.id === "TS-TR-012" || String(product.image || "").includes("chasuble")) {
      return { baseType: "fluo", defaultColor: "Jaune Fluo" };
    }
    return { baseType: "navy", defaultColor: "Bleu Nuit" };
  }

  function getRecolorTargetHex(colorLabel) {
    const parts = String(colorLabel || "").split(/[\/&+,]/).map((x) => x.trim()).filter(Boolean);
    for (let i = 0; i < parts.length; i++) {
      const hx = colorNameToHex(parts[i]);
      if (hx) return hx;
    }
    return colorNameToHex(colorLabel);
  }

  function analyzeGarmentImage(imgUrl, baseType, cb) {
    const key = `${imgUrl}|${baseType}`;
    const cached = garmentBaseCache[key];
    if (cached && cached.ready) {
      cb(cached);
      return;
    }
    if (cached && cached.waiters) {
      cached.waiters.push(cb);
      return;
    }
    const entry = { ready: false, waiters: [cb] };
    garmentBaseCache[key] = entry;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const maxDim = 520;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || 400) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || 400) * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;

        const sampleAt = (x, y) => {
          const i = (y * w + x) * 4;
          return [d[i], d[i + 1], d[i + 2]];
        };
        const corners = [
          sampleAt(2, 2),
          sampleAt(Math.max(0, w - 3), 2),
          sampleAt(2, Math.max(0, h - 3)),
          sampleAt(Math.max(0, w - 3), Math.max(0, h - 3))
        ];
        const bgR = (corners[0][0] + corners[1][0] + corners[2][0] + corners[3][0]) / 4;
        const bgG = (corners[0][1] + corners[1][1] + corners[2][1] + corners[3][1]) / 4;
        const bgB = (corners[0][2] + corners[1][2] + corners[2][2] + corners[3][2]) / 4;

        const total = w * h;
        const bg = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const trySeed = (x, y) => {
          const idx = y * w + x;
          if (bg[idx]) return;
          const p = idx * 4;
          if (Math.abs(d[p] - bgR) + Math.abs(d[p + 1] - bgG) + Math.abs(d[p + 2] - bgB) < 75) {
            bg[idx] = 1;
            queue[tail++] = idx;
          }
        };
        for (let x = 0; x < w; x++) {
          trySeed(x, 0);
          trySeed(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          trySeed(0, y);
          trySeed(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const x = idx % w;
          const y = (idx - x) / w;
          const p = idx * 4;
          const pr = d[p];
          const pg = d[p + 1];
          const pb = d[p + 2];

          const neighbors = [
            x + 1 < w ? idx + 1 : -1,
            x - 1 >= 0 ? idx - 1 : -1,
            y + 1 < h ? idx + w : -1,
            y - 1 >= 0 ? idx - w : -1
          ];
          for (let k = 0; k < 4; k++) {
            const nIdx = neighbors[k];
            if (nIdx < 0 || bg[nIdx]) continue;
            const np = nIdx * 4;
            const r = d[np];
            const g = d[np + 1];
            const b = d[np + 2];
            const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
            const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
            const sat = (mx - mn) / (mx + 0.001);
            const bgDiff = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
            const stepDiff = Math.abs(r - pr) + Math.abs(g - pg) + Math.abs(b - pb);
            if (bgDiff < 68 && sat < 0.14 && stepDiff < 22) {
              bg[nIdx] = 1;
              queue[tail++] = nIdx;
            }
          }
        }

        const mask = new Float32Array(total);
        const lums = [];
        for (let idx = 0; idx < total; idx++) {
          if (bg[idx]) continue;
          const p = idx * 4;
          const r = d[p];
          const g = d[p + 1];
          const b = d[p + 2];
          const mx = r > g ? (r > b ? r : b) : (g > b ? g : b);
          const mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          const sat = (mx - mn) / (mx + 0.001);
          let hue = 0;
          if (mx !== mn) {
            if (mx === r) hue = (60 * ((g - b) / (mx - mn)) + 360) % 360;
            else if (mx === g) hue = 60 * ((b - r) / (mx - mn)) + 120;
            else hue = 60 * ((r - g) / (mx - mn)) + 240;
          }

          let wPix = 0;
          if (baseType === "fluo") {
            if (hue >= 32 && hue <= 120 && sat > 0.18) {
              wPix = Math.min(1, (sat - 0.16) / 0.14);
            }
          } else {
            const isOrange = hue >= 5 && hue <= 52 && sat > 0.28 && r > b + 28;
            const isNeutralShadowOrSilver = (lum > 0.52 && sat < 0.11) || (lum > 0.66 && sat < 0.17);
            const isHalo = lum > 0.85 && sat < 0.12;
            if (!isOrange && !isNeutralShadowOrSilver && !isHalo) {
              wPix = 1;
              if (lum > 0.44 && sat < 0.12) {
                wPix = Math.max(0, (0.52 - lum) / 0.08);
              } else if (lum > 0.54 && sat < 0.18) {
                wPix = Math.max(0, (0.66 - lum) / 0.12);
              }
              if (hue >= 5 && hue <= 55 && sat > 0.18 && r > b + 12) {
                wPix *= Math.max(0, 1 - (sat - 0.18) / 0.12);
              }
            }
          }
          if (wPix > 0.01) {
            mask[idx] = wPix;
            if (wPix > 0.6) lums.push(lum);
          }
        }

        lums.sort((a, b) => a - b);
        const pLo = lums.length ? lums[Math.floor(lums.length * 0.04)] : 0.1;
        const pHi = lums.length ? lums[Math.floor(lums.length * 0.96)] : 0.5;
        const span = Math.max(0.08, pHi - pLo);

        entry.w = w;
        entry.h = h;
        entry.orig = new Uint8ClampedArray(d);
        entry.mask = mask;
        entry.pLo = pLo;
        entry.span = span;
        entry.ready = true;
      } catch (_) {
        entry.failed = true;
        entry.ready = true;
      }
      const ws = entry.waiters.slice();
      entry.waiters = [];
      ws.forEach((fn) => fn(entry));
    };
    img.onerror = () => {
      entry.failed = true;
      entry.ready = true;
      const ws = entry.waiters.slice();
      entry.waiters = [];
      ws.forEach((fn) => fn(entry));
    };
    img.src = imgUrl;
  }

  function recolorProductImage(product, colorLabel, onDone) {
    if (!product || !product.image) return;
    const baseInfo = getProductBaseInfo(product);
    const normColor = String(colorLabel || "").trim().toLowerCase();
    const normDef = baseInfo.defaultColor.toLowerCase();
    if (!normColor || normColor === normDef) {
      onDone(product.image);
      return;
    }
    const targetHex = getRecolorTargetHex(colorLabel);
    if (!targetHex) {
      onDone(product.image);
      return;
    }
    const targetRgb = parseHexRgb(targetHex);
    if (!targetRgb) {
      onDone(product.image);
      return;
    }
    const cacheKey = `${product.image}|${targetHex}`;
    if (recolorUrlCache[cacheKey]) {
      onDone(recolorUrlCache[cacheKey]);
      return;
    }

    analyzeGarmentImage(product.image, baseInfo.baseType, (base) => {
      if (!base || base.failed || !base.orig) {
        onDone(product.image);
        return;
      }
      try {
        const w = base.w;
        const h = base.h;
        const orig = base.orig;
        const mask = base.mask;
        const pLo = base.pLo;
        const span = base.span;

        const tr = targetRgb[0] / 255;
        const tg = targetRgb[1] / 255;
        const tb = targetRgb[2] / 255;
        const tLum = 0.299 * tr + 0.587 * tg + 0.114 * tb;
        const tMax = Math.max(tr, tg, tb);
        const tMin = Math.min(tr, tg, tb);
        const tSat = (tMax - tMin) / (tMax + 0.0001);

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        const outImg = ctx.createImageData(w, h);
        const out = outImg.data;
        out.set(orig);

        const total = w * h;
        const isWhiteTarget = tLum > 0.84 && tSat < 0.14;
        const isBlackTarget = tLum < 0.17 && tSat < 0.25;

        for (let idx = 0; idx < total; idx++) {
          const wPix = mask[idx];
          if (wPix <= 0) continue;
          const p = idx * 4;
          const r = orig[p];
          const g = orig[p + 1];
          const b = orig[p + 2];
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          let n = (lum - pLo) / span;
          if (n < 0) n = 0;
          else if (n > 1.15) n = 1.15;
          const nClamped = n > 1 ? 1 : n;

          let nr;
          let ng;
          let nb;
          if (isWhiteTarget) {
            const shade = 0.72 + 0.28 * nClamped;
            nr = tr * shade;
            ng = tg * shade;
            nb = tb * shade;
          } else if (isBlackTarget) {
            const shade = 0.36 + 1.42 * nClamped;
            nr = tr * shade;
            ng = tg * shade;
            nb = tb * shade;
          } else {
            const shade = 0.38 + 0.82 * nClamped;
            const spec = n > 0.82 ? (n - 0.82) * 0.35 : 0;
            nr = tr * shade + spec * (1 - tr);
            ng = tg * shade + spec * (1 - tg);
            nb = tb * shade + spec * (1 - tb);
          }

          const fr = Math.max(0, Math.min(255, Math.round(nr * 255)));
          const fg = Math.max(0, Math.min(255, Math.round(ng * 255)));
          const fb = Math.max(0, Math.min(255, Math.round(nb * 255)));
          const inv = 1 - wPix;
          out[p] = Math.round(r * inv + fr * wPix);
          out[p + 1] = Math.round(g * inv + fg * wPix);
          out[p + 2] = Math.round(b * inv + fb * wPix);
        }

        ctx.putImageData(outImg, 0, 0);
        const url = canvas.toDataURL("image/jpeg", 0.9);
        recolorUrlCache[cacheKey] = url;
        onDone(url);
      } catch (_) {
        onDone(product.image);
      }
    });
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

      const delInfo = S.getDeliveryEstimate(p, { complexity: st.priceMode, qty: 1 });
      const activeCol = cardSelectedColor[p.id] || p.colors[0];

      return `
        <article class="card product-card" data-product-id="${p.id}">
          <div class="product-media" data-open-modal="${p.id}">
            <img src="${esc(p.image)}" alt="${esc(p.name)}" data-card-img="${p.id}" />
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
            <div class="card-swatches-row" title="Cliquez une couleur pour voir la tenue changer">
              ${(p.colors || []).slice(0, 8).map((c) => `
                <button type="button" class="card-swatch-btn ${c === activeCol ? "active" : ""}" data-card-swatch-prod="${p.id}" data-card-swatch-col="${esc(c)}" style="background:${getSwatchHex(c)};" aria-label="Couleur ${esc(c)}" title="${esc(c)}"></button>
              `).join("")}
              ${(p.colors || []).length > 8 ? `<button type="button" style="background:none;border:none;padding:0 2px;font-size:0.72rem;font-weight:700;color:var(--orange-hover);cursor:pointer;" data-open-modal="${p.id}">+${p.colors.length - 8}</button>` : ""}
            </div>
            <div class="price-box">
              <div class="price-main">${S.formatFCFA(displayPrice)}</div>
              <span class="price-note">${priceNote}</span>
              <span class="delivery-tag" title="Délai indiqué pour 1 à 9 pièces — adapté automatiquement selon la quantité commandée">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
                Livraison (1–9 pcs) : ${esc(delInfo.label)}
              </span>
              <span style="display:block;font-size:0.69rem;color:var(--text-muted);margin-top:2px;">Délai ajusté automatiquement dès 10+ pièces</span>
            </div>
            <div class="product-actions">
              <button type="button" class="btn btn-navy btn-sm" data-open-modal="${p.id}">Choisir &amp; Commander</button>
              <button type="button" class="btn btn-outline btn-sm" data-quick-add="${p.id}">+ Panier</button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    // Restore any previously previewed card colors
    list.forEach((p) => {
      const activeCol = cardSelectedColor[p.id];
      if (activeCol && activeCol !== getProductBaseInfo(p).defaultColor) {
        const imgEl = grid.querySelector(`[data-card-img="${p.id}"]`);
        if (imgEl) {
          recolorProductImage(p, activeCol, (url) => {
            if (imgEl.isConnected) imgEl.src = url;
          });
        }
      }
    });

    grid.querySelectorAll("[data-card-swatch-prod]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const pid = btn.getAttribute("data-card-swatch-prod");
        const col = btn.getAttribute("data-card-swatch-col");
        const prod = S.getProductById(pid);
        if (!prod) return;
        cardSelectedColor[pid] = col;
        const card = btn.closest(".product-card");
        if (card) {
          card.querySelectorAll("[data-card-swatch-prod]").forEach((b) => {
            b.classList.toggle("active", b.getAttribute("data-card-swatch-col") === col);
          });
          const imgEl = card.querySelector(`[data-card-img="${pid}"]`);
          if (imgEl) {
            recolorProductImage(prod, col, (url) => {
              if (imgEl.isConnected && cardSelectedColor[pid] === col) {
                imgEl.src = url;
              }
            });
          }
        }
      });
    });

    grid.querySelectorAll("[data-open-modal]").forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.target.closest("[data-wish]") || e.target.closest("[data-card-swatch-prod]")) return;
        const pid = el.getAttribute("data-open-modal");
        openProductModal(pid, cardSelectedColor[pid]);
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
        const chosenColor = cardSelectedColor[p.id] || p.colors[0];
        S.addToCart({
          productId: p.id,
          name: p.name,
          image: p.image,
          size: p.sizes[Math.min(1, p.sizes.length - 1)],
          color: chosenColor,
          fabricId: fab.id,
          fabricName: fab.name,
          complexity,
          markingId: "standard",
          markingLabel: "Standard",
          unitPrice,
          qty: 1
        });
        S.showToast(`${p.name} (${chosenColor}) ajouté au panier`);
      });
    });
  }

  function openProductModal(productId, initialColor) {
    const p = S.getProductById(productId);
    const modal = document.getElementById("product-modal");
    const body = document.getElementById("product-modal-body");
    if (!p || !modal || !body) return;

    const st = S.getState();
    const sel = {
      complexity: st.priceMode,
      fabricId: p.fabrics[0],
      color: initialColor || p.colors[0],
      size: p.sizes.find((sz) => sz.startsWith("M ") || sz.startsWith("Adulte Standard")) || p.sizes.find((sz) => (p.stock[sz] || 0) > 0) || p.sizes[0],
      customSize: "",
      markingId: "standard",
      qty: 1
    };
    const lotItems = [];

    function getEffectiveSize() {
      return sel.customSize ? `Sur mesure (${sel.customSize})` : sel.size;
    }

    function applyModalPreviewColor() {
      const imgEl = document.getElementById("modal-product-img");
      const badgeEl = document.getElementById("modal-color-badge");
      const chosen = sel.color || p.colors[0];
      if (badgeEl) {
        badgeEl.innerHTML = `<span class="swatch-dot" style="background:${getSwatchHex(chosen)};"></span>Couleur : ${esc(chosen)}`;
      }
      if (!imgEl) return;
      recolorProductImage(p, chosen, (url) => {
        if (imgEl.isConnected && sel.color === chosen) {
          imgEl.src = url;
        }
      });
    }

    function addCurrentChoiceToLot() {
      const fab = S.getFabricById(sel.fabricId);
      const mark = S.getMarkingById(sel.markingId);
      const unitPrice = S.computeUnitPrice(p, sel);
      const effSize = getEffectiveSize();
      const key = `${sel.color}|${effSize}|${fab.id}|${sel.complexity}|${mark.id}`;
      const existing = lotItems.find((x) => x.key === key);
      if (existing) {
        existing.qty += sel.qty;
      } else {
        lotItems.push({
          key,
          color: sel.color,
          size: effSize,
          fabricId: fab.id,
          fabricName: fab.name,
          complexity: sel.complexity,
          markingId: mark.id,
          markingLabel: mark.label,
          unitPrice,
          qty: sel.qty
        });
      }
      S.showToast(`Ajouté au lot : ${sel.qty} × ${sel.color} (${effSize})`);
      sel.qty = 1;
      draw();
    }

    function draw() {
      const fab = S.getFabricById(sel.fabricId);
      const mark = S.getMarkingById(sel.markingId);
      const unitPrice = S.computeUnitPrice(p, sel);
      const currentTotal = unitPrice * sel.qty;
      const lotQty = lotItems.reduce((s, it) => s + it.qty, 0);
      const lotTotal = lotItems.reduce((s, it) => s + it.unitPrice * it.qty, 0);
      const displayQty = lotItems.length ? lotQty : sel.qty;
      const displayTotal = lotItems.length ? lotTotal : currentTotal;
      const sizeStock = p.stock ? (p.stock[sel.size] || 0) : 0;
      const hasMultiSizes = p.sizes.length > 1;
      const isHat = p.category === "chapeaux";
      const delEst = S.getDeliveryEstimate(p, { complexity: sel.complexity, markingId: sel.markingId, qty: displayQty });

      // Keep cached image immediately if already recolored to avoid flicker on redraw
      const targetHex = getRecolorTargetHex(sel.color);
      const cachedPreview = (sel.color && sel.color.toLowerCase() !== getProductBaseInfo(p).defaultColor.toLowerCase() && targetHex && recolorUrlCache[`${p.image}|${targetHex}`])
        ? recolorUrlCache[`${p.image}|${targetHex}`]
        : p.image;

      body.innerHTML = `
        <div class="modal-product-grid">
          <div class="modal-img-wrap">
            <img id="modal-product-img" src="${esc(cachedPreview)}" alt="${esc(p.name)}" />
            <span id="modal-color-badge" class="modal-color-badge">
              <span class="swatch-dot" style="background:${getSwatchHex(sel.color)};"></span>Couleur : ${esc(sel.color)}
            </span>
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
              <span class="option-label">3. ${isHat ? "Taille / Tour de tête (cm)" : "Taille"}</span>
              <div class="pill-choices">
                ${p.sizes.map((sz) => {
                  const q = (p.stock && p.stock[sz]) || 0;
                  return `<button type="button" class="choice-pill ${!sel.customSize && sz === sel.size ? "active" : ""} ${q === 0 ? "out" : ""}" data-m-size="${esc(sz)}">${esc(sz)} (${q})</button>`;
                }).join("")}
              </div>
              ${isHat ? `
                <div style="margin-top:8px;">
                  <input type="text" id="m-custom-size" value="${esc(sel.customSize)}" placeholder="Tour de tête sur mesure en cm (ex : 58,5 cm ou 63 cm)" style="width:100%;padding:7px 10px;border:1px solid var(--border);border-radius:8px;font-size:0.82rem;" />
                </div>
                <details class="size-guide-details">
                  <summary>Guide des tailles Chapeaux — Comment mesurer son tour de tête (cm)</summary>
                  <p style="font-size:0.76rem;color:var(--text-muted);margin:6px 0 8px;line-height:1.45;">
                    Passez un mètre ruban souple autour de la tête, à environ <strong>1 cm au-dessus des sourcils et des oreilles</strong>, sans trop serrer.
                  </p>
                  <table class="size-guide-table">
                    <thead><tr><th>Taille</th><th>Tour de tête (cm)</th><th>Profil conseillé</th></tr></thead>
                    <tbody>
                      <tr><td><strong>Enfant</strong></td><td>52 – 54 cm</td><td>Enfants &amp; juniors</td></tr>
                      <tr><td><strong>S</strong></td><td>55 – 56 cm</td><td>Petit tour de tête adulte</td></tr>
                      <tr><td><strong>M (Standard)</strong></td><td>57 – 58 cm</td><td>Taille adulte la plus courante</td></tr>
                      <tr><td><strong>L</strong></td><td>59 – 60 cm</td><td>Adulte moyen / grand</td></tr>
                      <tr><td><strong>XL</strong></td><td>61 – 62 cm</td><td>Grand tour de tête</td></tr>
                    </tbody>
                  </table>
                </details>
              ` : (hasMultiSizes ? `
                <details class="size-guide-details">
                  <summary>Guide des tailles (cm) — Cameroun / Standard</summary>
                  <table class="size-guide-table">
                    <thead><tr><th>Taille</th><th>Poitrine</th><th>Tour de taille</th><th>Stature</th></tr></thead>
                    <tbody>
                      <tr><td><strong>XS</strong></td><td>84 – 88</td><td>70 – 74</td><td>160 – 166</td></tr>
                      <tr><td><strong>S</strong></td><td>89 – 94</td><td>75 – 80</td><td>166 – 172</td></tr>
                      <tr><td><strong>M</strong></td><td>95 – 100</td><td>81 – 86</td><td>172 – 178</td></tr>
                      <tr><td><strong>L</strong></td><td>101 – 108</td><td>87 – 94</td><td>178 – 184</td></tr>
                      <tr><td><strong>XL</strong></td><td>109 – 116</td><td>95 – 104</td><td>184 – 190</td></tr>
                      <tr><td><strong>XXL</strong></td><td>117 – 126</td><td>105 – 114</td><td>188 – 196</td></tr>
                    </tbody>
                  </table>
                </details>
              ` : "")}
            </div>

            <div class="option-group">
              <span class="option-label">4. Couleur (${p.colors.length} choix — aperçu en direct)</span>
              <div class="pill-choices">
                ${p.colors.map((c) => `
                  <button type="button" class="choice-pill ${c === sel.color ? "active" : ""}" data-m-color="${esc(c)}"><span class="swatch-dot" style="background:${getSwatchHex(c)};border:1px solid rgba(7,18,38,0.22);"></span>${esc(c)}</button>
                `).join("")}
              </div>
              <div style="margin-top:8px;display:flex;align-items:center;gap:6px;">
                <input type="text" id="m-custom-color" value="${p.colors.includes(sel.color) ? "" : esc(sel.color)}" placeholder="Autre couleur sur mesure (ex : Turquoise, Corail, Olive...)" style="flex:1;padding:7px 10px;border:1px solid var(--border);border-radius:8px;font-size:0.82rem;" />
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

            <div class="delivery-info-box">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6b00" stroke-width="2.2" style="flex-shrink:0;margin-top:2px;"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
              <div style="flex:1;">
                <div>Délai estimé (${displayQty} pièce${displayQty > 1 ? "s" : ""}) : <strong>${esc(delEst.label)}</strong></div>
                <div style="font-size:0.74rem;color:var(--text-muted);margin-top:2px;">${esc(delEst.note)}</div>
                <details class="size-guide-details" style="margin-top:8px;">
                  <summary>Pourquoi le délai change selon la quantité ? (Barème atelier)</summary>
                  <p style="font-size:0.75rem;color:var(--text-muted);margin:6px 0 8px;line-height:1.45;">
                    Chaque pièce est cousue, marquée et contrôlée dans notre atelier à Douala. Plus la quantité est grande, plus le temps de confection est ajusté automatiquement :
                  </p>
                  <table class="size-guide-table">
                    <thead><tr><th>Quantité</th><th>Délai atelier &amp; livraison</th></tr></thead>
                    <tbody>
                      <tr style="${displayQty < 10 ? "background:#fff7ed;font-weight:700;" : ""}"><td><strong>1 à 9 pièces</strong></td><td>${esc(S.getDeliveryEstimate(p, { complexity: sel.complexity, markingId: sel.markingId, qty: 1 }).label)}</td></tr>
                      <tr style="${displayQty >= 10 && displayQty < 50 ? "background:#fff7ed;font-weight:700;" : ""}"><td><strong>10 à 49 pièces</strong></td><td>4 à 7 jours ouvrés (petite série / équipe)</td></tr>
                      <tr style="${displayQty >= 50 && displayQty < 100 ? "background:#fff7ed;font-weight:700;" : ""}"><td><strong>50 à 99 pièces</strong></td><td>7 à 10 jours ouvrés (série entreprise / club)</td></tr>
                      <tr style="${displayQty >= 100 && displayQty < 250 ? "background:#fff7ed;font-weight:700;" : ""}"><td><strong>100 à 249 pièces</strong></td><td>10 à 15 jours ouvrés (grande série)</td></tr>
                      <tr style="${displayQty >= 250 ? "background:#fff7ed;font-weight:700;" : ""}"><td><strong>250+ pièces</strong></td><td>15 à 21 jours ouvrés (3–4 sem. dès 1 000+ pcs)</td></tr>
                    </tbody>
                  </table>
                </details>
              </div>
            </div>

            <div style="margin-top:12px;padding:12px;border-radius:12px;background:#f8fafc;border:1px solid var(--border);">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                <div style="font-size:0.8rem;color:var(--navy);font-weight:700;">
                  Quantité pour <span style="color:var(--orange-hover);">${esc(sel.color)}</span> (${esc(getEffectiveSize())}) :
                </div>
                <div class="qty-stepper">
                  <button type="button" id="m-qty-minus">-</button>
                  <input type="number" id="m-qty-input" min="1" max="500" value="${sel.qty}" aria-label="Quantité" style="width:48px;text-align:center;border:none;background:transparent;font-weight:800;font-size:0.92rem;color:var(--navy);" />
                  <button type="button" id="m-qty-plus">+</button>
                </div>
              </div>
              <button type="button" id="m-add-to-lot" class="btn btn-outline btn-sm" style="width:100%;margin-top:10px;border-color:var(--orange);color:var(--orange-hover);font-weight:800;">
                + Ajouter ce choix à mon lot (plusieurs couleurs ou tailles)
              </button>
              <div style="font-size:0.72rem;color:var(--text-muted);margin-top:5px;text-align:center;">
                Exemple : choisissez 3 Noir → « + Ajouter au lot », puis 5 Bleu → « + Ajouter au lot », puis 8 Vert → Total calculé automatiquement !
              </div>
            </div>

            ${lotItems.length ? `
              <div style="margin-top:12px;padding:12px;border-radius:12px;background:#fff7ed;border:1.5px solid #fdba74;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                  <strong style="font-size:0.85rem;color:var(--navy);">Mon lot composé (${lotQty} pièce${lotQty > 1 ? "s" : ""})</strong>
                  <button type="button" id="m-clear-lot" style="background:none;border:none;color:#b91c1c;font-size:0.74rem;font-weight:700;cursor:pointer;text-decoration:underline;">Vider le lot</button>
                </div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  ${lotItems.map((it, idx) => `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:#ffffff;padding:7px 10px;border-radius:8px;border:1px solid #fed7aa;font-size:0.8rem;">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                        <span class="swatch-dot" style="background:${getSwatchHex(it.color)};margin-right:0;"></span>
                        <strong>${it.qty} × ${esc(it.color)}</strong>
                        <span style="color:var(--text-muted);">· ${esc(it.size)}</span>
                      </div>
                      <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                        <strong style="color:var(--navy);">${S.formatFCFA(it.unitPrice * it.qty)}</strong>
                        <button type="button" data-lot-remove="${idx}" aria-label="Retirer" style="background:#fee2e2;color:#b91c1c;border:none;width:22px;height:22px;border-radius:50%;font-weight:800;cursor:pointer;line-height:1;">&times;</button>
                      </div>
                    </div>
                  `).join("")}
                </div>
              </div>
            ` : ""}

            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 0;border-top:1px solid var(--border);margin-top:14px;">
              <div>
                <div style="font-size:0.78rem;color:var(--text-muted);">${lotItems.length ? `Total du lot (${lotQty} pièce${lotQty > 1 ? "s" : ""})` : `Total (${sel.qty} pièce${sel.qty > 1 ? "s" : ""})`}</div>
                <div style="font-family:var(--font-display);font-size:1.4rem;font-weight:800;color:var(--orange-hover);">${S.formatFCFA(displayTotal)}</div>
              </div>
              <div style="font-size:0.76rem;color:var(--text-muted);text-align:right;">
                ${lotItems.length ? `${lotItems.length} choix différents` : `${S.formatFCFA(unitPrice)} / pièce`}
              </div>
            </div>

            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-lg" id="m-add-cart" style="flex:1;">
                ${lotItems.length ? `Tout ajouter au panier (${lotQty} pcs)` : "Ajouter au panier"}
              </button>
              <button type="button" class="btn btn-whatsapp btn-lg" id="m-order-wa">WhatsApp</button>
            </div>
          </div>
        </div>
      `;

      applyModalPreviewColor();

      body.querySelectorAll("[data-m-complex]").forEach((b) => {
        b.addEventListener("click", () => { sel.complexity = b.getAttribute("data-m-complex"); draw(); });
      });
      body.querySelectorAll("[data-m-fabric]").forEach((b) => {
        b.addEventListener("click", () => { sel.fabricId = b.getAttribute("data-m-fabric"); draw(); });
      });
      body.querySelectorAll("[data-m-size]").forEach((b) => {
        b.addEventListener("click", () => { sel.size = b.getAttribute("data-m-size"); sel.customSize = ""; draw(); });
      });
      const customSizeInp = document.getElementById("m-custom-size");
      if (customSizeInp) {
        customSizeInp.addEventListener("input", () => {
          sel.customSize = customSizeInp.value.trim();
          body.querySelectorAll("[data-m-size]").forEach((b) => b.classList.toggle("active", !sel.customSize && b.getAttribute("data-m-size") === sel.size));
        });
      }
      body.querySelectorAll("[data-m-color]").forEach((b) => {
        b.addEventListener("click", () => {
          sel.color = b.getAttribute("data-m-color");
          cardSelectedColor[p.id] = sel.color;
          body.querySelectorAll("[data-m-color]").forEach((btn) => btn.classList.toggle("active", btn.getAttribute("data-m-color") === sel.color));
          const customEl = document.getElementById("m-custom-color");
          if (customEl) customEl.value = "";
          applyModalPreviewColor();
          const cardImg = document.querySelector(`[data-card-img="${p.id}"]`);
          if (cardImg) {
            recolorProductImage(p, sel.color, (url) => {
              if (cardImg.isConnected) cardImg.src = url;
            });
          }
          // Update the inline quantity label cleanly without full redraw
          const qtyLbl = body.querySelector("#m-qty-minus")?.closest("div")?.parentElement?.querySelector("span");
          if (qtyLbl) qtyLbl.textContent = sel.color;
        });
      });
      const customColInp = document.getElementById("m-custom-color");
      if (customColInp) {
        customColInp.addEventListener("input", () => {
          const val = customColInp.value.trim();
          sel.color = val || p.colors[0];
          body.querySelectorAll("[data-m-color]").forEach((b) => b.classList.toggle("active", b.getAttribute("data-m-color") === sel.color));
          applyModalPreviewColor();
        });
      }
      body.querySelectorAll("[data-m-mark]").forEach((b) => {
        b.addEventListener("click", () => { sel.markingId = b.getAttribute("data-m-mark"); draw(); });
      });
      const minus = document.getElementById("m-qty-minus");
      const plus = document.getElementById("m-qty-plus");
      const qtyInp = document.getElementById("m-qty-input");
      if (minus) minus.addEventListener("click", () => { sel.qty = Math.max(1, sel.qty - 1); draw(); });
      if (plus) plus.addEventListener("click", () => { sel.qty = Math.min(500, sel.qty + 1); draw(); });
      if (qtyInp) {
        qtyInp.addEventListener("change", () => {
          sel.qty = Math.max(1, Math.min(500, Math.round(Number(qtyInp.value) || 1)));
          draw();
        });
      }

      const addLotBtn = document.getElementById("m-add-to-lot");
      if (addLotBtn) addLotBtn.addEventListener("click", addCurrentChoiceToLot);

      const clearLotBtn = document.getElementById("m-clear-lot");
      if (clearLotBtn) clearLotBtn.addEventListener("click", () => { lotItems.length = 0; draw(); });

      body.querySelectorAll("[data-lot-remove]").forEach((b) => {
        b.addEventListener("click", () => {
          const idx = Number(b.getAttribute("data-lot-remove"));
          if (!Number.isNaN(idx)) lotItems.splice(idx, 1);
          draw();
        });
      });

      document.getElementById("m-add-cart").addEventListener("click", () => {
        if (lotItems.length) {
          lotItems.forEach((it) => {
            S.addToCart({
              productId: p.id,
              name: p.name,
              image: p.image,
              size: it.size,
              color: it.color,
              fabricId: it.fabricId,
              fabricName: it.fabricName,
              complexity: it.complexity,
              markingId: it.markingId,
              markingLabel: it.markingLabel,
              unitPrice: it.unitPrice,
              qty: it.qty
            });
          });
          modal.hidden = true;
          S.showToast(`${lotQty} × ${p.name} (${lotItems.length} choix) ajoutés au panier !`);
          return;
        }
        S.addToCart({
          productId: p.id,
          name: p.name,
          image: p.image,
          size: getEffectiveSize(),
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
        S.showToast(`${p.name} (${sel.color}) ajouté au panier`);
      });

      document.getElementById("m-order-wa").addEventListener("click", () => {
        if (lotItems.length) {
          const breakdown = lotItems.map((it) => `${it.qty}x ${it.color} (${it.size})`).join(" + ");
          const order = S.createOrder({
            customer: "Demande WhatsApp (Lot multi-choix)",
            phone: "Via WhatsApp Atelier",
            profile: "WhatsApp",
            productId: p.id,
            productName: p.name,
            complexity: sel.complexity,
            fabricId: fab.id,
            fabricName: fab.name,
            marking: mark.id,
            qty: lotQty,
            color: lotItems.map((it) => `${it.qty}x ${it.color}`).join(", "),
            sizeNotes: breakdown,
            deliveryLabel: delEst.label,
            paymentMethod: "MTN MoMo / Orange Money",
            total: lotTotal,
            notes: `Lot multi-couleurs / tailles : ${breakdown}`
          });
          S.sendFreeEmailReceipt(order);
          modal.hidden = true;
          openOfficialReceiptModal(order);
          const msg = `Bonjour Thom'Sport COLLECTION ! Je souhaite commander un lot de ${lotQty}x ${p.name} : ${breakdown} | Tissu : ${fab.name} | Marquage : ${mark.label} | Délai estimé : ${delEst.label} | Total : ${S.formatFCFA(lotTotal)} (Réf : ${order.id})`;
          window.open(`https://wa.me/${D.WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
          return;
        }
        const effSize = getEffectiveSize();
        const order = S.createOrder({
          customer: "Demande WhatsApp (Fiche produit)",
          phone: "Via WhatsApp Atelier",
          profile: "WhatsApp",
          productId: p.id,
          productName: p.name,
          complexity: sel.complexity,
          fabricId: fab.id,
          fabricName: fab.name,
          marking: mark.id,
          qty: sel.qty,
          color: sel.color,
          sizeNotes: `Taille ${effSize} (${sel.qty} pcs)`,
          deliveryLabel: delEst.label,
          paymentMethod: "MTN MoMo / Orange Money",
          total: currentTotal,
          notes: "Demande envoyée sur WhatsApp depuis la fiche produit."
        });
        S.sendFreeEmailReceipt(order);
        const msg = `Bonjour Thom'Sport COLLECTION ! Je souhaite commander : ${sel.qty}x ${p.name} | ${sel.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} | Tissu : ${fab.name} | Taille : ${effSize} | Couleur : ${sel.color} | Marquage : ${mark.label} | Total : ${S.formatFCFA(currentTotal)} (Réf : ${order.id})`;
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
      <div class="fabric-uses" style="margin-bottom:16px;">
        ${f.uses.map((u) => `<span class="use-chip">${esc(u)}</span>`).join("")}
      </div>
      <button type="button" class="btn btn-primary" id="zoom-use-fabric-btn">Utiliser ce tissu dans l'Atelier &rarr;</button>
    `;
    const btn = document.getElementById("zoom-use-fabric-btn");
    if (btn) {
      btn.addEventListener("click", () => {
        modal.hidden = true;
        selectFabricInAtelier(f.id);
      });
    }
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
            <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-navy btn-sm" data-use-fabric="${f.id}">Utiliser ce tissu dans l'Atelier &rarr;</button>
              <button type="button" class="btn btn-outline btn-sm" data-zoom-fabric="${f.id}">Zoom plein écran</button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll("[data-zoom-fabric]").forEach((el) => {
      el.addEventListener("click", () => openFabricZoom(el.getAttribute("data-zoom-fabric")));
    });
    grid.querySelectorAll("[data-use-fabric]").forEach((btn) => {
      btn.addEventListener("click", () => selectFabricInAtelier(btn.getAttribute("data-use-fabric")));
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
            <img src="${esc(item.image)}" alt="${esc(item.name)}" data-cart-img-prod="${esc(item.productId)}" data-cart-img-col="${esc(item.color)}" />
            <div>
              <strong style="font-size:0.9rem;color:var(--navy);">${esc(item.name)}</strong>
              <div style="font-size:0.76rem;color:var(--text-muted);">
                ${item.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} · ${esc(item.fabricName)} · Taille ${esc(item.size)}
              </div>
              <div style="font-size:0.76rem;color:var(--text-muted);"><span class="swatch-dot" style="background:${getSwatchHex(item.color)};width:10px;height:10px;margin-right:4px;"></span>${esc(item.color)} · ${esc(item.markingLabel)}</div>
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

        cartEl.querySelectorAll("[data-cart-img-prod]").forEach((imgEl) => {
          const prod = S.getProductById(imgEl.getAttribute("data-cart-img-prod"));
          const col = imgEl.getAttribute("data-cart-img-col");
          if (prod && col) {
            recolorProductImage(prod, col, (url) => {
              if (imgEl.isConnected) imgEl.src = url;
            });
          }
        });

        const subtotal = st.cart.reduce((s, i) => s + i.unitPrice * i.qty, 0);
        const promoRate = D.PROMO_CODES[st.promoCode] || 0;
        const promoAmount = Math.round(subtotal * promoRate);
        const finalTotal = subtotal - promoAmount;
        const cartDelivery = st.cart.reduce((worst, i) => {
          const prod = S.getProductById(i.productId);
          const est = S.getDeliveryEstimate(prod, { complexity: i.complexity, markingId: i.markingId, qty: totalQty });
          return est.max > worst.max ? est : worst;
        }, { min: 2, max: 3, label: "2 à 3 jours ouvrés" });

        footEl.innerHTML = `
          <div style="display:flex;gap:8px;margin-bottom:8px;">
            <input type="text" id="promo-input" value="${esc(st.promoCode)}" placeholder="Code promo (THOM15)" style="flex:1;padding:7px 10px;border:1px solid var(--border);border-radius:8px;font-size:0.84rem;" />
            <button type="button" class="btn btn-outline btn-sm" id="apply-promo-btn">Appliquer</button>
          </div>
          <div style="margin-bottom:8px;">
            <label class="btn btn-outline btn-sm" style="width:100%;justify-content:center;cursor:pointer;border-style:dashed;font-size:0.78rem;">
              <span id="cart-attach-label">+ Joindre une pièce jointe (logo, photo modèle, PDF)</span>
              <input type="file" id="cart-attach-file" accept="image/*,.pdf,.dst,.pes" hidden />
            </label>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">
            <input type="text" id="cart-client-name" placeholder="Votre nom / Entreprise *" style="padding:7px 9px;border:1px solid var(--border);border-radius:8px;font-size:0.82rem;" />
            <input type="tel" id="cart-client-phone" placeholder="Téléphone / WhatsApp *" style="padding:7px 9px;border:1px solid var(--border);border-radius:8px;font-size:0.82rem;" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;">
            <input type="email" id="cart-client-email" placeholder="E-mail (reçu gratuit, facultatif)" style="padding:7px 9px;border:1px solid var(--border);border-radius:8px;font-size:0.82rem;" />
            <select id="cart-pay-method" style="padding:7px 8px;border:1px solid var(--border);border-radius:8px;font-size:0.82rem;background:#fff;">
              <option value="MTN Mobile Money">MTN MoMo</option>
              <option value="Orange Money">Orange Money</option>
            </select>
          </div>
          <div class="summary-row" style="font-size:0.82rem;color:var(--orange-hover);margin-bottom:3px;"><dt>Délai estimé</dt><dd><strong>${esc(cartDelivery.label)}</strong></dd></div>
          <div class="summary-row" style="font-size:0.86rem;margin-bottom:3px;"><dt>Sous-total</dt><dd>${S.formatFCFA(subtotal)}</dd></div>
          ${promoRate > 0 ? `<div class="summary-row" style="font-size:0.86rem;color:var(--green);margin-bottom:3px;"><dt>Promo ${esc(st.promoCode)} (-15%)</dt><dd>-${S.formatFCFA(promoAmount)}</dd></div>` : ""}
          <div class="summary-row summary-total" style="margin-bottom:8px;"><dt>Total à payer</dt><dd>${S.formatFCFA(finalTotal)}</dd></div>
          <div style="background:#fff7ed;border:1px solid rgba(255,107,0,0.3);border-radius:8px;padding:7px 9px;font-size:0.74rem;color:var(--navy);margin-bottom:8px;line-height:1.35;">
            <strong>Paiement simple :</strong> validez pour obtenir votre Reçu Officiel, puis faites le dépôt <strong>MTN MoMo (*126#)</strong> ou <strong>Orange Money (#150#)</strong> au <strong>+237 698 100 782</strong> et envoyez la preuve sur WhatsApp.
          </div>
          <div style="display:flex;flex-direction:column;gap:7px;">
            <button type="button" class="btn btn-primary" id="checkout-order-btn">Valider &amp; Afficher mon Reçu Officiel</button>
            <button type="button" class="btn btn-whatsapp btn-sm" id="checkout-wa-btn">Envoyer directement par WhatsApp</button>
          </div>
        `;

        let cartAttachmentName = "";
        const cartAttachInp = document.getElementById("cart-attach-file");
        const cartAttachLbl = document.getElementById("cart-attach-label");
        if (cartAttachInp && cartAttachLbl) {
          cartAttachInp.addEventListener("change", () => {
            const f = cartAttachInp.files && cartAttachInp.files[0];
            if (!f) return;
            cartAttachmentName = f.name;
            cartAttachLbl.textContent = `Pièce jointe prête : ${f.name}`;
            S.showToast(`Pièce jointe ajoutée au panier : ${f.name}`);
          });
        }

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

        function buildCartOrder() {
          const cName = (document.getElementById("cart-client-name").value || "").trim() || "Client Boutique Thom'Sport";
          const cPhone = (document.getElementById("cart-client-phone").value || "").trim() || "À confirmer WhatsApp / MoMo";
          const cEmail = (document.getElementById("cart-client-email").value || "").trim();
          const cPay = document.getElementById("cart-pay-method").value || "MTN Mobile Money";
          const summaryTxt = st.cart.map((i) => `${i.qty}x ${i.name} (${i.size}, ${i.complexity === "complex" ? "compliqué" : "simple"})`).join(" ; ");
          const first = st.cart[0];
          return S.createOrder({
            customer: cName,
            phone: cPhone,
            email: cEmail,
            paymentMethod: cPay,
            deliveryLabel: cartDelivery.label,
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
            notes: cartAttachmentName
              ? `Commande boutique · Pièce jointe : ${cartAttachmentName}`
              : "Commande passée depuis la boutique Thom'Sport."
          });
        }

        document.getElementById("checkout-order-btn").addEventListener("click", () => {
          const nameInp = document.getElementById("cart-client-name");
          const phoneInp = document.getElementById("cart-client-phone");
          if (!nameInp.value.trim() || !phoneInp.value.trim()) {
            S.showToast("Indiquez votre nom et votre numéro pour éditer votre Reçu Officiel.");
            if (!nameInp.value.trim()) nameInp.focus(); else phoneInp.focus();
            return;
          }
          const order = buildCartOrder();
          S.sendFreeEmailReceipt(order);
          S.clearCart();
          document.getElementById("cart-drawer").hidden = true;
          openOfficialReceiptModal(order);
          S.showToast(`Reçu Officiel ${order.id} prêt !`);
        });

        document.getElementById("checkout-wa-btn").addEventListener("click", () => {
          const lines = st.cart.map((i) =>
            `- ${i.qty}x ${i.name} | ${i.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} | ${i.fabricName} | Taille ${i.size} = ${S.formatFCFA(i.unitPrice * i.qty)}`
          ).join("\n");
          const order = buildCartOrder();
          const urls = S.buildReceiptShareUrls(order);
          const attLine = cartAttachmentName ? `\nPièce jointe : ${cartAttachmentName}` : "";
          const msg = `Bonjour Thom'Sport COLLECTION !\nReçu Officiel : ${order.id}\nClient : ${order.customer} (${order.phone})\nPaiement : ${order.paymentMethod}\n${lines}${attLine}\nTotal : ${S.formatFCFA(finalTotal)}\nDélai estimé : ${cartDelivery.label}\n\nLien Atelier Tom (1 clic) : ${urls.tomSyncUrl}`;
          S.sendFreeEmailReceipt(order);
          S.clearCart();
          document.getElementById("cart-drawer").hidden = true;
          openOfficialReceiptModal(order);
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
              <input type="text" id="${prefix}-q-client" placeholder="Ex : Client Entreprise Douala" required />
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

  let atelierBridge = null;

  function selectFabricInAtelier(fabricId) {
    if (atelierBridge && typeof atelierBridge.setFabric === "function") {
      atelierBridge.setFabric(fabricId);
    }
    window.location.hash = "#atelier";
    const f = S.getFabricById(fabricId);
    if (f) S.showToast(`Tissu ${f.name} sélectionné dans l'Atelier !`);
  }

  function initAtelierStudio() {
    const root = document.getElementById("atelier-studio");
    if (!root) return;
    const st0 = S.getState();
    const cur = {
      productId: st0.products[0].id,
      complexity: "simple",
      fabricId: st0.products[0].fabrics[0],
      markingId: "broderie",
      text: "THOM'SPORT",
      number: "10",
      threadColor: MARKING_COLORS[0],
      attachmentName: "",
      attachmentThumb: ""
    };

    function draw() {
      const st = S.getState();
      const p = S.getProductById(cur.productId) || st.products[0];
      const fab = S.getFabricById(cur.fabricId);
      const mark = S.getMarkingById(cur.markingId);
      const unit = S.computeUnitPrice(p, { complexity: cur.complexity, fabricId: fab.id, markingId: mark.id });
      const techLabel = mark.id === "flocage"
        ? "FLOCAGE THERMOCOLLÉ 160°C"
        : mark.id === "broderie"
          ? "BRODERIE HAUTE DENSITÉ"
          : mark.id === "both"
            ? "BRODERIE + FLOCAGE PRO"
            : "STANDARD SANS MARQUAGE";

      root.innerHTML = `
        <div class="card atelier-preview">
          <div class="atelier-stage">
            <img src="${esc(p.image)}" alt="${esc(p.name)}" />
            <span class="atelier-tech-pill">${esc(techLabel)}</span>
            ${mark.id !== "standard" ? `
              <div class="atelier-live-stamp" style="color:${esc(cur.threadColor.hex)};">
                <span class="stamp-name">${esc(cur.text || "THOM'SPORT")}</span>
                ${cur.number ? `<span class="stamp-num">${esc(cur.number)}</span>` : ""}
              </div>
            ` : ""}
            <div class="atelier-overlay-badge">
              <div>
                <div style="font-size:0.72rem;color:#94a3b8;text-transform:uppercase;">${esc(p.name)}</div>
                <strong style="font-size:0.95rem;color:#ffffff;letter-spacing:0.03em;">${esc(fab.name)} · Fil ${esc(cur.threadColor.name)}</strong>
              </div>
              <div style="text-align:right;">
                <div style="font-size:0.72rem;color:#94a3b8;">${cur.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"}</div>
                <strong style="color:#fdba74;">${S.formatFCFA(unit)}</strong>
              </div>
            </div>
          </div>
        </div>

        <div class="card quote-form">
          <h3 style="margin:0;font-family:var(--font-display);color:var(--navy);">Configurer votre pièce en direct</h3>
          <div class="form-row-2">
            <div class="field">
              <label for="at-prod">Article (${st.products.length} collections)</label>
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
          <div class="field">
            <label>Pièce jointe (Logo, Photo modèle, Motif broderie / PDF)</label>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <label class="btn btn-outline btn-sm" style="cursor:pointer;border-style:dashed;">
                + Joindre un fichier (PNG, JPG, PDF, DST)
                <input type="file" id="at-attach-file" accept="image/*,.pdf,.svg,.dst,.pes" hidden />
              </label>
              ${cur.attachmentName ? `
                <span class="upload-thumb-chip">
                  ${cur.attachmentThumb ? `<img src="${cur.attachmentThumb}" alt="${esc(cur.attachmentName)}" />` : `<span>&#128206;</span>`}
                  <span>${esc(cur.attachmentName)}</span>
                </span>
              ` : `<span style="font-size:0.78rem;color:var(--text-muted);">Optionnel</span>`}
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
        const stampName = root.querySelector(".stamp-name");
        if (stampName) stampName.textContent = cur.text || "THOM'SPORT";
      });
      document.getElementById("at-num").addEventListener("input", (e) => {
        cur.number = e.target.value;
        let stampNum = root.querySelector(".stamp-num");
        const stamp = root.querySelector(".atelier-live-stamp");
        if (stamp) {
          if (cur.number) {
            if (!stampNum) {
              stampNum = document.createElement("span");
              stampNum.className = "stamp-num";
              stamp.appendChild(stampNum);
            }
            stampNum.textContent = cur.number;
          } else if (stampNum) {
            stampNum.remove();
          }
        }
      });
      const atAttach = document.getElementById("at-attach-file");
      if (atAttach) {
        atAttach.addEventListener("change", () => {
          const f = atAttach.files && atAttach.files[0];
          if (!f) return;
          cur.attachmentName = f.name;
          cur.attachmentThumb = (f.type && f.type.startsWith("image/")) ? URL.createObjectURL(f) : "";
          draw();
          S.showToast(`Pièce jointe ajoutée : ${f.name}`);
        });
      }
      root.querySelectorAll("[data-at-color]").forEach((btn) => {
        btn.addEventListener("click", () => {
          cur.threadColor = MARKING_COLORS[Number(btn.getAttribute("data-at-color"))] || MARKING_COLORS[0];
          draw();
        });
      });
      document.getElementById("at-add-cart").addEventListener("click", () => {
        S.addToCart({
          productId: p.id,
          name: `${p.name} [${cur.text || "Perso"}${cur.number ? " #" + cur.number : ""}]${cur.attachmentName ? " · PJ: " + cur.attachmentName : ""}`,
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
        const pj = cur.attachmentName ? ` | Pièce jointe : ${cur.attachmentName}` : "";
        const msg = `Bonjour Thom'Sport COLLECTION ! Personnalisation Atelier : ${p.name} | ${cur.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} | Tissu : ${fab.name} | Marquage : ${mark.label} (${cur.threadColor.name}) | Texte : ${cur.text} ${cur.number ? "#" + cur.number : ""}${pj} | Prix : ${S.formatFCFA(unit)}`;
        window.open(`https://wa.me/${D.WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      });
    }

    atelierBridge = {
      setFabric(fid) {
        cur.fabricId = fid;
        const matchProd = S.getState().products.find((pr) => pr.fabrics.includes(fid));
        if (matchProd) cur.productId = matchProd.id;
        draw();
      }
    };

    draw();
  }

  // CINEMA MACHINES SPLIT PLAYER (4 Real Live-Action MP4 Videos — Black Athletes & Real Machines)
  function initCinemaMachines() {
    const root = document.getElementById("cinema-machines-root");
    const uploadInp = document.getElementById("machine-video-upload");
    if (!root) return;

    const playlist = [
      {
        id: "vid-01",
        tag: "VIDÉO 01 · FILM OFFICIEL",
        title: "ATELIER BRODERIE & FLOCAGE SUR MESURE",
        subtitle: "BRODEUSE MULTI-TÊTES · FIL HAUTE DENSITÉ · THOM'SPORT CAMEROUN",
        badge: "MP4",
        image: "assets/images/machine-brodeuse.jpg",
        videoUrl: "assets/videos/film-atelier-thomsport.mp4"
      },
      {
        id: "vid-02",
        tag: "VIDÉO 02 · MACHINE À COUDRE",
        title: "MACHINE À COUDRE & PIQUEUSE INDUSTRIELLE",
        subtitle: "PIQÛRE INDUSTRIELLE TISSU GRIM · SALOPETTES & TENUES DE TRAVAIL",
        badge: "MP4",
        image: "assets/images/machine-couture.jpg",
        videoUrl: "assets/videos/machine-couture.mp4"
      },
      {
        id: "vid-03",
        tag: "VIDÉO 03 · LA SALLE (BASKET & SPORT)",
        title: "LA SALLE · TENUES DE BASKET & SPORT EN ACTION",
        subtitle: "MAILLOTS BASKET, HANDBALL & ENSEMBLES CLUB THOM'SPORT",
        badge: "MP4",
        image: "assets/images/la-salle-sport.jpg",
        videoUrl: "assets/videos/sport-basket.mp4"
      },
      {
        id: "vid-04",
        tag: "VIDÉO 04 · TRAINING & ENDURANCE",
        title: "ENTRAÎNEMENT INTENSIF & PERFORMANCE",
        subtitle: "TEXTILES RESPIRANTS & SURVÊTEMENTS COTON JOGGING THOM'SPORT",
        badge: "MP4",
        image: "assets/images/campaign-runner.jpg",
        videoUrl: "assets/videos/training-endurance.mp4"
      }
    ];

    let activeIdx = 0;
    let isPlaying = true;
    let autoChain = true;
    let isMuted = true;

    function draw() {
      const cur = playlist[activeIdx] || playlist[0];
      root.innerHTML = `
        <div class="cinema-shell" id="cinema-shell-box">
          <div class="cinema-stage">
            <span class="cinema-top-pill">&#9679; THOM'SPORT COLLECTION &middot; CAMEROUN</span>
            <video id="cinema-video-el" src="${esc(cur.videoUrl)}" poster="${esc(cur.image)}" controls playsinline ${isMuted ? "muted" : ""} ${isPlaying ? "autoplay" : ""}></video>
            <div class="cinema-brand-card">
              <span class="cinema-ts-badge">TS</span>
              <div>
                <strong>${esc(cur.title)}</strong>
                <span>${esc(cur.subtitle)}</span>
              </div>
            </div>
          </div>
          <div class="cinema-controls">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-outline btn-sm" id="cin-prev" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.2);">&#9664; Précédent</button>
              <button type="button" class="btn btn-primary btn-sm" id="cin-play">${isPlaying ? "&#10074;&#10074; Pause" : "&#9654; Lecture"}</button>
              <button type="button" class="btn btn-outline btn-sm" id="cin-next" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.2);">Suivant &#9654;</button>
              <button type="button" class="btn btn-outline btn-sm" id="cin-mute" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.2);">${isMuted ? "&#128263; Son coupé" : "&#128266; Son actif"}</button>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-family:var(--font-mono);font-size:0.74rem;color:#94a3b8;">${activeIdx + 1} / ${playlist.length}</span>
              <button type="button" class="btn btn-outline btn-sm" id="cin-chain" style="background:${autoChain ? "rgba(255,107,0,0.2)" : "rgba(255,255,255,0.06)"};color:${autoChain ? "#ff9c54" : "#cbd5e1"};border-color:${autoChain ? "rgba(255,107,0,0.5)" : "rgba(255,255,255,0.18)"};">Enchaînement ${autoChain ? "ON" : "OFF"}</button>
              <button type="button" class="btn btn-outline btn-sm" id="cin-fs" style="background:rgba(255,255,255,0.08);color:#fff;border-color:rgba(255,255,255,0.2);">&#9974; Plein écran</button>
            </div>
          </div>
        </div>

        <div class="cinema-playlist">
          <div style="display:flex;align-items:center;justify-content:space-between;padding:2px 4px;">
            <strong style="font-family:var(--font-display);font-size:0.9rem;color:var(--navy);">PROGRAMME ATELIER (${playlist.length} VIDÉOS)</strong>
            <span style="font-family:var(--font-mono);font-size:0.7rem;color:var(--orange-hover);font-weight:700;">100 % INTÉGRÉ</span>
          </div>
          ${playlist.map((item, idx) => `
            <button type="button" class="playlist-item ${idx === activeIdx ? "active" : ""}" data-cin-idx="${idx}">
              <div class="playlist-thumb">
                <img src="${esc(item.image)}" alt="${esc(item.title)}" />
                <span class="playlist-play-dot">${idx === activeIdx && isPlaying ? "&#10074;&#10074;" : "&#9654;"}</span>
                <span class="playlist-badge">${esc(item.badge)}</span>
              </div>
              <div class="playlist-meta">
                <span>${esc(item.tag)}</span>
                <strong>${esc(item.title)}</strong>
              </div>
            </button>
          `).join("")}
        </div>
      `;

      const vid = document.getElementById("cinema-video-el");
      const playBtn = document.getElementById("cin-play");
      if (vid) {
        vid.muted = isMuted;
        if (isPlaying) vid.play().catch(() => {});
        vid.addEventListener("ended", () => {
          if (autoChain) {
            activeIdx = (activeIdx + 1) % playlist.length;
            isPlaying = true;
            draw();
          } else {
            isPlaying = false;
            if (playBtn) playBtn.innerHTML = "&#9654; Lecture";
          }
        });
        vid.addEventListener("play", () => {
          isPlaying = true;
          if (playBtn) playBtn.innerHTML = "&#10074;&#10074; Pause";
        });
        vid.addEventListener("pause", () => {
          isPlaying = false;
          if (playBtn) playBtn.innerHTML = "&#9654; Lecture";
        });
      }

      document.getElementById("cin-prev").addEventListener("click", () => {
        activeIdx = (activeIdx - 1 + playlist.length) % playlist.length;
        isPlaying = true;
        draw();
      });
      document.getElementById("cin-next").addEventListener("click", () => {
        activeIdx = (activeIdx + 1) % playlist.length;
        isPlaying = true;
        draw();
      });
      if (playBtn) {
        playBtn.addEventListener("click", () => {
          if (!vid) return;
          if (vid.paused) {
            isPlaying = true;
            vid.play().catch(() => {});
          } else {
            isPlaying = false;
            vid.pause();
          }
        });
      }
      document.getElementById("cin-mute").addEventListener("click", () => {
        isMuted = !isMuted;
        if (vid) vid.muted = isMuted;
        const muteBtn = document.getElementById("cin-mute");
        if (muteBtn) muteBtn.innerHTML = isMuted ? "&#128263; Son coupé" : "&#128266; Son actif";
      });
      document.getElementById("cin-chain").addEventListener("click", () => {
        autoChain = !autoChain;
        const chainBtn = document.getElementById("cin-chain");
        if (chainBtn) {
          chainBtn.textContent = `Enchaînement ${autoChain ? "ON" : "OFF"}`;
          chainBtn.style.background = autoChain ? "rgba(255,107,0,0.2)" : "rgba(255,255,255,0.06)";
          chainBtn.style.color = autoChain ? "#ff9c54" : "#cbd5e1";
        }
      });
      document.getElementById("cin-fs").addEventListener("click", () => {
        const shell = document.getElementById("cinema-shell-box");
        if (shell && shell.requestFullscreen) shell.requestFullscreen().catch(() => {});
      });
      root.querySelectorAll("[data-cin-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeIdx = Number(btn.getAttribute("data-cin-idx")) || 0;
          isPlaying = true;
          draw();
        });
      });
    }

    if (uploadInp) {
      uploadInp.addEventListener("change", () => {
        const f = uploadInp.files && uploadInp.files[0];
        if (!f) return;
        const url = URL.createObjectURL(f);
        playlist.unshift({
          id: "vid-custom-" + Date.now(),
          tag: "MA VIDÉO ATELIER (MP4)",
          title: f.name.replace(/\.[^.]+$/, "").toUpperCase(),
          subtitle: "VIDÉO LOCALE CHARGÉE EN DIRECT DANS LE LECTEUR THOM'SPORT",
          badge: "MP4",
          image: "assets/images/machine-brodeuse.jpg",
          videoUrl: url
        });
        activeIdx = 0;
        isPlaying = true;
        draw();
        S.showToast("Votre vidéo MP4 a été chargée dans le lecteur !");
      });
    }

    window.addEventListener("hashchange", () => {
      const vid = document.getElementById("cinema-video-el");
      if (!vid) return;
      if (window.location.hash === "#videos") {
        vid.muted = isMuted;
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });

    draw();
  }

  // 3-STEP INTERACTIVE PACK BUILDER (-15%)
  function initKitBuilder() {
    const root = document.getElementById("kit-builder-root");
    if (!root) return;

    const allProds = S.getState().products;
    const step1List = allProds.filter((p) => ["TS-TR-010", "TS-TR-013", "TS-TR-015", "TS-HT-001", "TS-HT-002", "TS-HT-009", "TS-HT-003"].includes(p.id));
    const step2List = allProds.filter((p) => ["TS-TR-011", "TS-BK-020", "TS-HB-021", "TS-BS-004", "TS-BS-005", "TS-EN-007", "TS-EN-008"].includes(p.id));
    const step3List = allProds.filter((p) => ["TS-TR-012", "TS-TR-014", "TS-CH-016", "TS-CH-017", "TS-CH-018", "TS-CH-019", "TS-SC-006"].includes(p.id));

    const chosen = {
      s1: (step1List[0] || allProds[0]).id,
      s2: (step2List[0] || allProds[1]).id,
      s3: (step3List[0] || allProds[2]).id
    };

    function draw() {
      const p1 = S.getProductById(chosen.s1) || step1List[0];
      const p2 = S.getProductById(chosen.s2) || step2List[0];
      const p3 = S.getProductById(chosen.s3) || step3List[0];
      const raw = p1.simplePrice + p2.simplePrice + p3.simplePrice;
      const discount = Math.round(raw * 0.15);
      const total = raw - discount;

      root.innerHTML = `
        <div class="kit-grid">
          <div class="kit-step-card">
            <span class="kit-step-label">ÉTAPE 01 · TENUE / HAUT / CHEMISE</span>
            <img src="${esc(p1.image)}" alt="${esc(p1.name)}" />
            <select id="kit-s1">
              ${step1List.map((p) => `<option value="${p.id}" ${p.id === p1.id ? "selected" : ""}>${esc(p.name)} (${S.formatFCFA(p.simplePrice)})</option>`).join("")}
            </select>
          </div>
          <div class="kit-step-card">
            <span class="kit-step-label">ÉTAPE 02 · BAS / SALOPETTE / ENSEMBLE</span>
            <img src="${esc(p2.image)}" alt="${esc(p2.name)}" />
            <select id="kit-s2">
              ${step2List.map((p) => `<option value="${p.id}" ${p.id === p2.id ? "selected" : ""}>${esc(p.name)} (${S.formatFCFA(p.simplePrice)})</option>`).join("")}
            </select>
          </div>
          <div class="kit-step-card">
            <span class="kit-step-label">ÉTAPE 03 · CHAPEAU / CHASUBLE / SAC</span>
            <img src="${esc(p3.image)}" alt="${esc(p3.name)}" />
            <select id="kit-s3">
              ${step3List.map((p) => `<option value="${p.id}" ${p.id === p3.id ? "selected" : ""}>${esc(p.name)} (${S.formatFCFA(p.simplePrice)})</option>`).join("")}
            </select>
          </div>
          <aside class="kit-summary">
            <span class="space-tag">REMISE PACK AUTOMATIQUE</span>
            <h3>Votre Pack 3 Pièces</h3>
            <div class="kit-row"><span>1. ${esc(p1.name)}</span><strong>${S.formatFCFA(p1.simplePrice)}</strong></div>
            <div class="kit-row"><span>2. ${esc(p2.name)}</span><strong>${S.formatFCFA(p2.simplePrice)}</strong></div>
            <div class="kit-row"><span>3. ${esc(p3.name)}</span><strong>${S.formatFCFA(p3.simplePrice)}</strong></div>
            <div class="kit-row" style="margin-top:6px;"><span>Total séparé</span><span>${S.formatFCFA(raw)}</span></div>
            <div class="kit-row discount"><span>Remise Pack (-15 %)</span><span>-${S.formatFCFA(discount)}</span></div>
            <div class="kit-row total"><span>Total Pack</span><span>${S.formatFCFA(total)}</span></div>
            <button type="button" class="btn btn-primary" id="kit-add-btn" style="margin-top:auto;">AJOUTER LE PACK AU PANIER</button>
          </aside>
        </div>
      `;

      document.getElementById("kit-s1").addEventListener("change", (e) => { chosen.s1 = e.target.value; draw(); });
      document.getElementById("kit-s2").addEventListener("change", (e) => { chosen.s2 = e.target.value; draw(); });
      document.getElementById("kit-s3").addEventListener("change", (e) => { chosen.s3 = e.target.value; draw(); });
      document.getElementById("kit-add-btn").addEventListener("click", () => {
        [p1, p2, p3].forEach((p) => {
          const fab = S.getFabricById(p.fabrics[0]);
          S.addToCart({
            productId: p.id,
            name: `${p.name} (Mon Pack -15%)`,
            image: p.image,
            size: p.sizes[Math.min(1, p.sizes.length - 1)],
            color: p.colors[0],
            fabricId: fab.id,
            fabricName: fab.name,
            complexity: "simple",
            markingId: "standard",
            markingLabel: "Standard",
            unitPrice: Math.round(p.simplePrice * 0.85),
            qty: 1
          });
        });
        S.showToast(`Pack personnalisé 3 pièces ajouté (${S.formatFCFA(total)}) !`);
      });
    }

    draw();
  }

  // COMPLETE STUDY & QUOTE FORM + 3-SLOT FILE UPLOADS (#votre-modele — synced live to Admin & Atelier de Tom)
  function initModelUploads() {
    const root = document.getElementById("client-model-quote-root");
    if (!root) return;

    const PROFILES = ["Entreprise", "Club Sportif", "Association / École", "Événement", "Particulier"];
    const st = S.getState();
    let activeProfile = "Entreprise";
    const chosenFiles = {};
    let lastCreatedOrder = null;

    root.innerHTML = `
      <div class="quote-layout">
        <form class="quote-form card" id="client-study-quote-form">
          <div>
            <span class="space-tag">DÉPOSER VOS FICHIERS POUR ÉTUDE &amp; DEVIS</span>
            <h2 style="margin:4px 0 0;font-family:var(--font-display);color:var(--navy);">Demande d'étude &amp; devis sur mesure</h2>
          </div>

          <div class="field">
            <label>Vous commandez pour :</label>
            <div class="profile-pills" id="cq-profiles">
              ${PROFILES.map((pr) => `<button type="button" class="profile-pill ${pr === activeProfile ? "active" : ""}" data-cq-prof="${esc(pr)}">${esc(pr)}</button>`).join("")}
            </div>
          </div>

          <div class="volume-tiers-grid" id="cq-tiers">
            <div class="tier-card active" data-tier="50"><strong>-10 %</strong><span>Dès 50 articles</span></div>
            <div class="tier-card" data-tier="100"><strong>-20 %</strong><span>Dès 100 articles</span></div>
            <div class="tier-card" data-tier="1000"><strong>-25 %</strong><span>Dès 1 000 articles</span></div>
          </div>

          <div class="field">
            <label>Téléchargez vos fichiers (Modèle, Logo ou Motif de Broderie) :</label>
            <div class="upload-slots-grid">
              <label class="upload-slot">
                <span class="upload-slot-title">+ Photo du Modèle</span>
                <span class="upload-slot-sub">Tenue / Croquis</span>
                <span class="upload-slot-file" id="up-name-model">Aucun fichier choisi</span>
                <input type="file" id="up-file-model" accept="image/*,.pdf" hidden />
              </label>
              <label class="upload-slot">
                <span class="upload-slot-title">+ Votre Logo</span>
                <span class="upload-slot-sub">Pour flocage / cœur</span>
                <span class="upload-slot-file" id="up-name-logo">Aucun fichier choisi</span>
                <input type="file" id="up-file-logo" accept="image/*,.pdf,.svg" hidden />
              </label>
              <label class="upload-slot">
                <span class="upload-slot-title">+ Motif Broderie</span>
                <span class="upload-slot-sub">Blason / Image / DST</span>
                <span class="upload-slot-file" id="up-name-emb">Aucun fichier choisi</span>
                <input type="file" id="up-file-emb" accept="image/*,.pdf,.dst,.pes" hidden />
              </label>
            </div>
            <div id="upload-previews-row" class="upload-previews-row"></div>
          </div>

          <div class="form-row-2">
            <div class="field">
              <label for="cq-name">Votre nom / Entreprise / Club</label>
              <input type="text" id="cq-name" placeholder="Ex : Votre Nom / Entreprise / Club" required />
            </div>
            <div class="field">
              <label for="cq-phone">Téléphone / WhatsApp (Cameroun)</label>
              <input type="tel" id="cq-phone" placeholder="+237 6XX XX XX XX" required />
            </div>
          </div>

          <div class="form-row-2">
            <div class="field">
              <label for="cq-product">Article souhaité</label>
              <select id="cq-product">
                ${st.products.map((p) => `<option value="${p.id}">${esc(p.name)} (${S.formatFCFA(p.simplePrice)}/u)</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="cq-complexity">Type de modèle</label>
              <select id="cq-complexity">
                <option value="simple">Modèle simple (prix de base)</option>
                <option value="complex">Modèle compliqué (finition technique)</option>
              </select>
            </div>
          </div>

          <div class="form-row-2">
            <div class="field">
              <label for="cq-marking">Marquage souhaité</label>
              <select id="cq-marking">
                ${D.MARKING_OPTIONS.map((m) => `<option value="${m.id}" ${m.id === "flocage" ? "selected" : ""}>${esc(m.label)}${m.extra ? ` (+${S.formatFCFA(m.extra)}/u)` : ""}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label for="cq-fabric">Tissu souhaité</label>
              <select id="cq-fabric">
                ${st.fabrics.map((f) => `<option value="${f.id}">${esc(f.name)} · ${esc(f.alias)}${f.extra ? ` (+${S.formatFCFA(f.extra)})` : " (Inclus)"}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="form-row-2">
            <div class="field">
              <label for="cq-colors">Couleurs souhaitées</label>
              <input type="text" id="cq-colors" value="Bleu Nuit &amp; Orange" required />
            </div>
            <div class="field">
              <label for="cq-qty">Quantité (remise auto : -10 % dès 50, -20 % dès 100, -25 % dès 1 000)</label>
              <input type="number" id="cq-qty" min="1" max="10000" value="50" required />
            </div>
          </div>

          <div class="field">
            <label for="cq-notes">Commentaires &amp; précisions (tailles, placement logo, délai)</label>
            <textarea id="cq-notes" rows="3" placeholder="Indiquez vos tailles, placement du logo, bandes ISO ou délai souhaité..."></textarea>
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary btn-lg">Valider &amp; Transmettre à l'Atelier Thom'Sport</button>
            <button type="button" class="btn btn-whatsapp btn-lg" id="send-uploads-wa">Envoyer le devis sur WhatsApp</button>
          </div>
          <div id="cq-confirm-box"></div>
        </form>

        <aside class="quote-summary card" style="background:#071226;color:#ffffff;border:1px solid rgba(255,107,0,0.3);">
          <span class="space-tag">ESTIMATION AUTOMATIQUE FCFA</span>
          <h3 style="color:#ffffff;margin:6px 0 12px;">Récapitulatif de votre Devis</h3>
          <dl class="summary-list" id="cq-breakdown"></dl>
          <p style="font-size:0.78rem;color:#94a3b8;margin:12px 0 0;">
            Votre demande est transmise instantanément à l'<strong>Administrateur</strong> et à l'<strong>Atelier de Tom</strong> avec un numéro de suivi et un bon Proforma PDF imprimable.
          </p>
        </aside>
      </div>
    `;

    // Profile buttons
    root.querySelectorAll("[data-cq-prof]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeProfile = btn.getAttribute("data-cq-prof");
        root.querySelectorAll("[data-cq-prof]").forEach((b) => b.classList.toggle("active", b === btn));
      });
    });

    // 3 Upload slots
    const slots = [
      { inputId: "up-file-model", nameId: "up-name-model", label: "Photo du Modèle" },
      { inputId: "up-file-logo", nameId: "up-name-logo", label: "Votre Logo" },
      { inputId: "up-file-emb", nameId: "up-name-emb", label: "Motif Broderie" }
    ];
    const previews = document.getElementById("upload-previews-row");

    function renderPreviews() {
      if (!previews) return;
      previews.innerHTML = Object.values(chosenFiles).map((entry) => `
        <div class="upload-thumb-chip">
          ${entry.thumb ? `<img src="${entry.thumb}" alt="${esc(entry.name)}" />` : `<span>&#128206;</span>`}
          <span><strong>${esc(entry.label)} :</strong> ${esc(entry.name)}</span>
        </div>
      `).join("");
    }

    slots.forEach((slot) => {
      const inp = document.getElementById(slot.inputId);
      const nameEl = document.getElementById(slot.nameId);
      if (!inp || !nameEl) return;
      inp.addEventListener("change", () => {
        const file = inp.files && inp.files[0];
        if (!file) return;
        nameEl.textContent = file.name;
        const isImg = file.type && file.type.startsWith("image/");
        chosenFiles[slot.inputId] = {
          label: slot.label,
          name: file.name,
          thumb: isImg ? URL.createObjectURL(file) : null
        };
        renderPreviews();
        S.showToast(`${slot.label} ajouté : ${file.name}`);
      });
    });

    function computeQuote() {
      const p = S.getProductById(document.getElementById("cq-product").value) || S.getState().products[0];
      const complexity = document.getElementById("cq-complexity").value;
      const fabricId = document.getElementById("cq-fabric").value;
      const markingId = document.getElementById("cq-marking").value;
      const qty = Math.max(1, Number(document.getElementById("cq-qty").value) || 1);
      const fab = S.getFabricById(fabricId);
      const mark = S.getMarkingById(markingId);
      const unit = S.computeUnitPrice(p, { complexity, fabricId, markingId });
      const subtotal = unit * qty;
      const discRate = S.getBulkDiscount(qty);
      const discount = Math.round(subtotal * discRate);
      const total = subtotal - discount;
      const delEst = S.getDeliveryEstimate(p, { complexity, markingId, qty });

      // Highlight matching tier card
      root.querySelectorAll("[data-tier]").forEach((tc) => {
        const t = Number(tc.getAttribute("data-tier"));
        const isMatch = (t === 1000 && qty >= 1000) || (t === 100 && qty >= 100 && qty < 1000) || (t === 50 && qty >= 50 && qty < 100);
        tc.classList.toggle("active", isMatch);
      });

      const bd = document.getElementById("cq-breakdown");
      if (bd) {
        bd.innerHTML = `
          <div class="summary-row" style="color:#cbd5e1;"><dt>Profil</dt><dd style="color:#fff;">${esc(activeProfile)}</dd></div>
          <div class="summary-row" style="color:#cbd5e1;"><dt>Article</dt><dd style="color:#fff;">${esc(p.name)}</dd></div>
          <div class="summary-row" style="color:#cbd5e1;"><dt>Modèle</dt><dd style="color:#fff;">${complexity === "complex" ? `Compliqué (+${S.formatFCFA(p.complexExtra)})` : "Simple (base)"}</dd></div>
          <div class="summary-row" style="color:#cbd5e1;"><dt>Tissu</dt><dd style="color:#fff;">${esc(fab.name)}</dd></div>
          <div class="summary-row" style="color:#cbd5e1;"><dt>Marquage</dt><dd style="color:#fff;">${esc(mark.label)}</dd></div>
          <div class="summary-row" style="color:#cbd5e1;"><dt>Prix unitaire</dt><dd style="color:#fff;">${S.formatFCFA(unit)}</dd></div>
          <div class="summary-row" style="color:#cbd5e1;"><dt>Quantité</dt><dd style="color:#fff;">${qty} articles</dd></div>
          ${discRate > 0 ? `<div class="summary-row" style="color:#ff9c54;font-weight:700;"><dt>Remise gros (-${Math.round(discRate * 100)} %)</dt><dd>-${S.formatFCFA(discount)}</dd></div>` : ""}
          <div class="summary-row" style="color:#93c5fd;font-weight:700;"><dt>Délai estimé (${qty} pcs)</dt><dd style="color:#ffffff;">${esc(delEst.label)}</dd></div>
          <div class="summary-row summary-total" style="border-top:1px solid rgba(255,255,255,0.18);padding-top:10px;color:#fff;"><dt>Total Estimé</dt><dd style="color:#ff9c54;">${S.formatFCFA(total)}</dd></div>
          <div style="font-size:0.74rem;color:#94a3b8;margin-top:8px;line-height:1.45;">${esc(delEst.note)}</div>
          <div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);font-size:0.73rem;color:#cbd5e1;line-height:1.5;">
            <strong style="color:#ff9c54;display:block;margin-bottom:4px;">Barème des délais atelier selon la quantité :</strong>
            <div style="${qty < 10 ? "color:#ffffff;font-weight:700;" : ""}">• 1 à 9 pcs : 2 à 5 jours ouvrés (selon l'article)</div>
            <div style="${qty >= 10 && qty < 50 ? "color:#ffffff;font-weight:700;" : ""}">• 10 à 49 pcs : 4 à 7 jours ouvrés</div>
            <div style="${qty >= 50 && qty < 100 ? "color:#ffffff;font-weight:700;" : ""}">• 50 à 99 pcs : 7 à 10 jours ouvrés</div>
            <div style="${qty >= 100 && qty < 250 ? "color:#ffffff;font-weight:700;" : ""}">• 100 à 249 pcs : 10 à 15 jours ouvrés</div>
            <div style="${qty >= 250 ? "color:#ffffff;font-weight:700;" : ""}">• 250+ pcs : 15 à 21 jours ouvrés (3–4 sem. dès 1 000+ pcs)</div>
          </div>
        `;
      }
      return { p, complexity, fab, mark, qty, unit, discRate, discount, total, delEst };
    }

    computeQuote();
    ["cq-product", "cq-complexity", "cq-fabric", "cq-marking", "cq-qty"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) { el.addEventListener("change", computeQuote); el.addEventListener("input", computeQuote); }
    });
    root.querySelectorAll("[data-cq-prof]").forEach((b) => b.addEventListener("click", computeQuote));

    document.getElementById("client-study-quote-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const q = computeQuote();
      const filesTxt = Object.values(chosenFiles).map((f) => `${f.label}: ${f.name}`).join(" | ");
      const notesRaw = document.getElementById("cq-notes").value.trim();
      const order = S.createOrder({
        customer: document.getElementById("cq-name").value.trim(),
        phone: document.getElementById("cq-phone").value.trim(),
        profile: activeProfile,
        productId: q.p.id,
        productName: q.p.name,
        complexity: q.complexity,
        fabricId: q.fab.id,
        fabricName: q.fab.name,
        marking: q.mark.id,
        qty: q.qty,
        color: document.getElementById("cq-colors").value.trim(),
        sizeNotes: notesRaw || `${q.qty} pcs (${activeProfile})`,
        deliveryLabel: q.delEst.label,
        paymentMethod: "Devis / MTN MoMo ou Orange Money",
        total: q.total,
        notes: [notesRaw, filesTxt ? `Fichiers joints : ${filesTxt}` : ""].filter(Boolean).join(" — ")
      });
      lastCreatedOrder = order;
      S.sendFreeEmailReceipt(order);
      const box = document.getElementById("cq-confirm-box");
      if (box) {
        box.innerHTML = `
          <div style="margin-top:12px;padding:14px;border-radius:10px;background:var(--green-soft);border:1px solid rgba(21,128,61,0.25);color:var(--navy);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              <strong style="color:var(--green);">&#10003; Reçu &amp; Devis ${esc(order.id)} enregistrés !</strong>
              <div style="font-size:0.82rem;color:var(--text-muted);">Total estimé : ${S.formatFCFA(order.total)} · Délai : ${esc(q.delEst.label)}</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary btn-sm" id="cq-open-receipt">Voir le Reçu Officiel</button>
              <button type="button" class="btn btn-navy btn-sm" id="cq-print-proforma">Imprimer PDF</button>
            </div>
          </div>
        `;
        const rBtn = document.getElementById("cq-open-receipt");
        if (rBtn) rBtn.addEventListener("click", () => openOfficialReceiptModal(lastCreatedOrder));
        const pBtn = document.getElementById("cq-print-proforma");
        if (pBtn) pBtn.addEventListener("click", () => printOrderProforma(lastCreatedOrder));
      }
      openOfficialReceiptModal(order);
      S.showToast(`Reçu & Devis ${order.id} prêts !`);
    });

    const waBtn = document.getElementById("send-uploads-wa");
    if (waBtn) {
      waBtn.addEventListener("click", () => {
        const q = computeQuote();
        const client = document.getElementById("cq-name").value.trim() || "Client";
        const phone = document.getElementById("cq-phone").value.trim() || "";
        const colors = document.getElementById("cq-colors").value.trim() || "Bleu Nuit & Orange";
        const notes = document.getElementById("cq-notes").value.trim();
        const filesList = Object.values(chosenFiles).map((e) => `- ${e.label} : ${e.name}`).join("\n");
        const msg = `Bonjour Thom'Sport COLLECTION !\nDemande d'Étude & Devis (${activeProfile}) :\n- Client : ${client}${phone ? " (" + phone + ")" : ""}\n- Article : ${q.qty}x ${q.p.name} (${q.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"})\n- Tissu : ${q.fab.name}\n- Marquage : ${q.mark.label}\n- Couleurs : ${colors}\n- Estimation : ${S.formatFCFA(q.total)}${q.discRate > 0 ? ` (remise -${Math.round(q.discRate * 100)} % incluse)` : ""}${filesList ? "\nFichiers :\n" + filesList : ""}${notes ? "\nNotes : " + notes : ""}`;
        window.open(`https://wa.me/${D.WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      });
    }
  }

  // 4 VERIFIED CLIENT REVIEWS + LIVE FORM + -15% CLUB NEWSLETTER (#avis)
  function initReviewsAndClub() {
    const listEl = document.getElementById("reviews-list");
    const formEl = document.getElementById("review-form");
    const clubForm = document.getElementById("club-newsletter-form");
    const STORAGE_REVIEWS_KEY = "thomsport_reviews_v1";

    const DEFAULT_REVIEWS = [
      {
        name: "Patrick N.",
        role: "Directeur Chantier BTP · Douala",
        text: "Nos 60 tenues de travail et salopettes en Tissu Grim haute visibilité Thom'Sport tiennent parfaitement après des mois de chantier. Broderie très propre."
      },
      {
        name: "Clarisse T.",
        role: "Responsable RH · Yaoundé",
        text: "Commande de chemises d'entreprise et polos brodés en Tissu Polo livrée dans les délais. Les couleurs et la qualité des coutures sont irréprochables."
      },
      {
        name: "Coach Samuel E.",
        role: "Club Sportif · Bafoussam",
        text: "Maillots piqués et ensembles jogging en coton jogging pour toute l'équipe. Flocage des noms et numéros ultra net, paiement MTN MoMo simple."
      },
      {
        name: "Dr. Mireille K.",
        role: "Clinique & Laboratoire · Kribi",
        text: "Blouses professionnelles et tabliers sur mesure livrés en 3 jours. Le catalogue tissus grand format nous a permis de choisir exactement la bonne matière."
      }
    ];

    function loadReviews() {
      try {
        const raw = localStorage.getItem(STORAGE_REVIEWS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length) return parsed;
        }
      } catch (e) {}
      return DEFAULT_REVIEWS.slice();
    }

    let reviews = loadReviews();

    function drawReviews() {
      if (!listEl) return;
      listEl.innerHTML = reviews.map((r) => `
        <article class="card review-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <span class="stars">&#9733;&#9733;&#9733;&#9733;&#9733;</span>
            <span class="verified-pill">&#10003; CLIENT VÉRIFIÉ</span>
          </div>
          <p>&laquo; ${esc(r.text)} &raquo;</p>
          <strong>${esc(r.name)}</strong>
          <span>${esc(r.role)}</span>
        </article>
      `).join("");
    }

    drawReviews();

    if (formEl) {
      formEl.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("rev-name").value.trim();
        const role = document.getElementById("rev-role").value;
        const text = document.getElementById("rev-text").value.trim();
        if (!name || !text) return;
        reviews.unshift({ name, role, text });
        try { localStorage.setItem(STORAGE_REVIEWS_KEY, JSON.stringify(reviews)); } catch (err) {}
        formEl.reset();
        drawReviews();
        S.showToast("Merci ! Votre avis a été publié.");
      });
    }

    if (clubForm) {
      clubForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const email = document.getElementById("club-email").value.trim();
        if (!email) return;
        try { localStorage.setItem("thomsport_club_email", email); } catch (err) {}
        S.setPromoCode("THOM15");
        clubForm.reset();
        S.showToast("Bienvenue ! Code -15 % THOM15 activé dans votre panier.");
      });
    }
  }

  // PRINTABLE OFFICIAL RECEIPT / PROFORMA PDF WINDOW
  function printOrderProforma(order) {
    const win = window.open("", "_blank", "width=820,height=740");
    if (!win) {
      S.showToast("Autorisez les pop-ups pour imprimer le Reçu PDF.");
      return;
    }
    win.document.write(`<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>Reçu Officiel ${esc(order.id)} — Thom'Sport COLLECTION</title>
  <style>
    body { font-family: Arial, sans-serif; color: #071226; margin: 34px; line-height: 1.5; }
    .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #ff6b00; padding-bottom: 16px; margin-bottom: 22px; }
    .brand { font-size: 22px; font-weight: 800; }
    .brand span { color: #ff6b00; }
    .stamp { display:inline-block; margin-top:6px; padding:4px 10px; border:2px solid #15803d; color:#15803d; border-radius:6px; font-weight:800; font-size:11px; letter-spacing:0.06em; }
    table { width: 100%; border-collapse: collapse; margin: 18px 0; }
    th, td { border: 1px solid #d5deeb; padding: 10px 12px; text-align: left; font-size: 14px; }
    th { background: #071226; color: #ffffff; }
    .total { text-align: right; font-size: 21px; font-weight: 800; color: #ff6b00; margin-top: 12px; }
    .pay-box { background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:12px 14px; margin-top:16px; font-size:13px; }
    .foot { margin-top: 26px; font-size: 12px; color: #54647d; border-top: 1px solid #d5deeb; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="head">
    <div>
      <div class="brand">Thom'<span>Sport</span> COLLECTION</div>
      <div>Atelier Douala · Cameroun · Service Client</div>
      <div class="stamp">&#10003; REÇU OFFICIEL THOM'SPORT</div>
    </div>
    <div style="text-align:right;">
      <strong>REÇU / BON DE COMMANDE</strong><br />
      N° : <strong>${esc(order.id)}</strong><br />
      Date : ${esc(order.date || "")} ${esc(order.receiptTime || "")}<br />
      Statut : ${esc(order.status)}
    </div>
  </div>
  <p><strong>Client :</strong> ${esc(order.customer)}<br />
  <strong>Téléphone :</strong> ${esc(order.phone || "—")}${order.email ? `<br /><strong>E-mail :</strong> ${esc(order.email)}` : ""}<br />
  <strong>Mode de paiement :</strong> ${esc(order.paymentMethod || "MTN MoMo / Orange Money")}<br />
  <strong>Délai estimé :</strong> ${esc(order.deliveryLabel || "Selon planning atelier")}<br />
  <strong>Détails / Tailles :</strong> ${esc(order.sizeNotes || "Standard")}</p>
  <table>
    <thead>
      <tr><th>Article</th><th>Modèle</th><th>Tissu</th><th>Qté</th><th>Total (FCFA)</th></tr>
    </thead>
    <tbody>
      <tr>
        <td>${esc(order.productName)}</td>
        <td>${order.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"}</td>
        <td>${esc(order.fabricName || "Standard")}</td>
        <td>${order.qty}</td>
        <td><strong>${S.formatFCFA(order.total)}</strong></td>
      </tr>
    </tbody>
  </table>
  <div class="total">TOTAL : ${S.formatFCFA(order.total)}</div>
  <div class="pay-box">
    <strong>Règlement Mobile Money Cameroun (FCFA / XAF) :</strong><br />
    MTN Mobile Money &amp; Orange Money : <strong>+237 698 100 782</strong> (Thom'Sport Atelier).<br />
    Conservez ce numéro de reçu <strong>${esc(order.id)}</strong> pour suivre votre commande dans <em>Compte Pro</em>.
  </div>
  <div class="foot">
    Document officiel généré directement dans Thom'Sport COLLECTION.
  </div>
  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`);
    win.document.close();
  }

  // SCREENSHOT-READY OFFICIAL RECEIPT MODAL (CLIENT + TOM + ADMIN)
  function openOfficialReceiptModal(order) {
    if (!order) return;
    const modal = document.getElementById("receipt-modal");
    const body = document.getElementById("receipt-modal-body");
    if (!modal || !body) return;
    const urls = S.buildReceiptShareUrls(order);

    body.innerHTML = `
      <div style="background:linear-gradient(135deg,#071226,#10254a);color:#fff;padding:18px 22px;border-bottom:4px solid #ff6b00;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding-right:28px;">
          <div>
            <div style="font-family:var(--font-display);font-size:1.22rem;font-weight:800;">Thom'<span style="color:#ff6b00;">Sport</span> COLLECTION</div>
            <div style="font-size:0.78rem;color:#cbd5e1;">Atelier Douala &middot; Cameroun</div>
          </div>
          <span style="background:rgba(21,128,61,0.22);border:1px solid #4ade80;color:#86efac;padding:4px 9px;border-radius:999px;font-size:0.72rem;font-weight:800;white-space:nowrap;">&#10003; REÇU OFFICIEL</span>
        </div>
        <div style="margin-top:12px;display:flex;justify-content:space-between;font-size:0.82rem;color:#e2e8f0;flex-wrap:wrap;gap:6px;">
          <span>Réf : <strong style="color:#fff;">${esc(order.id)}</strong></span>
          <span>Date : <strong style="color:#fff;">${esc(order.date || "")} ${esc(order.receiptTime || "")}</strong></span>
        </div>
      </div>

      <div style="padding:18px 22px;">
        <div style="background:#f8fafc;border:1px solid var(--border);border-radius:10px;padding:12px 14px;font-size:0.84rem;display:grid;gap:6px;margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;gap:10px;"><span style="color:var(--text-muted);">Client</span><strong style="color:var(--navy);text-align:right;">${esc(order.customer)}</strong></div>
          <div style="display:flex;justify-content:space-between;gap:10px;"><span style="color:var(--text-muted);">Téléphone</span><strong>${esc(order.phone || "—")}</strong></div>
          ${order.email ? `<div style="display:flex;justify-content:space-between;gap:10px;"><span style="color:var(--text-muted);">E-mail</span><strong>${esc(order.email)}</strong></div>` : ""}
          <div style="display:flex;justify-content:space-between;gap:10px;"><span style="color:var(--text-muted);">Article</span><strong style="text-align:right;">${order.qty}x ${esc(order.productName)}</strong></div>
          <div style="display:flex;justify-content:space-between;gap:10px;"><span style="color:var(--text-muted);">Modèle &amp; Tissu</span><span style="text-align:right;">${order.complexity === "complex" ? "Compliqué" : "Simple"} &middot; ${esc(order.fabricName || "Standard")}</span></div>
          ${order.sizeNotes ? `<div style="display:flex;justify-content:space-between;gap:10px;"><span style="color:var(--text-muted);">Tailles / Détails</span><span style="text-align:right;font-size:0.78rem;">${esc(order.sizeNotes)}</span></div>` : ""}
          <div style="display:flex;justify-content:space-between;gap:10px;"><span style="color:var(--text-muted);">Paiement</span><strong>${esc(order.paymentMethod || "MTN MoMo / Orange Money")}</strong></div>
          ${order.deliveryLabel ? `<div style="display:flex;justify-content:space-between;gap:10px;"><span style="color:var(--text-muted);">Délai estimé</span><strong style="color:var(--orange-hover);">${esc(order.deliveryLabel)}</strong></div>` : ""}
          <div style="display:flex;justify-content:space-between;gap:10px;border-top:1px dashed var(--border);padding-top:8px;margin-top:4px;font-size:1.05rem;">
            <strong style="color:var(--navy);">TOTAL À RÉGLER</strong>
            <strong style="color:#ff6b00;font-size:1.15rem;">${S.formatFCFA(order.total)}</strong>
          </div>
        </div>

        <div style="background:#fff7ed;border:1px solid rgba(255,107,0,0.35);border-radius:10px;padding:12px 13px;font-size:0.79rem;color:var(--navy);margin-bottom:14px;line-height:1.45;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <strong style="color:#c2410c;">Comment régler votre commande :</strong>
            <button type="button" class="btn btn-outline btn-sm" id="rcpt-copy-momo" style="padding:3px 9px;font-size:0.74rem;">Copier : 698 100 782</button>
          </div>
          <div><strong>1.</strong> Faites votre dépôt <strong>MTN MoMo (*126#)</strong> ou <strong>Orange Money (#150#)</strong> au <strong>+237 698 100 782</strong>.</div>
          <div><strong>2.</strong> Faites une <strong>capture d'écran</strong> de ce reçu (ou téléchargez le PDF).</div>
          <div><strong>3.</strong> Envoyez le reçu + la preuve de dépôt sur <strong>WhatsApp</strong> ci-dessous pour lancer la couture immédiatement !</div>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;">
          <button type="button" class="btn btn-whatsapp btn-lg" id="rcpt-wa-btn">Envoyer mon Reçu &amp; Preuve sur WhatsApp</button>
          <button type="button" class="btn btn-primary" id="rcpt-pdf-btn">Télécharger / Imprimer le Reçu (PDF)</button>
          <button type="button" class="btn btn-outline btn-sm" id="rcpt-copy-btn">Copier le lien officiel du Reçu</button>
        </div>
      </div>
    `;

    document.getElementById("rcpt-copy-momo").addEventListener("click", () => {
      if (navigator.clipboard) navigator.clipboard.writeText("698100782").catch(() => {});
      S.showToast("Numéro Mobile Money 698 100 782 copié !");
    });
    document.getElementById("rcpt-pdf-btn").addEventListener("click", () => printOrderProforma(order));
    document.getElementById("rcpt-wa-btn").addEventListener("click", () => {
      const msg = `REÇU OFFICIEL THOM'SPORT\nRéf : ${order.id}\nDate : ${order.date} ${order.receiptTime || ""}\nClient : ${order.customer} (${order.phone || ""})\nArticle : ${order.qty}x ${order.productName} (${order.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"})\nTissu : ${order.fabricName || "Standard"}\nPaiement : ${order.paymentMethod || "MTN MoMo / OM"}\nTotal : ${S.formatFCFA(order.total)}\n\nEnregistrer dans Atelier Tom (1 clic) : ${urls.tomSyncUrl}`;
      window.open(`https://wa.me/${D.WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    });
    document.getElementById("rcpt-copy-btn").addEventListener("click", () => {
      if (navigator.clipboard) navigator.clipboard.writeText(urls.clientUrl).catch(() => {});
      S.showToast("Lien officiel du reçu copié !");
    });

    modal.hidden = false;
  }

  function initCompteProTracker() {
    const tabTrack = document.getElementById("pro-tab-track");
    const tabSignup = document.getElementById("pro-tab-signup");
    const panelTrack = document.getElementById("pro-panel-track");
    const signupForm = document.getElementById("pro-signup-form");

    if (tabTrack && tabSignup && panelTrack && signupForm) {
      tabTrack.addEventListener("click", () => {
        tabTrack.classList.add("active");
        tabSignup.classList.remove("active");
        panelTrack.hidden = false;
        signupForm.hidden = true;
      });
      tabSignup.addEventListener("click", () => {
        tabSignup.classList.add("active");
        tabTrack.classList.remove("active");
        panelTrack.hidden = true;
        signupForm.hidden = false;
      });
      signupForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const profile = {
          org: document.getElementById("pro-org").value.trim(),
          city: document.getElementById("pro-city").value,
          phone: document.getElementById("pro-phone").value.trim(),
          email: document.getElementById("pro-email").value.trim()
        };
        try { localStorage.setItem("thomsport_pro_account", JSON.stringify(profile)); } catch (err) {}
        S.showToast(`Compte Pro activé pour ${profile.org} (${profile.city}) !`);
        signupForm.reset();
        tabTrack.click();
      });
    }

    const form = document.getElementById("track-order-form");
    const result = document.getElementById("track-order-result");
    if (!form || !result) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const ref = document.getElementById("track-order-input").value.trim().toUpperCase();
      const found = S.getState().orders.find((o) => o.id.toUpperCase() === ref);
      if (!found) {
        result.innerHTML = `<div style="padding:12px;border-radius:9px;background:var(--red-soft);color:var(--red);font-size:0.86rem;">Aucune commande trouvée avec la référence <strong>${esc(ref)}</strong>. Vérifiez le numéro inscrit sur votre Reçu Officiel Thom'Sport.</div>`;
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
            ${found.qty}x ${esc(found.productName)} · ${esc(found.fabricName)} · ${found.complexity === "complex" ? "Modèle compliqué" : "Modèle simple"} · <strong>${S.formatFCFA(found.total)}</strong>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
            ${D.ORDER_STATUSES.map((stName, i) => `
              <span class="use-chip" style="${i <= stepIdx ? "background:var(--navy);color:#fff;" : ""}">${i + 1}. ${esc(stName)}</span>
            `).join("")}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="view-receipt-btn">Afficher le Reçu Officiel</button>
            <button type="button" class="btn btn-navy btn-sm" id="print-proforma-btn">Imprimer PDF</button>
          </div>
        </div>
      `;
      const viewBtn = document.getElementById("view-receipt-btn");
      if (viewBtn) viewBtn.addEventListener("click", () => openOfficialReceiptModal(found));
      const printBtn = document.getElementById("print-proforma-btn");
      if (printBtn) printBtn.addEventListener("click", () => printOrderProforma(found));
    });
  }

  // =========================================================
  // GUIDE VOCAL INTERACTIF (#guide) — VOIX HUMAINE MP3
  // =========================================================
  let guideAudioEl = null;
  let guideStopFn = null;

  function stopGuideAudio() {
    if (typeof guideStopFn === "function") guideStopFn();
  }

  function initVoiceGuide() {
    const root = document.getElementById("page-guide");
    if (!root) return;

    const TRACKS = [
      { id: 0, title: "Bienvenue chez Thom'Sport COLLECTION", src: "assets/audio/guide-0-bienvenue.mp3?v=45" },
      { id: 1, title: "Étape 1 : Choisir votre tenue & voir les couleurs en direct", src: "assets/audio/guide-1-couleurs.mp3?v=45" },
      { id: 2, title: "Étape 2 : Choisir la bonne taille (vêtements & chapeaux)", src: "assets/audio/guide-2-tailles.mp3?v=45" },
      { id: 3, title: "Étape 3 : Commander plusieurs couleurs ou tailles en un seul lot", src: "assets/audio/guide-3-lot.mp3?v=45" },
      { id: 4, title: "Étape 4 : Reçu Officiel, MTN MoMo / Orange Money & WhatsApp", src: "assets/audio/guide-4-paiement.mp3?v=45" },
      { id: 5, title: "Étape 5 : Délais de fabrication & livraison partout au Cameroun", src: "assets/audio/guide-5-livraison.mp3?v=45" }
    ];

    guideAudioEl = new Audio();
    guideAudioEl.preload = "none";

    let currentIndex = 0;
    let isTourMode = false;
    let isPlaying = false;

    const playAllBtn = document.getElementById("guide-play-all");
    const restartBtn = document.getElementById("guide-restart");
    const nextBtn = document.getElementById("guide-next");
    const waveEl = document.getElementById("guide-voice-wave");
    const statusLabel = document.getElementById("guide-now-playing");
    const timeLabel = document.getElementById("guide-time-label");
    const progressBar = document.getElementById("guide-progress-bar");
    const progressFill = document.getElementById("guide-progress-fill");

    function fmtTime(sec) {
      if (!Number.isFinite(sec) || sec < 0) return "0:00";
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${m}:${s < 10 ? "0" : ""}${s}`;
    }

    function syncUI() {
      if (waveEl) waveEl.classList.toggle("playing", isPlaying);
      if (playAllBtn) {
        playAllBtn.innerHTML = isPlaying
          ? "&#9208; Mettre en pause"
          : "&#9654; Écouter toute l'explication vocale";
      }
      if (statusLabel) {
        const t = TRACKS[currentIndex];
        statusLabel.textContent = isPlaying
          ? `En lecture : ${t.title}`
          : (guideAudioEl.currentTime > 0 ? `En pause : ${t.title}` : `Prêt à écouter : ${t.title}`);
      }
      root.querySelectorAll("[data-guide-card]").forEach((card) => {
        const idx = Number(card.getAttribute("data-guide-card"));
        card.classList.toggle("active-step", idx === currentIndex && (isPlaying || guideAudioEl.currentTime > 0));
      });
      root.querySelectorAll("[data-guide-play]").forEach((btn) => {
        const idx = Number(btn.getAttribute("data-guide-play"));
        if (idx === currentIndex && isPlaying) {
          btn.innerHTML = "&#9208; Pause";
          btn.classList.add("btn-primary");
          btn.classList.remove("btn-navy");
        } else {
          btn.innerHTML = "&#9654; Écouter cette étape";
          btn.classList.remove("btn-primary");
          btn.classList.add("btn-navy");
        }
      });
    }

    function playTrack(idx, tour, shouldScroll) {
      if (idx < 0 || idx >= TRACKS.length) return;
      isTourMode = !!tour;
      const sameTrack = currentIndex === idx && guideAudioEl.src && guideAudioEl.src.includes(TRACKS[idx].src);
      currentIndex = idx;
      if (!sameTrack) {
        guideAudioEl.src = TRACKS[idx].src;
        if (progressFill) progressFill.style.width = "0%";
      }
      const playPromise = guideAudioEl.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise.then(() => {
          isPlaying = true;
          syncUI();
        }).catch(() => {
          isPlaying = false;
          syncUI();
          S.showToast("Appuyez sur le bouton Lecture pour activer le son.");
        });
      } else {
        isPlaying = true;
        syncUI();
      }
      if (shouldScroll) {
        const card = root.querySelector(`[data-guide-card="${idx}"]`);
        if (card) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }

    guideStopFn = () => {
      if (guideAudioEl) {
        guideAudioEl.pause();
      }
      isPlaying = false;
      isTourMode = false;
      syncUI();
    };

    guideAudioEl.addEventListener("timeupdate", () => {
      const cur = guideAudioEl.currentTime || 0;
      const dur = guideAudioEl.duration || 0;
      if (progressFill && dur > 0) {
        progressFill.style.width = `${Math.min(100, (cur / dur) * 100)}%`;
      }
      if (timeLabel) {
        timeLabel.textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
      }
    });

    guideAudioEl.addEventListener("ended", () => {
      if (isTourMode && currentIndex + 1 < TRACKS.length) {
        playTrack(currentIndex + 1, true, true);
      } else {
        isPlaying = false;
        isTourMode = false;
        syncUI();
        if (currentIndex === TRACKS.length - 1) {
          S.showToast("Visite guidée terminée ! Vous êtes prêt à commander.");
        }
      }
    });

    if (playAllBtn) {
      playAllBtn.addEventListener("click", () => {
        if (isPlaying) {
          guideAudioEl.pause();
          isPlaying = false;
          syncUI();
        } else {
          playTrack(currentIndex, true, false);
        }
      });
    }

    if (restartBtn) {
      restartBtn.addEventListener("click", () => {
        guideAudioEl.currentTime = 0;
        playTrack(0, true, false);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        const nextIdx = (currentIndex + 1) % TRACKS.length;
        playTrack(nextIdx, true, true);
      });
    }

    if (progressBar) {
      progressBar.addEventListener("click", (e) => {
        const rect = progressBar.getBoundingClientRect();
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / (rect.width || 1)));
        if (guideAudioEl.duration) {
          guideAudioEl.currentTime = ratio * guideAudioEl.duration;
        }
      });
    }

    root.querySelectorAll("[data-guide-play]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-guide-play"));
        if (idx === currentIndex && isPlaying) {
          guideAudioEl.pause();
          isPlaying = false;
          syncUI();
        } else {
          playTrack(idx, false, false);
        }
      });
    });

    const copyNumBtn = document.getElementById("guide-copy-momo");
    if (copyNumBtn) {
      copyNumBtn.addEventListener("click", () => {
        if (navigator.clipboard) navigator.clipboard.writeText("698100782").catch(() => {});
        S.showToast("Numéro +237 698 100 782 copié !");
      });
    }

    const testHatBtn = document.getElementById("guide-test-hat");
    if (testHatBtn) {
      testHatBtn.addEventListener("click", () => {
        stopGuideAudio();
        window.location.hash = "#boutique";
        setTimeout(() => openProductModal("TS-CH-016"), 120);
      });
    }

    syncUI();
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
    initCinemaMachines();
    initKitBuilder();
    initModelUploads();
    initReviewsAndClub();
    initCompteProTracker();
    initVoiceGuide();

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

  return { init, openProductModal, openOfficialReceiptModal, printOrderProforma, mountInternalQuoteBuilder, selectFabricInAtelier, stopGuideAudio };
})();
