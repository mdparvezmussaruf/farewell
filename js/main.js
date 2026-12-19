/* ============================================================
   A WINTER GOODBYE — Main Orchestrator
   Handles header scroll state, mobile navigation, scroll
   reveals (IntersectionObserver), parallax depth, and tab
   visibility optimization.
   ============================================================ */

(function () {
  "use strict";

  const header = document.getElementById("site-header");
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const mobileBtn = document.getElementById("mobile-menu-btn");
  const mobileNav = document.getElementById("mobile-nav");
  const heroImage = document.querySelector(".hero__image");
  const farewellImage = document.querySelector(".farewell__image");
  const farewellSection = document.getElementById("farewell");

  const prefersReduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ----------------------------------------------------------
     1. HEADER SCROLL GLASS STATE
     ---------------------------------------------------------- */
  function updateHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 40);
  }

  /* ----------------------------------------------------------
     2. MOBILE MENU DRAWER
     ---------------------------------------------------------- */
  function closeMobileNav() {
    if (!mobileNav || !mobileBtn) return;
    mobileNav.classList.remove("is-open");
    mobileBtn.setAttribute("aria-expanded", "false");
  }

  if (mobileBtn && mobileNav) {
    mobileBtn.addEventListener("click", function () {
      const open = mobileNav.classList.toggle("is-open");
      mobileBtn.setAttribute("aria-expanded", String(open));
    });

    mobileNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMobileNav);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMobileNav();
    });
  }

  /* ----------------------------------------------------------
     3. INTERSECTION OBSERVER — Scroll Reveals & Active Nav
     ---------------------------------------------------------- */
  const revealEls = document.querySelectorAll("[data-reveal]");

  if ("IntersectionObserver" in window && !prefersReduced) {
    const revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -48px 0px" }
    );

    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  const sections = ["cinema-sequence", "story", "memories", "farewell"]
    .map(function (id) {
      return document.getElementById(id);
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length > 0) {
    const navObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach(function (link) {
              const matches = link.getAttribute("href") === "#" + id;
              link.classList.toggle("is-active", matches);
            });
          }
        });
      },
      { threshold: 0.35 }
    );

    sections.forEach(function (sec) {
      navObserver.observe(sec);
    });
  }

  /* ----------------------------------------------------------
     4. SUBTLE PARALLAX DEPTH ON SCROLL
     ---------------------------------------------------------- */
  let ticking = false;

  function applyParallax() {
    ticking = false;
    if (prefersReduced) return;

    const scrollY = window.scrollY;
    const vh = window.innerHeight;

    if (heroImage && scrollY < vh * 1.2) {
      heroImage.style.transform =
        "translate3d(0, " + (scrollY * 0.18).toFixed(1) + "px, 0) scale(1.04)";
    }

    if (farewellImage && farewellSection) {
      const rect = farewellSection.getBoundingClientRect();
      if (rect.top < vh && rect.bottom > 0) {
        const progress = (rect.top - vh * 0.5) / vh;
        farewellImage.style.transform =
          "translate3d(0, " + (progress * -28).toFixed(1) + "px, 0) scale(1.06)";
      }
    }
  }

  window.addEventListener(
    "scroll",
    function () {
      updateHeader();
      if (!ticking) {
        window.requestAnimationFrame(applyParallax);
        ticking = true;
      }
    },
    { passive: true }
  );

  /* ----------------------------------------------------------
     5. PAUSE CSS ANIMATIONS WHEN TAB HIDDEN
     ---------------------------------------------------------- */
  document.addEventListener("visibilitychange", function () {
    document.body.classList.toggle("is-hidden", document.hidden);
  });

  updateHeader();
})();
