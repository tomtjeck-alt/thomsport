window.THOMSPORT_STATE = (function () {
  const STORAGE_KEY = "thomsport_collection_v6";
  const D = window.THOMSPORT_DATA;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createDefaultState() {
    return {
      products: clone(D.INITIAL_PRODUCTS),
      fabrics: clone(D.INITIAL_FABRICS),
      orders: clone(D.INITIAL_ORDERS),
      employees: clone(D.INITIAL_EMPLOYEES || []),
      expenses: [],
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
      return {
        products: Array.isArray(parsed.products) && parsed.products.length ? parsed.products : def.products,
        fabrics: Array.isArray(parsed.fabrics) && parsed.fabrics.length ? parsed.fabrics : def.fabrics,
        orders: Array.isArray(parsed.orders) ? parsed.orders : def.orders,
        employees: Array.isArray(parsed.employees) ? parsed.employees : def.employees,
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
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

  function notify() {
    save();
    listeners.forEach((fn) => fn(state));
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
    const nextNum = 104 + state.orders.length + 1;
    const order = {
      id: "CMD-2026-" + nextNum,
      date: new Date().toISOString().slice(0, 10),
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
    notify();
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
      return { min: 7, max: 10, label: "7 à 10 jours ouvrés", note: "Série entreprise / club (50 à 99 pcs) · Douala & Yaoundé coursier (+24–48h régions)." };
    }
    if (qty >= 10) {
      return { min: 4, max: 7, label: "4 à 7 jours ouvrés", note: "Petite série équipe / PME (10 à 49 pcs) · Douala & Yaoundé (+24–48h régions)." };
    }

    let min = base.min;
    let max = base.max;
    if (isComplex) { min += 1; max += 1; }
    if (hasHeavyMark) { max += 1; }

    return {
      min,
      max,
      label: min === max ? `${min} jours ouvrés` : `${min} à ${max} jours ouvrés`,
      note: "Fabrication & contrôle atelier · Livraison coursier Douala/Yaoundé (+24h–48h autres régions)."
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
    notify();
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
    notify();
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
    notify();
  }

  function deleteEmployee(empId) {
    const idx = state.employees.findIndex((e) => e.id === empId);
    if (idx === -1) return;
    state.employees.splice(idx, 1);
    notify();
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
    notify();
    return exp;
  }

  function deleteExpense(expId) {
    const idx = state.expenses.findIndex((e) => e.id === expId);
    if (idx === -1) return;
    state.expenses.splice(idx, 1);
    notify();
  }

  function toggleOrderArchive(orderId) {
    const o = state.orders.find((x) => x.id === orderId);
    if (!o) return;
    o.archived = !o.archived;
    if (o.archived) o.status = "Livrée";
    notify();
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
