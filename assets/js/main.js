/* Kcreatevo — site interactions & enquiry form */
(function () {
  "use strict";

  var CFG = window.KCREATEVO_CONFIG || {};
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Header: scrolled state ---------- */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 10);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setMenu(!document.body.classList.contains("menu-open"));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("menu-open")) {
        setMenu(false);
        toggle.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 960) setMenu(false);
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            io.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    reveals.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 70 + "ms";
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- Pause / play floating animation ---------- */
  var motionBtn = document.querySelector(".motion-toggle");
  if (motionBtn) {
    var pauseSvg = motionBtn.querySelector("svg").outerHTML;
    var playSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 3 14 9-14 9V3z"/></svg>';
    motionBtn.addEventListener("click", function () {
      var paused = document.body.classList.toggle("paused");
      motionBtn.setAttribute("aria-pressed", String(paused));
      motionBtn.innerHTML = (paused ? playSvg : pauseSvg) + "<span>" + (paused ? "Play animation" : "Pause animation") + "</span>";
    });
  }

  /* ---------- Portfolio filter ---------- */
  var chips = document.querySelectorAll(".filter-bar .chip");
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      var f = chip.getAttribute("data-filter");
      chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c === chip)); });
      document.querySelectorAll("#work-grid [data-cat]").forEach(function (card) {
        card.hidden = !(f === "all" || card.getAttribute("data-cat") === f);
      });
    });
  });

  /* ---------- WhatsApp click events (for analytics, once configured) ---------- */
  document.addEventListener("click", function (e) {
    var a = e.target.closest('[data-track="whatsapp"]');
    if (a && typeof window.gtag === "function") window.gtag("event", "whatsapp_click", { page_path: location.pathname });
  });

  /* ==========================================================================
     Enquiry form  →  Google Apps Script  →  Google Sheet + email
     ========================================================================== */
  var SERVICES = [
    "Social media marketing", "Paid ads", "Creative design", "Branding", "Website design",
    "SEO & Google Business Profile", "Video & reels", "WhatsApp & email marketing", "Not sure yet",
  ];

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
    });
  }

  // Accepts "+91 98765-43210", "(044) 2345 6789", "098765 43210", "9876543210" …
  // Returns E.164-style "+919876543210" or null if invalid.
  function normalisePhone(raw) {
    var v = String(raw || "").trim();
    if (!/^[+\d\s().-]+$/.test(v)) return null;
    var plus = v.charAt(0) === "+";
    var d = v.replace(/\D/g, "");
    if (v.indexOf("00") === 0 && !plus) { d = d.slice(2); plus = true; }
    if (!plus) {
      if (d.length === 11 && d.charAt(0) === "0") d = d.slice(1);
      if (d.length === 10) d = "91" + d;
      else if (!(d.length === 12 && d.indexOf("91") === 0)) return null;
    }
    if (d.length < 8 || d.length > 15) return null;
    return "+" + d;
  }

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setError(field, on) {
    var wrap = field.closest(".field");
    if (!wrap) return;
    wrap.classList.toggle("has-error", on);
    field.setAttribute("aria-invalid", on ? "true" : "false");
  }

  function validate(form) {
    var ok = true, first = null;
    function check(name, valid) {
      var el = form.elements[name];
      setError(el, !valid);
      if (!valid) { ok = false; first = first || el; }
    }
    check("name", form.elements.name.value.trim().length > 0);
    check("business", form.elements.business.value.trim().length > 0);
    check("phone", !!normalisePhone(form.elements.phone.value));
    var em = form.elements.email.value.trim();
    check("email", em === "" || EMAIL_RE.test(em));
    check("service", SERVICES.indexOf(form.elements.service.value) !== -1);
    if (first) first.focus();
    return ok;
  }

  function prefillFromQuery(form) {
    var params = new URLSearchParams(location.search);
    var slug = params.get("service");
    if (slug) {
      var opt = form.querySelector('option[data-slug="' + slug.replace(/[^a-z-]/g, "") + '"]');
      if (opt) form.elements.service.value = opt.value;
    }
    var plan = (params.get("plan") || "").replace(/[^a-z]/g, "");
    if (plan && !form.elements.message.value) {
      form.elements.message.value = "I'm interested in the " + plan.charAt(0).toUpperCase() + plan.slice(1) + " package.";
      form.elements.message.dispatchEvent(new Event("input"));
    }
  }

  function initForm(form) {
    var card = form.closest(".form-card");
    var status = form.querySelector(".form-status");
    var btn = form.querySelector('button[type="submit"]');
    var label = btn.querySelector(".btn-label");
    var success = card.querySelector(".form-success");
    var body = card.querySelector(".form-body");
    var msg = form.elements.message;
    var count = form.querySelector(".char-count");
    var submissionId = null; // kept across retries so the server can de-duplicate
    var busy = false;

    prefillFromQuery(form);

    msg.addEventListener("input", function () {
      count.textContent = msg.value.length + " / " + msg.maxLength;
    });

    // Clear an error as soon as the user fixes it
    form.addEventListener("input", function (e) {
      var wrap = e.target.closest(".field");
      if (wrap && wrap.classList.contains("has-error")) {
        var n = e.target.name, v = e.target.value.trim(), fixed = false;
        if (n === "phone") fixed = !!normalisePhone(v);
        else if (n === "email") fixed = v === "" || EMAIL_RE.test(v);
        else if (n === "service") fixed = SERVICES.indexOf(e.target.value) !== -1;
        else fixed = v.length > 0;
        if (fixed) setError(e.target, false);
      }
      // Any edit after a failed attempt is a new submission
      if (e.target.name !== "website") status.classList.remove("is-visible");
    });
    form.addEventListener("change", function (e) {
      if (e.target.name === "service" && e.target.value) setError(e.target, false);
    });

    // Keep the floating WhatsApp button clear of form controls on small screens
    form.addEventListener("focusin", function () { document.body.classList.add("form-focus"); });
    form.addEventListener("focusout", function () { document.body.classList.remove("form-focus"); });

    function showError(html) {
      status.className = "form-status is-error is-visible";
      status.innerHTML = html;
    }

    function setBusy(on) {
      busy = on;
      btn.disabled = on;
      btn.classList.toggle("is-loading", on);
      label.textContent = on ? "Sending…" : "Send My Enquiry";
      form.setAttribute("aria-busy", String(on));
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      status.classList.remove("is-visible");
      if (!validate(form)) return;

      var url = CFG.APPS_SCRIPT_URL || "";
      var waLink = '<a href="' + (CFG.WHATSAPP_URL || "#") + '" target="_blank" rel="noopener">message us on WhatsApp</a>';
      if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(url)) {
        showError("Our enquiry form isn't connected yet. Please " + waLink + " or call +91 90876 68686. Your details are still in the form.");
        return;
      }

      submissionId = submissionId || uuid();
      var payload = {
        submissionId: submissionId,
        name: form.elements.name.value.trim(),
        business: form.elements.business.value.trim(),
        phone: normalisePhone(form.elements.phone.value),
        email: form.elements.email.value.trim(),
        service: form.elements.service.value,
        message: msg.value.trim().slice(0, 1000),
        sourcePage: location.pathname.split("/").pop() || "index.html",
        website: form.elements.website.value, // honeypot
        elapsedMs: Date.now() - startedAt,
      };

      setBusy(true);
      var ctrl = "AbortController" in window ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, CFG.REQUEST_TIMEOUT_MS || 20000);

      // text/plain avoids a CORS preflight, which Apps Script web apps don't support.
      fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined,
        redirect: "follow",
      })
        .then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json();
        })
        .then(function (res) {
          clearTimeout(timer);
          if (!res || !res.ok) {
            var err = new Error((res && res.error) || "Unknown error");
            err.server = res;
            throw err;
          }
          form.reset();
          count.textContent = "0 / " + msg.maxLength;
          submissionId = null;
          body.hidden = true;
          success.classList.add("is-visible");
          success.querySelector(".ref").textContent = "Reference: " + (res.id || payload.submissionId).slice(0, 8).toUpperCase();
          success.focus();
          if (typeof window.gtag === "function") window.gtag("event", "generate_lead", { form_id: form.id });
        })
        .catch(function (err) {
          clearTimeout(timer);
          var srv = err && err.server;
          if (srv && srv.field) {
            var el = form.elements[srv.field];
            if (el) { setError(el, true); el.focus(); }
            showError("Please check the highlighted field and try again.");
          } else if (srv && srv.code === "rate_limited") {
            showError("We've received several enquiries from this number in a short time. Please wait a few minutes, or " + waLink + ".");
          } else {
            showError("Sorry, we couldn't send your enquiry just now. Your details are still here, so please try again, or " + waLink + ".");
          }
        })
        .then(function () { setBusy(false); });
    });

    var startedAt = Date.now();
  }

  document.querySelectorAll(".enquiry-form").forEach(initForm);
})();
