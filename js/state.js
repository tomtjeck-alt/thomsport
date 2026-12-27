window.THOMSPORT_STATE = (function () {
  const STORAGE_KEY = "thomsport_collection_v7";
  const D = window.THOMSPORT_DATA;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  const DEFAULT_SUPPLIERS = [];

  const DEFAULT_ADMIN_EMAIL = "tomspot.entreprise@gmail.com";

  function createDefaultState() {
    return {
      products: clone(D.INITIAL_PRODUCTS),
      fabrics: clone(D.INITIAL_FABRICS),
      orders: clone(D.INITIAL_ORDERS),
      employees: clone(D.INITIAL_EMPLOYEES || []),
      expenses: [],
      suppliers: clone(DEFAULT_SUPPLIERS),
      settings: {
        adminEmail: DEFAULT_ADMIN_EMAIL,
        tomEmail: "",
        alertOnOrder: true,
        alertOnLowStock: true,
        adminSharePct: 30,
        adminShareBase: "net",
        cadRate: 440
      },
      cart: [],
      wishlist: [],
      promoCode: "",
      priceMode: "simple" // 'simple' | 'complex'
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const def = createDefaultState();
      const loadedProducts = Array.isArray(parsed.products) && parsed.products.length ? parsed.products : def.products;
      loadedProducts.forEach((lp) => {
        const dp = def.products.find((x) => x.id === lp.id);
        if (dp) {
          lp.name = dp.name;
          if (typeof lp.image === "string" && lp.image.startsWith("assets/images/")) {
            lp.image = dp.image;
          }
          if (Array.isArray(dp.colors)) {
            lp.colors = clone(dp.colors);
          }
          if (dp.category === "chapeaux" && (!Array.isArray(lp.sizes) || (lp.sizes.length === 1 && lp.sizes[0] === "UNIQUE"))) {
            lp.sizes = clone(dp.sizes);
            lp.stock = clone(dp.stock);
          }
        }
      });
      const loadedFabrics = Array.isArray(parsed.fabrics) && parsed.fabrics.length ? parsed.fabrics : def.fabrics;
      loadedFabrics.forEach((lf) => {
        const df = def.fabrics.find((x) => x.id === lf.id);
        if (df && Array.isArray(df.uses)) lf.uses = clone(df.uses);
      });
      return {
        products: loadedProducts,
        fabrics: loadedFabrics,
        orders: Array.isArray(parsed.orders) ? parsed.orders : def.orders,
        employees: Array.isArray(parsed.employees) ? parsed.employees : def.employees,
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
        suppliers: Array.isArray(parsed.suppliers) ? parsed.suppliers : def.suppliers,
        settings: parsed.settings && typeof parsed.settings === "object"
          ? {
              adminEmail: String(parsed.settings.adminEmail || DEFAULT_ADMIN_EMAIL),
              tomEmail: String(parsed.settings.tomEmail || ""),
              alertOnOrder: parsed.settings.alertOnOrder !== false,
              alertOnLowStock: parsed.settings.alertOnLowStock !== false,
              adminSharePct: Math.min(100, Math.max(0, Number(parsed.settings.adminSharePct ?? 30))),
              adminShareBase: parsed.settings.adminShareBase === "revenue" ? "revenue" : "net",
              cadRate: Math.max(100, Number(parsed.settings.cadRate || 440))
            }
          : {
              adminEmail: DEFAULT_ADMIN_EMAIL,
              tomEmail: "",
              alertOnOrder: true,
              alertOnLowStock: true,
              adminSharePct: 30,
              adminShareBase: "net",
              cadRate: 440
            },
        cart: Array.isArray(parsed.cart) ? parsed.cart : [],
        wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
        promoCode: typeof parsed.promoCode === "string" ? parsed.promoCode : "",
        priceMode: parsed.priceMode === "complex" ? "complex" : "simple"
      };
    } catch (_) {
      return createDefaultState();
    }
  }

  let state = loadState();
  const listeners = new Set();

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore quota errors in restricted browsers
    }
  }

  let autoReportTimer = null;
  let lastAutoReportAction = "";

  function scheduleAutoReportFromTom(actionLabel) {
    try {
      if ((window.location.hash || "").toLowerCase() !== "#production") return;
      if (sessionStorage.getItem("thomsport_prod_ok") !== "1") return;
      lastAutoReportAction = actionLabel || "Modification dans l'Atelier";
      if (autoReportTimer) clearTimeout(autoReportTimer);
      autoReportTimer = setTimeout(() => {
        autoReportTimer = null;
        sendWorkshopReportToAdmin(lastAutoReportAction);
      }, 8000);
    } catch (_) {}
  }

  function notify(tomActionLabel) {
    save();
    listeners.forEach((fn) => fn(state));
    if (tomActionLabel) scheduleAutoReportFromTom(tomActionLabel);
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() {
    return state;
  }

  function formatFCFA(amount) {
    const n = Math.round(Number(amount) || 0);
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " FCFA";
  }

  function getProductTotalStock(product) {
    if (!product || !product.stock) return 0;
    return Object.values(product.stock).reduce((sum, v) => sum + Math.max(0, Number(v) || 0), 0);
  }

  function getStockStatus(total) {
    if (total <= 0) return { label: "Sur commande", cls: "stock-out" };
    if (total <= 10) return { label: `Stock faible (${total})`, cls: "stock-low" };
    return { label: `En stock (${total})`, cls: "stock-ok" };
  }

  function getFabricById(id) {
    return state.fabrics.find((f) => f.id === id) || state.fabrics[0];
  }

  function getProductById(id) {
    return state.products.find((p) => p.id === id);
  }

  function getMarkingById(id) {
    return D.MARKING_OPTIONS.find((m) => m.id === id) || D.MARKING_OPTIONS[0];
  }

  function computeUnitPrice(product, opts) {
    const o = opts || {};
    const base = Number(product.simplePrice) || 0;
    const complexAdd = o.complexity === "complex" ? (Number(product.complexExtra) || 0) : 0;
    const fab = o.fabricId ? getFabricById(o.fabricId) : null;
    const fabAdd = fab ? (Number(fab.extra) || 0) : 0;
    const mark = o.markingId ? getMarkingById(o.markingId) : null;
    const markAdd = mark ? (Number(mark.extra) || 0) : 0;
    return base + complexAdd + fabAdd + markAdd;
  }

  function getBulkDiscount(qty) {
    const q = Number(qty) || 0;
    if (q >= 1000) return 0.25;
    if (q >= 100) return 0.20;
    if (q >= 50) return 0.10;
    return 0;
  }

  function setPriceMode(mode) {
    state.priceMode = mode === "complex" ? "complex" : "simple";
    notify();
  }

  function addToCart(item) {
    const key = [
      item.productId,
      item.size,
      item.color,
      item.fabricId,
      item.complexity,
      item.markingId,
      item.styleLabel || ""
    ].join("|");
    const existing = state.cart.find((c) => c.key === key);
    if (existing) {
      existing.qty += item.qty || 1;
    } else {
      state.cart.push({
        key,
        productId: item.productId,
        name: item.name,
        image: item.image,
        size: item.size,
        color: item.color,
        fabricId: item.fabricId,
        fabricName: item.fabricName,
        complexity: item.complexity,
        markingId: item.markingId,
        markingLabel: item.markingLabel,
        styleLabel: item.styleLabel || "",
        unitPrice: item.unitPrice,
        qty: item.qty || 1
      });
    }
    notify();
  }

  function updateCartQty(key, delta) {
    const idx = state.cart.findIndex((c) => c.key === key);
    if (idx === -1) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) {
      state.cart.splice(idx, 1);
    }
    notify();
  }

  function clearCart() {
    state.cart = [];
    notify();
  }

  function setPromoCode(code) {
    state.promoCode = (code || "").trim().toUpperCase();
    notify();
  }

  function toggleWishlist(productId) {
    const idx = state.wishlist.indexOf(productId);
    if (idx === -1) state.wishlist.push(productId);
    else state.wishlist.splice(idx, 1);
    notify();
    return idx === -1;
  }

  function createOrder(orderData) {
    const nextNum = String(state.orders.length + 1).padStart(3, "0");
    const now = new Date();
    const order = {
      id: "CMD-2026-" + nextNum,
      date: now.toISOString().slice(0, 10),
      receiptTime: now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
      paymentMethod: "MTN MoMo / Orange Money",
      status: "Reçue",
      ...orderData
    };
    state.orders.unshift(order);
    notify();
    return order;
  }

  function updateOrderStatus(orderId, newStatus) {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;
    order.status = newStatus;
    notify(`Commande ${order.id} passée à : ${newStatus}`);
  }

  function updateProductPrice(productId, simplePrice, complexExtra) {
    const p = getProductById(productId);
    if (!p) return;
    p.simplePrice = Math.max(0, Math.round(Number(simplePrice) || 0));
    p.complexExtra = Math.max(0, Math.round(Number(complexExtra) || 0));
    notify();
  }

  function getBaseDeliveryRange(product) {
    if (!product) return { min: 2, max: 4 };
    if (product.deliveryMin && product.deliveryMax) {
      return { min: Number(product.deliveryMin), max: Number(product.deliveryMax) };
    }
    if (product.category === "chapeaux") return { min: 3, max: 4 };
    if (product.category === "travail" || product.category === "entreprise") return { min: 3, max: 5 };
    return { min: 2, max: 3 }; // ensembles, hauts, bas, sport
  }

  function getDeliveryEstimate(product, opts) {
    const o = opts || {};
    const base = getBaseDeliveryRange(product);
    const qty = Math.max(1, Number(o.qty) || 1);
    const isComplex = o.complexity === "complex";
    const hasHeavyMark = o.markingId === "broderie" || o.markingId === "both";

    if (qty >= 1000) {
      return { min: 21, max: 30, label: "3 à 4 semaines", note: "Grande série industrielle (1 000+ pcs) · Livraisons partielles par lots possibles." };
    }
    if (qty >= 250) {
      return { min: 15, max: 21, label: "15 à 21 jours ouvrés", note: "Grande commande entreprise (250+ pcs) · Planning atelier dédié & livraison échelonnée possible." };
    }
    if (qty >= 100) {
      return { min: 10, max: 15, label: "10 à 15 jours ouvrés", note: "Série entreprise (100 à 200+ pcs) · Coupe, couture, marquage & contrôle qualité atelier." };
    }
    if (qty >= 50) {
      return { min: 7, max: 10, label: "7 à 10 jours ouvrés", note: "Série entreprise / club (50 à 99 pcs) · Livraison coursier à Douala, et expédition par agence de bus ou train dans toutes les autres villes du Cameroun." };
    }
    if (qty >= 10) {
      return { min: 4, max: 7, label: "4 à 7 jours ouvrés", note: "Petite série équipe / PME (10 à 49 pcs) · Livraison coursier à Douala, et expédition par agence de bus ou train dans toutes les autres villes du Cameroun." };
    }

    let min = base.min;
    let max = base.max;
    if (isComplex) { min += 1; max += 1; }
    if (hasHeavyMark) { max += 1; }

    return {
      min,
      max,
      label: min === max ? `${min} jours ouvrés` : `${min} à ${max} jours ouvrés`,
      note: "Fabrication & contrôle atelier · Livraison coursier à Douala, et expédition par agence de bus ou train dans toutes les autres villes du Cameroun."
    };
  }

  function updateProductDelivery(productId, minDays, maxDays) {
    const p = getProductById(productId);
    if (!p) return;
    const mn = Math.max(1, Math.round(Number(minDays) || 2));
    const mx = Math.max(mn, Math.round(Number(maxDays) || mn));
    p.deliveryMin = mn;
    p.deliveryMax = mx;
    notify();
  }

  function updateProductStock(productId, size, value) {
    const p = getProductById(productId);
    if (!p) return;
    if (!p.stock) p.stock = {};
    p.stock[size] = Math.max(0, Math.round(Number(value) || 0));
    notify();
  }

  function updateProductImage(productId, dataUrl) {
    const p = getProductById(productId);
    if (!p || !dataUrl) return;
    p.image = dataUrl;
    notify();
  }

  function updateFabricStock(fabricId, metersAvailable, rolls) {
    const f = getFabricById(fabricId);
    if (!f) return;
    f.metersAvailable = Math.max(0, Math.round(Number(metersAvailable) || 0));
    if (typeof rolls !== "undefined") {
      f.rolls = Math.max(0, Math.round(Number(rolls) || 0));
    }
    notify(`Stock tissu modifié : ${f.name} (${f.metersAvailable} m)`);
  }

  function resetAllData() {
    state = createDefaultState();
    notify();
  }

  function exportJSON() {
    return JSON.stringify(state, null, 2);
  }

  function importJSON(text) {
    const parsed = JSON.parse(text);
    if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.fabrics)) {
      throw new Error("Format de sauvegarde invalide.");
    }
    state = {
      ...createDefaultState(),
      ...parsed
    };
    notify();
  }

  // SHA-256 verification for private access codes (Web Crypto + pure-JS fallback)
  async function sha256Hex(str) {
    const clean = (str || "").trim().toUpperCase();
    if (window.crypto && window.crypto.subtle) {
      const enc = new TextEncoder().encode(clean);
      const buf = await window.crypto.subtle.digest("SHA-256", enc);
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    return fallbackSha256(clean);
  }

  function fallbackSha256(ascii) {
    function rightRotate(v, amt) { return (v >>> amt) | (v << (32 - amt)); }
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = "";
    const words = [];
    const asciiBitLength = ascii.length * 8;
    let hash = fallbackSha256.h || [];
    const k = fallbackSha256.k || [];
    let primeCounter = k.length;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    fallbackSha256.h = hash.slice();
    fallbackSha256.k = k;
    hash = hash.slice(0, 8);
    ascii += "\x80";
    while ((ascii.length % 64) - 56) ascii += "\x00";
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (let j = 0; j < words.length;) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash;
      hash = hash.slice(0, 8);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] = i < 16 ? w[i] : (
            w[i - 16] +
            (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
            w[i - 7] +
            (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))
          ) | 0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? "0" : "") + b.toString(16);
      }
    }
    return result;
  }

  async function verifyAccessCode(role, input) {
    const digest = await sha256Hex(input);
    return digest === D.AUTH_HASHES[role];
  }

  function showToast(message) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function addEmployee(empData) {
    const num = state.employees.length + 1;
    const emp = {
      id: "EMP-" + String(Date.now()).slice(-4) + "-" + num,
      name: String(empData.name || "").trim() || "Nouvel Employé",
      role: empData.role || "Couturier / Couturière",
      phone: String(empData.phone || "").trim(),
      frequency: empData.frequency || "Par semaine",
      amount: Math.max(0, Math.round(Number(empData.amount) || 0)),
      bonus: Math.max(0, Math.round(Number(empData.bonus) || 0)),
      advance: Math.max(0, Math.round(Number(empData.advance) || 0)),
      payMethod: empData.payMethod || "Espèces",
      status: empData.status || "En attente",
      lastPaidDate: empData.status === "Payé" ? new Date().toISOString().slice(0, 10) : "",
      notes: String(empData.notes || "").trim()
    };
    state.employees.push(emp);
    notify("Nouvel employé enregistré");
    return emp;
  }

  function updateEmployee(empId, patch) {
    const emp = state.employees.find((e) => e.id === empId);
    if (!emp) return;
    if (patch.name !== undefined) emp.name = String(patch.name).trim();
    if (patch.role !== undefined) emp.role = patch.role;
    if (patch.phone !== undefined) emp.phone = String(patch.phone).trim();
    if (patch.frequency !== undefined) emp.frequency = patch.frequency;
    if (patch.amount !== undefined) emp.amount = Math.max(0, Math.round(Number(patch.amount) || 0));
    if (patch.bonus !== undefined) emp.bonus = Math.max(0, Math.round(Number(patch.bonus) || 0));
    if (patch.advance !== undefined) emp.advance = Math.max(0, Math.round(Number(patch.advance) || 0));
    if (patch.payMethod !== undefined) emp.payMethod = patch.payMethod;
    if (patch.notes !== undefined) emp.notes = String(patch.notes).trim();
    if (patch.status !== undefined) {
      emp.status = patch.status;
      if (patch.status === "Payé") emp.lastPaidDate = new Date().toISOString().slice(0, 10);
    }
    notify("Salaire / Employé mis à jour");
  }

  function deleteEmployee(empId) {
    const idx = state.employees.findIndex((e) => e.id === empId);
    if (idx === -1) return;
    state.employees.splice(idx, 1);
    notify("Employé supprimé");
  }

  function addExpense(expData) {
    const exp = {
      id: "DEP-" + String(Date.now()).slice(-5),
      date: expData.date || new Date().toISOString().slice(0, 10),
      category: expData.category || "Achat tissu",
      label: String(expData.label || "").trim() || "Dépense atelier",
      amount: Math.max(0, Math.round(Number(expData.amount) || 0))
    };
    state.expenses.unshift(exp);
    notify("Nouvelle dépense atelier enregistrée");
    return exp;
  }

  function deleteExpense(expId) {
    const idx = state.expenses.findIndex((e) => e.id === expId);
    if (idx === -1) return;
    state.expenses.splice(idx, 1);
    notify("Dépense atelier supprimée");
  }

  function toggleOrderArchive(orderId) {
    const o = state.orders.find((x) => x.id === orderId);
    if (!o) return;
    o.archived = !o.archived;
    if (o.archived) o.status = "Livrée";
    notify("Statut d'archive commande mis à jour");
  }

  function updateSettings(patch) {
    if (!state.settings) state.settings = { adminEmail: DEFAULT_ADMIN_EMAIL, tomEmail: "", alertOnOrder: true, alertOnLowStock: true, adminSharePct: 30, adminShareBase: "net", cadRate: 440 };
    if (patch.adminEmail !== undefined) state.settings.adminEmail = String(patch.adminEmail || "").trim();
    if (patch.tomEmail !== undefined) state.settings.tomEmail = String(patch.tomEmail || "").trim();
    if (patch.alertOnOrder !== undefined) state.settings.alertOnOrder = Boolean(patch.alertOnOrder);
    if (patch.alertOnLowStock !== undefined) state.settings.alertOnLowStock = Boolean(patch.alertOnLowStock);
    if (patch.adminSharePct !== undefined) state.settings.adminSharePct = Math.min(100, Math.max(0, Number(patch.adminSharePct) || 0));
    if (patch.adminShareBase !== undefined) state.settings.adminShareBase = patch.adminShareBase === "revenue" ? "revenue" : "net";
    if (patch.cadRate !== undefined) state.settings.cadRate = Math.max(100, Number(patch.cadRate) || 440);
    notify();
  }

  function addSupplier(data) {
    const sup = {
      id: "SUP-" + String(Date.now()).slice(-4),
      name: String(data.name || "").trim() || "Nouveau Fournisseur",
      city: String(data.city || "").trim() || "Douala",
      phone: String(data.phone || "").trim(),
      fabrics: String(data.fabrics || "").trim(),
      pricePerMeter: Math.max(0, Math.round(Number(data.pricePerMeter) || 0)),
      leadTime: String(data.leadTime || "").trim() || "24 à 48h",
      notes: String(data.notes || "").trim()
    };
    state.suppliers.unshift(sup);
    notify("Nouveau fournisseur & prix tissu ajouté");
    return sup;
  }

  function updateSupplier(supId, patch) {
    const sup = (state.suppliers || []).find((s) => s.id === supId);
    if (!sup) return;
    if (patch.name !== undefined) sup.name = String(patch.name).trim();
    if (patch.city !== undefined) sup.city = String(patch.city).trim();
    if (patch.phone !== undefined) sup.phone = String(patch.phone).trim();
    if (patch.fabrics !== undefined) sup.fabrics = String(patch.fabrics).trim();
    if (patch.pricePerMeter !== undefined) sup.pricePerMeter = Math.max(0, Math.round(Number(patch.pricePerMeter) || 0));
    if (patch.leadTime !== undefined) sup.leadTime = String(patch.leadTime).trim();
    if (patch.notes !== undefined) sup.notes = String(patch.notes).trim();
    notify("Prix / contact fournisseur modifié");
  }

  function deleteSupplier(supId) {
    const idx = (state.suppliers || []).findIndex((s) => s.id === supId);
    if (idx === -1) return;
    state.suppliers.splice(idx, 1);
    notify("Fournisseur supprimé");
  }

  function importOrderIfMissing(raw) {
    if (!raw || typeof raw !== "object" || !raw.id) return null;
    const existing = state.orders.find((o) => o.id === raw.id);
    if (existing) return existing;
    const clean = {
      id: String(raw.id).slice(0, 32),
      date: String(raw.date || new Date().toISOString().slice(0, 10)).slice(0, 20),
      receiptTime: String(raw.receiptTime || "").slice(0, 16),
      status: D.ORDER_STATUSES.includes(raw.status) ? raw.status : "Reçue",
      customer: String(raw.customer || "Client Thom'Sport").slice(0, 120),
      phone: String(raw.phone || "").slice(0, 40),
      email: String(raw.email || "").slice(0, 120),
      profile: String(raw.profile || "Boutique").slice(0, 60),
      productId: String(raw.productId || ""),
      productName: String(raw.productName || "Article Thom'Sport").slice(0, 140),
      complexity: raw.complexity === "complex" ? "complex" : "simple",
      fabricName: String(raw.fabricName || "Standard").slice(0, 80),
      qty: Math.max(1, Math.min(100000, Math.round(Number(raw.qty) || 1))),
      color: String(raw.color || "").slice(0, 60),
      sizeNotes: String(raw.sizeNotes || "").slice(0, 240),
      paymentMethod: String(raw.paymentMethod || "MTN MoMo / Orange Money").slice(0, 60),
      deliveryLabel: String(raw.deliveryLabel || "").slice(0, 60),
      total: Math.max(0, Math.round(Number(raw.total) || 0)),
      notes: String(raw.notes || "").slice(0, 320),
      archived: false
    };
    state.orders.unshift(clean);
    notify();
    return clean;
  }

  function encodeReceiptPayload(order) {
    try {
      const compact = {
        i: order.id,
        d: order.date,
        h: order.receiptTime || "",
        c: order.customer,
        p: order.phone || "",
        e: order.email || "",
        n: order.productName,
        q: order.qty,
        t: order.total,
        f: order.fabricName || "",
        x: order.complexity === "complex" ? 1 : 0,
        m: order.paymentMethod || "",
        l: order.deliveryLabel || "",
        s: order.sizeNotes || "",
        o: order.notes || ""
      };
      const utf8 = unescape(encodeURIComponent(JSON.stringify(compact)));
      return btoa(utf8).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    } catch (_) {
      return "";
    }
  }

  function decodeReceiptPayload(token) {
    try {
      if (!token || token.length > 2500) return null;
      let b64 = token.replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      const jsonStr = decodeURIComponent(escape(atob(b64)));
      const k = JSON.parse(jsonStr);
      if (!k || !k.i) return null;
      return {
        id: k.i,
        date: k.d,
        receiptTime: k.h || "",
        customer: k.c,
        phone: k.p || "",
        email: k.e || "",
        productName: k.n,
        qty: k.q || 1,
        total: k.t || 0,
        fabricName: k.f || "",
        complexity: k.x === 1 ? "complex" : "simple",
        paymentMethod: k.m || "MTN MoMo / Orange Money",
        deliveryLabel: k.l || "",
        sizeNotes: k.s || "",
        notes: k.o || ""
      };
    } catch (_) {
      return null;
    }
  }

  function buildReceiptShareUrls(order) {
    const base = window.location.origin + window.location.pathname;
    const token = encodeReceiptPayload(order);
    if (!token) return { clientUrl: base + "#compte", tomSyncUrl: base + "#production", adminSyncUrl: base + "#admin" };
    return {
      clientUrl: `${base}?recu=${token}#compte`,
      tomSyncUrl: `${base}?import=${token}#production`,
      adminSyncUrl: `${base}?import=${token}#admin`
    };
  }

  function sendFreeEmailReceipt(order) {
    if (state.settings && state.settings.alertOnOrder === false) return Promise.resolve(false);
    const adminEmail = state.settings && state.settings.adminEmail;
    const tomEmail = state.settings && state.settings.tomEmail;
    const target = adminEmail || tomEmail || (order && order.email);
    if (!target || !target.includes("@")) return Promise.resolve(false);
    const urls = buildReceiptShareUrls(order);
    const ccList = [tomEmail, order.email].filter((m) => m && m.includes("@") && m !== target);
    const sharePct = Math.max(0, Math.min(100, Number(state.settings && state.settings.adminSharePct != null ? state.settings.adminSharePct : 30)));
    const cadRate = Math.max(1, Number(state.settings && state.settings.cadRate ? state.settings.cadRate : 440));
    const estAdminFcfa = Math.round((Number(order.total) || 0) * (sharePct / 100));
    const estAdminCad = (estAdminFcfa / cadRate).toFixed(2);
    const payload = {
      _subject: `Reçu Officiel Thom'Sport ${order.id} — ${order.customer} (${formatFCFA(order.total)})`,
      _template: "table",
      _captcha: "false",
      Reference: order.id,
      Date: `${order.date} ${order.receiptTime || ""}`.trim(),
      Client: order.customer,
      Telephone: order.phone || "—",
      Article: `${order.qty}x ${order.productName}`,
      Modele: order.complexity === "complex" ? "Modèle compliqué" : "Modèle simple",
      Tissu: order.fabricName || "Standard",
      Paiement: order.paymentMethod || "MTN MoMo / Orange Money",
      Delai: order.deliveryLabel || "Selon atelier",
      Total: formatFCFA(order.total),
      Part_Admin_Estimee: `${formatFCFA(estAdminFcfa)} (≈ ${estAdminCad} $ CAD à ${sharePct}%)`,
      Lien_Atelier_Tom: urls.tomSyncUrl,
      Lien_Admin_Letricia: urls.adminSyncUrl,
      Lien_Recu_Client: urls.clientUrl
    };
    if (ccList.length) payload._cc = ccList.join(",");
    return fetch(`https://formsubmit.co/ajax/${encodeURIComponent(target)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    }).then((r) => r.ok).catch(() => false);
  }

  function sendTestAlertEmail() {
    const adminEmail = state.settings && state.settings.adminEmail;
    const tomEmail = state.settings && state.settings.tomEmail;
    const target = adminEmail || tomEmail;
    if (!target || !target.includes("@")) return Promise.resolve(false);
    const payload = {
      _subject: "Test Alertes Thom'Sport COLLECTION — Configuration active",
      _template: "table",
      _captcha: "false",
      Message: "Vos alertes gratuites Thom'Sport COLLECTION sont bien reliées ! Vous recevrez désormais les reçus clients et alertes de stock tissu bas ici.",
      Date: new Date().toISOString().slice(0, 10),
      Espace_Admin: window.location.origin + window.location.pathname + "#admin",
      Atelier_Tom: window.location.origin + window.location.pathname + "#production"
    };
    if (tomEmail && tomEmail.includes("@") && tomEmail !== target) payload._cc = tomEmail;
    return fetch(`https://formsubmit.co/ajax/${encodeURIComponent(target)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    }).then((r) => r.ok).catch(() => false);
  }

  function sendLowStockAlertEmail() {
    const adminEmail = state.settings && state.settings.adminEmail;
    const tomEmail = state.settings && state.settings.tomEmail;
    const target = adminEmail || tomEmail;
    if (!target || !target.includes("@")) return Promise.resolve(false);
    const lowFabs = state.fabrics.filter((f) => f.metersAvailable <= f.minAlertMeters);
    const summary = lowFabs.length
      ? lowFabs.map((f) => `${f.name} : ${f.metersAvailable} m restants (seuil ${f.minAlertMeters} m)`).join(" | ")
      : "Aucun tissu sous le seuil critique.";
    const payload = {
      _subject: `Alerte Réassort Tissus Thom'Sport (${lowFabs.length} tissu(s) bas)`,
      _template: "table",
      _captcha: "false",
      Date: new Date().toISOString().slice(0, 10),
      Tissus_a_reapprovisionner: summary,
      Lien_Fournisseurs_Admin: window.location.origin + window.location.pathname + "#admin"
    };
    if (tomEmail && tomEmail.includes("@") && tomEmail !== target) payload._cc = tomEmail;
    return fetch(`https://formsubmit.co/ajax/${encodeURIComponent(target)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    }).then((r) => r.ok).catch(() => false);
  }

  function encodeWorkshopSnapshot() {
    try {
      const compact = {
        s: (state.suppliers || []).slice(0, 25).map((x) => ({
          i: x.id, n: x.name, c: x.city, p: x.phone, f: x.fabrics, m: x.pricePerMeter || 0, l: x.leadTime || "", o: x.notes || ""
        })),
        e: (state.employees || []).slice(0, 30).map((x) => ({
          i: x.id, n: x.name, r: x.role, p: x.phone || "", q: x.frequency, a: x.amount || 0, b: x.bonus || 0, v: x.advance || 0, y: x.payMethod || "Espèces", t: x.status || "En attente"
        })),
        d: (state.expenses || []).slice(0, 30).map((x) => ({
          i: x.id, dt: x.date, c: x.category, l: x.label, a: x.amount || 0
        }))
      };
      const utf8 = unescape(encodeURIComponent(JSON.stringify(compact)));
      return btoa(utf8).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    } catch (_) {
      return "";
    }
  }

  function decodeWorkshopSnapshot(token) {
    try {
      if (!token || token.length > 14000) return null;
      let b64 = token.replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      const jsonStr = decodeURIComponent(escape(atob(b64)));
      const k = JSON.parse(jsonStr);
      if (!k || typeof k !== "object") return null;
      return k;
    } catch (_) {
      return null;
    }
  }

  function importWorkshopSnapshot(k) {
    if (!k || typeof k !== "object") return { suppliers: 0, employees: 0, expenses: 0 };
    let supCount = 0;
    let empCount = 0;
    let expCount = 0;

    if (Array.isArray(k.s)) {
      k.s.forEach((x) => {
        if (!x || !x.i) return;
        const clean = {
          id: String(x.i).slice(0, 32),
          name: String(x.n || "Fournisseur").slice(0, 120),
          city: String(x.c || "Douala").slice(0, 80),
          phone: String(x.p || "").slice(0, 40),
          fabrics: String(x.f || "").slice(0, 180),
          pricePerMeter: Math.max(0, Math.round(Number(x.m) || 0)),
          leadTime: String(x.l || "").slice(0, 40),
          notes: String(x.o || "").slice(0, 200)
        };
        const idx = state.suppliers.findIndex((s) => s.id === clean.id);
        if (idx >= 0) state.suppliers[idx] = clean;
        else state.suppliers.unshift(clean);
        supCount++;
      });
    }

    if (Array.isArray(k.e)) {
      k.e.forEach((x) => {
        if (!x || !x.i) return;
        const clean = {
          id: String(x.i).slice(0, 32),
          name: String(x.n || "Employé").slice(0, 120),
          role: String(x.r || "Couturier / Couturière").slice(0, 80),
          phone: String(x.p || "").slice(0, 40),
          frequency: String(x.q || "Par semaine").slice(0, 40),
          amount: Math.max(0, Math.round(Number(x.a) || 0)),
          bonus: Math.max(0, Math.round(Number(x.b) || 0)),
          advance: Math.max(0, Math.round(Number(x.v) || 0)),
          payMethod: String(x.y || "Espèces").slice(0, 40),
          status: String(x.t || "En attente").slice(0, 40),
          lastPaidDate: "",
          notes: ""
        };
        const idx = state.employees.findIndex((e) => e.id === clean.id);
        if (idx >= 0) state.employees[idx] = { ...state.employees[idx], ...clean };
        else state.employees.push(clean);
        empCount++;
      });
    }

    if (Array.isArray(k.d)) {
      k.d.forEach((x) => {
        if (!x || !x.i) return;
        const clean = {
          id: String(x.i).slice(0, 32),
          date: String(x.dt || new Date().toISOString().slice(0, 10)).slice(0, 20),
          category: String(x.c || "Achat tissu").slice(0, 60),
          label: String(x.l || "Dépense atelier").slice(0, 180),
          amount: Math.max(0, Math.round(Number(x.a) || 0))
        };
        const idx = state.expenses.findIndex((d) => d.id === clean.id);
        if (idx >= 0) state.expenses[idx] = clean;
        else state.expenses.unshift(clean);
        expCount++;
      });
    }

    notify();
    return { suppliers: supCount, employees: empCount, expenses: expCount };
  }

  function sendWorkshopReportToAdmin(reason) {
    if (autoReportTimer) { clearTimeout(autoReportTimer); autoReportTimer = null; }
    const target = (state.settings && state.settings.adminEmail) || DEFAULT_ADMIN_EMAIL;
    if (!target || !target.includes("@")) return Promise.resolve(false);
    const rev = (state.orders || []).reduce((s, o) => s + (Number(o.total) || 0), 0);
    const payroll = (state.employees || []).reduce((s, e) => s + Math.max(0, (Number(e.amount) || 0) + (Number(e.bonus) || 0) - (Number(e.advance) || 0)), 0);
    const expTotal = (state.expenses || []).reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const net = rev - payroll - expTotal;

    const supSummary = (state.suppliers || []).length
      ? state.suppliers.map((s) => `${s.name} (${s.city}, ${s.phone || "—"}) : ${s.fabrics} — ${formatFCFA(s.pricePerMeter || 0)}/m`).join(" | ")
      : "Aucun fournisseur enregistré pour le moment.";

    const empSummary = (state.employees || []).length
      ? state.employees.map((e) => {
          const n = Math.max(0, (Number(e.amount) || 0) + (Number(e.bonus) || 0) - (Number(e.advance) || 0));
          return `${e.name} (${e.role}, ${e.frequency}) : ${formatFCFA(n)} [${e.status}]`;
        }).join(" | ")
      : "Aucun employé enregistré pour le moment.";

    const expSummary = (state.expenses || []).length
      ? state.expenses.slice(0, 20).map((x) => `${x.date} · ${x.category} · ${x.label} : -${formatFCFA(x.amount)}`).join(" | ")
      : "Aucune dépense atelier enregistrée.";

    const token = encodeWorkshopSnapshot();
    const base = window.location.origin + window.location.pathname;
    const syncUrl = token ? `${base}?sync=${token}#admin` : `${base}#admin`;
    const motif = reason || "Rapport envoyé manuellement par l'Atelier";

    const payload = {
      _subject: `Atelier Thom'Sport (${new Date().toISOString().slice(0, 10)}) — ${motif}`,
      _template: "table",
      _captcha: "false",
      Action_Atelier: motif,
      Date_Rapport: new Date().toISOString().slice(0, 10),
      Recettes_Commandes: formatFCFA(rev),
      Total_Salaires: formatFCFA(payroll),
      Total_Depenses_Atelier: formatFCFA(expTotal),
      Benefice_Net_Estime: formatFCFA(net),
      Fournisseurs_et_Prix_Metre: supSummary,
      Employes_et_Paie: empSummary,
      Depenses_Atelier: expSummary,
      Synchroniser_dans_mon_Admin_1_Clic: syncUrl
    };

    return fetch(`https://formsubmit.co/ajax/${encodeURIComponent(target)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    }).then((r) => r.ok).catch(() => false);
  }

  return {
    getState,
    subscribe,
    formatFCFA,
    getProductTotalStock,
    getStockStatus,
    getFabricById,
    getProductById,
    getMarkingById,
    computeUnitPrice,
    getBulkDiscount,
    setPriceMode,
    addToCart,
    updateCartQty,
    clearCart,
    setPromoCode,
    toggleWishlist,
    createOrder,
    updateOrderStatus,
    toggleOrderArchive,
    importOrderIfMissing,
    encodeReceiptPayload,
    decodeReceiptPayload,
    buildReceiptShareUrls,
    sendFreeEmailReceipt,
    sendTestAlertEmail,
    sendLowStockAlertEmail,
    encodeWorkshopSnapshot,
    decodeWorkshopSnapshot,
    importWorkshopSnapshot,
    sendWorkshopReportToAdmin,
    updateSettings,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    updateProductPrice,
    getDeliveryEstimate,
    updateProductDelivery,
    updateProductStock,
    updateProductImage,
    updateFabricStock,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    addExpense,
    deleteExpense,
    resetAllData,
    exportJSON,
    importJSON,
    verifyAccessCode,
    showToast
  };
})();
