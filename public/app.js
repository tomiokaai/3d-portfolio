(function () {
  "use strict";

  const OWNER_EMAIL = "mirodil0601@gmail.com";
  const projects = {
    signal: {
      title: "The Last Signal",
      meta: "3D Game Development",
      summary: "An atmospheric first-person horror game focused on immersive environments and cinematic presentation.",
      challenge: "First-person gameplay, environmental storytelling, atmospheric lighting, immersive interface design, and mobile landscape controls.",
      outcome: "JavaScript, HTML5, CSS3, browser technologies",
      link: "https://github.com/tomiokaai/the-last-signal",
    },
    neon: {
      title: "Neon Survivor 3D",
      meta: "3D Game Development",
      summary: "A 3D survival game project exploring robot enemies, combat, quests, and real-time multiplayer.",
      challenge: "First-person gameplay, robot enemy systems, WebSocket multiplayer architecture, character selection, touch controls, and HUD systems.",
      outcome: "JavaScript, WebSocket, Node.js",
    },
    telegram: {
      title: "Personal Telegram AI",
      meta: "AI Integration",
      summary: "A personal Telegram assistant prototype integrating the Gemini API with a Node.js backend.",
      challenge: "Telegram client integration, Gemini API requests, environment configuration, and asynchronous response handling.",
      outcome: "Node.js, JavaScript, Gemini API, Telegram API",
    },
    prayer: {
      title: "Muslim Prayer Times App",
      meta: "Application Development",
      summary: "A prayer-time application project focused on reliable daily schedules and useful faith-related tools.",
      challenge: "Prayer schedule accuracy is the primary focus. Qibla direction, Hijri calendar, notifications, and Adhan features are planned or under development.",
      outcome: "JavaScript, mobile-oriented web development",
    },
  };

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Theme preference: storage may be unavailable in private or restricted contexts.
  const themeBtn = document.getElementById("theme-toggle");
  const root = document.documentElement;
  const storage = (() => {
    try {
      const key = "__portfolio_storage_test__";
      window.localStorage.setItem(key, "1");
      window.localStorage.removeItem(key);
      return window.localStorage;
    } catch (_) {
      return null;
    }
  })();
  const mediaQuery = typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;
  const storedTheme = storage ? storage.getItem("theme") : null;
  const initialTheme = storedTheme === "dark" || storedTheme === "light"
    ? storedTheme
    : (mediaQuery && mediaQuery.matches ? "dark" : "light");

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeBtn) {
      const dark = theme === "dark";
      themeBtn.textContent = dark ? "Light" : "Dark";
      themeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      themeBtn.setAttribute("aria-pressed", String(dark));
    }
  }

  applyTheme(initialTheme);
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const nextTheme = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      if (storage) {
        try { storage.setItem("theme", nextTheme); } catch (_) { /* Keep theme usable without persistence. */ }
      }
      applyTheme(nextTheme);
    });
  }

  // Project dialog with keyboard support and focus restoration.
  const modal = document.getElementById("project-modal");
  const modalTitle = document.getElementById("modal-title");
  const modalMeta = document.getElementById("modal-meta");
  const modalSummary = document.getElementById("modal-summary");
  const modalChallenge = document.getElementById("modal-challenge");
  const modalOutcome = document.getElementById("modal-outcome");
  let lastFocusedElement = null;

  function openProject(id, trigger) {
    const item = projects[id];
    if (!item || !modal) return;
    lastFocusedElement = trigger || document.activeElement;
    modalTitle.textContent = item.title;
    modalMeta.textContent = item.meta;
    modalSummary.textContent = item.summary;
    modalChallenge.textContent = item.challenge;
    modalOutcome.textContent = item.outcome;

    const existingLink = modal.querySelector(".modal-project-link");
    if (existingLink) existingLink.remove();
    if (item.link) {
      const link = document.createElement("a");
      link.className = "modal-project-link inline-link";
      link.href = item.link;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "View source on GitHub";
      modal.querySelector(".modal-panel").append(link);
    }

    modal.hidden = false;
    document.body.style.overflow = "hidden";
    const closeBtn = modal.querySelector(".modal-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = "";
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
    lastFocusedElement = null;
  }

  document.querySelectorAll(".open-project-btn").forEach((btn) => {
    btn.addEventListener("click", () => openProject(btn.getAttribute("data-project"), btn));
  });
  document.querySelectorAll("[data-close-modal]").forEach((el) => el.addEventListener("click", closeModal));

  document.addEventListener("keydown", (event) => {
    if (!modal || modal.hidden) return;
    if (event.key === "Escape") {
      closeModal();
      return;
    }
    if (event.key === "Tab") {
      const focusable = Array.from(modal.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  // This is an email-client handoff, not a server-backed contact endpoint.
  const form = document.getElementById("contact-form");
  const statusEl = document.getElementById("form-status");
  if (form && statusEl) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const name = form.elements.name.value.trim();
      const email = form.elements.email.value.trim();
      const message = form.elements.message.value.trim();
      if (!name || !email || !message) {
        statusEl.textContent = "Please complete all fields.";
        return;
      }

      const subject = encodeURIComponent(`Portfolio message from ${name}`);
      const body = encodeURIComponent(`${message}\n\n— ${name}\n${email}`);
      statusEl.textContent = "Opening your email app. If it does not open, email me directly.";
      window.location.href = `mailto:${OWNER_EMAIL}?subject=${subject}&body=${body}`;
    });
  }
})();
