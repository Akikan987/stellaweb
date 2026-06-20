// =========================================================
//  Stella landing — interactions
// =========================================================
(function () {
  "use strict";

  // ---- Sticky header background on scroll ----
  const header = document.getElementById("siteHeader");
  const onScroll = () => {
    header.classList.toggle("scrolled", window.scrollY > 12);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // ---- Mobile nav toggle ----
  const toggle = document.getElementById("navToggle");
  const nav = document.getElementById("primaryNav");

  const closeNav = () => {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "メニューを開く");
  };

  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
  });

  // Close menu after tapping a link (mobile)
  nav.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", closeNav)
  );

  // Close on resize back to desktop
  window.addEventListener("resize", () => {
    if (window.innerWidth > 880) closeNav();
  });

  // ---- Reveal on scroll ----
  const revealEls = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    // Stagger items that share a parent grid for a nicer cascade
    revealEls.forEach((el, i) => {
      const within = Array.from(el.parentElement.children).indexOf(el);
      el.style.transitionDelay = Math.min(within, 6) * 70 + "ms";
      io.observe(el);
    });
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  // ---- Beta warning modal for store links ----
  const modal = document.getElementById("betaModal");
  const storeLinks = document.querySelectorAll(".js-store-link");

  if (modal && storeLinks.length) {
    const proceed = document.getElementById("betaModalProceed");
    const targetLabel = document.getElementById("betaModalTarget");
    const labels = { ios: "TestFlight（iOS ベータ版）", android: "Google Play（Android ベータ版）" };
    let lastTrigger = null;

    const openModal = (href, platform) => {
      proceed.href = href;
      targetLabel.textContent = labels[platform] || "アプリ";
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      // フォーカスを「進む」ボタンへ
      proceed.focus();
    };

    const closeModal = () => {
      modal.hidden = true;
      document.body.style.overflow = "";
      if (lastTrigger) lastTrigger.focus();
    };

    storeLinks.forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        lastTrigger = link;
        openModal(link.getAttribute("href"), link.dataset.platform);
      });
    });

    // 「進む」を押したら新規タブで開いてモーダルを閉じる
    proceed.addEventListener("click", () => {
      // href / target=_blank はマークアップ側で機能するため、閉じるだけ
      setTimeout(closeModal, 0);
    });

    // オーバーレイ / キャンセルボタンで閉じる
    modal.querySelectorAll("[data-modal-close]").forEach((el) => {
      el.addEventListener("click", closeModal);
    });

    // Esc で閉じる
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.hidden) closeModal();
    });
  }
})();
