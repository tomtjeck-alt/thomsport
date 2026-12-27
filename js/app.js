(function () {
  const S = window.THOMSPORT_STATE;
  const Storefront = window.THOMSPORT_STOREFRONT;
  const Admin = window.THOMSPORT_ADMIN;
  const Production = window.THOMSPORT_PRODUCTION;

  const PAGE_MAP = {
    "#accueil": "page-accueil",
    "#boutique": "page-boutique",
    "#tissus": "page-tissus",
    "#videos": "page-videos",
    "#atelier": "page-atelier",
    "#votre-modele": "page-votre-modele",
    "#modeles": "page-votre-modele",
    "#packs": "page-packs",
    "#avis": "page-avis",
    "#guide": "page-guide",
    "#comment-commander": "page-guide",
    "#compte": "page-compte",
    "#admin": "view-admin",
    "#production": "view-production"
  };

  function handleRoute() {
    const raw = (window.location.hash || "#accueil").toLowerCase();
    const route = PAGE_MAP[raw] ? raw : "#accueil";
    const targetId = PAGE_MAP[route];

    const mobileNav = document.getElementById("mobile-nav");
    if (mobileNav) mobileNav.hidden = true;

    if (targetId !== "page-guide" && Storefront && typeof Storefront.stopGuideAudio === "function") {
      Storefront.stopGuideAudio();
    }

    document.querySelectorAll(".page-view").forEach((section) => {
      section.hidden = section.id !== targetId;
    });

    if (route === "#admin") Admin.render();
    if (route === "#production") Production.render();

    document.querySelectorAll("#main-nav a").forEach((a) => {
      const linkRoute = "#" + a.getAttribute("data-route");
      const isMatch = linkRoute === route
        || (route === "#modeles" && linkRoute === "#votre-modele")
        || (route === "#comment-commander" && linkRoute === "#guide");
      a.classList.toggle("active", isMatch);
    });

    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function bindGlobalModals() {
    const cartDrawer = document.getElementById("cart-drawer");
    const wishDrawer = document.getElementById("wishlist-drawer");
    const prodModal = document.getElementById("product-modal");
    const searchModal = document.getElementById("search-modal");
    const fabricZoom = document.getElementById("fabric-zoom-modal");
    const receiptModal = document.getElementById("receipt-modal");
    const mobileNav = document.getElementById("mobile-nav");

    document.getElementById("open-cart-btn").addEventListener("click", () => { cartDrawer.hidden = false; });
    document.getElementById("close-cart-btn").addEventListener("click", () => { cartDrawer.hidden = true; });
    document.getElementById("open-wishlist-btn").addEventListener("click", () => { wishDrawer.hidden = false; });
    document.getElementById("close-wishlist-btn").addEventListener("click", () => { wishDrawer.hidden = true; });
    document.getElementById("close-product-modal").addEventListener("click", () => { prodModal.hidden = true; });
    document.getElementById("close-search-modal").addEventListener("click", () => { searchModal.hidden = true; });
    document.getElementById("close-fabric-zoom").addEventListener("click", () => { fabricZoom.hidden = true; });
    if (document.getElementById("close-receipt-modal") && receiptModal) {
      document.getElementById("close-receipt-modal").addEventListener("click", () => { receiptModal.hidden = true; });
    }

    document.getElementById("mobile-menu-btn").addEventListener("click", () => {
      mobileNav.hidden = !mobileNav.hidden;
    });

    const promoChip = document.getElementById("copy-promo-btn");
    if (promoChip) {
      promoChip.addEventListener("click", () => {
        S.setPromoCode("THOM15");
        if (navigator.clipboard) navigator.clipboard.writeText("THOM15").catch(() => {});
        S.showToast("Code promo THOM15 (-15%) activé dans votre panier !");
      });
    }

    [cartDrawer, wishDrawer, prodModal, searchModal, fabricZoom, receiptModal].filter(Boolean).forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.hidden = true;
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        cartDrawer.hidden = true;
        wishDrawer.hidden = true;
        prodModal.hidden = true;
        searchModal.hidden = true;
        fabricZoom.hidden = true;
        if (receiptModal) receiptModal.hidden = true;
      }
    });
  }

  function handleIncomingReceiptLink() {
    try {
      const params = new URLSearchParams(window.location.search);
      const syncToken = params.get("sync");
      if (syncToken) {
        const snap = S.decodeWorkshopSnapshot(syncToken);
        if (snap) {
          const res = S.importWorkshopSnapshot(snap);
          S.showToast(`Rapport de Tom synchronisé : ${res.suppliers} fournisseur(s), ${res.employees} employé(s), ${res.expenses} dépense(s) !`);
        }
        if (window.history && window.history.replaceState) {
          window.history.replaceState({}, "", window.location.pathname + window.location.hash);
        }
        return;
      }
      const importToken = params.get("import");
      const recuToken = params.get("recu");
      const token = importToken || recuToken;
      if (!token) return;
      const decoded = S.decodeReceiptPayload(token);
      if (!decoded) return;
      const saved = S.importOrderIfMissing(decoded);
      if (saved) {
        if (importToken) {
          S.showToast(`Reçu ${saved.id} (${saved.customer}) enregistré automatiquement !`);
        }
        Storefront.openOfficialReceiptModal(saved);
      }
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, "", window.location.pathname + window.location.hash);
      }
    } catch (_) {}
  }

  document.addEventListener("DOMContentLoaded", () => {
    Storefront.init();
    Admin.init();
    Production.init();
    bindGlobalModals();
    window.addEventListener("hashchange", handleRoute);
    handleRoute();
    handleIncomingReceiptLink();
  });
})();
