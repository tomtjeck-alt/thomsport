(function () {
  const S = window.THOMSPORT_STATE;
  const Storefront = window.THOMSPORT_STOREFRONT;
  const Admin = window.THOMSPORT_ADMIN;
  const Production = window.THOMSPORT_PRODUCTION;

  function handleRoute() {
    const hash = (window.location.hash || "#accueil").toLowerCase();
    const sf = document.getElementById("view-storefront");
    const ad = document.getElementById("view-admin");
    const pr = document.getElementById("view-production");
    const mobileNav = document.getElementById("mobile-nav");
    if (mobileNav) mobileNav.hidden = true;

    if (hash === "#admin") {
      sf.hidden = true;
      pr.hidden = true;
      ad.hidden = false;
      Admin.render();
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (hash === "#production") {
      sf.hidden = true;
      ad.hidden = true;
      pr.hidden = false;
      Production.render();
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      ad.hidden = true;
      pr.hidden = true;
      sf.hidden = false;
      const targetId = hash.replace(/^#/, "");
      if (targetId && targetId !== "accueil") {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }
    }

    document.querySelectorAll("#main-nav a").forEach((a) => {
      const route = "#" + a.getAttribute("data-route");
      a.classList.toggle("active", route === hash || (hash === "" && route === "#accueil"));
    });
  }

  function bindGlobalModals() {
    const cartDrawer = document.getElementById("cart-drawer");
    const wishDrawer = document.getElementById("wishlist-drawer");
    const prodModal = document.getElementById("product-modal");
    const searchModal = document.getElementById("search-modal");
    const mobileNav = document.getElementById("mobile-nav");

    document.getElementById("open-cart-btn").addEventListener("click", () => { cartDrawer.hidden = false; });
    document.getElementById("close-cart-btn").addEventListener("click", () => { cartDrawer.hidden = true; });
    document.getElementById("open-wishlist-btn").addEventListener("click", () => { wishDrawer.hidden = false; });
    document.getElementById("close-wishlist-btn").addEventListener("click", () => { wishDrawer.hidden = true; });
    document.getElementById("close-product-modal").addEventListener("click", () => { prodModal.hidden = true; });
    document.getElementById("close-search-modal").addEventListener("click", () => { searchModal.hidden = true; });

    document.getElementById("mobile-menu-btn").addEventListener("click", () => {
      mobileNav.hidden = !mobileNav.hidden;
    });

    const promoChip = document.getElementById("copy-promo-btn");
    if (promoChip) {
      promoChip.addEventListener("click", () => {
        S.setPromoCode("THOM15");
        if (navigator.clipboard) navigator.clipboard.writeText("THOM15").catch(() => {});
        S.showToast("Code promo THOM15 (-15%) copié et activé dans votre panier !");
      });
    }

    [cartDrawer, wishDrawer, prodModal, searchModal].forEach((backdrop) => {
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
