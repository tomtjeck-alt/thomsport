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

    document.querySelectorAll(".page-view").forEach((section) => {
      section.hidden = section.id !== targetId;
    });

    if (route === "#admin") Admin.render();
    if (route === "#production") Production.render();

    document.querySelectorAll("#main-nav a").forEach((a) => {
      const linkRoute = "#" + a.getAttribute("data-route");
      const isMatch = linkRoute === route || (route === "#modeles" && linkRoute === "#votre-modele");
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
    const mobileNav = document.getElementById("mobile-nav");

    document.getElementById("open-cart-btn").addEventListener("click", () => { cartDrawer.hidden = false; });
    document.getElementById("close-cart-btn").addEventListener("click", () => { cartDrawer.hidden = true; });
    document.getElementById("open-wishlist-btn").addEventListener("click", () => { wishDrawer.hidden = false; });
    document.getElementById("close-wishlist-btn").addEventListener("click", () => { wishDrawer.hidden = true; });
    document.getElementById("close-product-modal").addEventListener("click", () => { prodModal.hidden = true; });
    document.getElementById("close-search-modal").addEventListener("click", () => { searchModal.hidden = true; });
    document.getElementById("close-fabric-zoom").addEventListener("click", () => { fabricZoom.hidden = true; });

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

    [cartDrawer, wishDrawer, prodModal, searchModal, fabricZoom].forEach((backdrop) => {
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
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    Storefront.init();
    Admin.init();
    Production.init();
    bindGlobalModals();
    window.addEventListener("hashchange", handleRoute);
    handleRoute();
  });
})();
