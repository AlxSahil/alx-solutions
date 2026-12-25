/* ==========================================================================
   ALX Digital Solutions — Site motion
   Requires (loaded before this file): gsap, ScrollTrigger, SplitText, Lenis.
   Every effect is progressive: if a library is missing or the visitor prefers
   reduced motion, content is shown statically and the basic UI still works.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var hasSplit = hasGsap && !!window.SplitText;
  var motion = root.classList.contains("js-motion") && hasGsap && !reduceMotion;
  var desktop = window.matchMedia("(min-width: 992px)");
  var lenis = null;

  if (!motion) root.classList.remove("js-motion");

  /* ------------------------------------------------------------------ UI */
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  // Year
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Mobile drawer
  var drawer = $(".m-drawer");
  var burger = $(".m-burger");
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
    burger && burger.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.classList.toggle("is-locked", open);
    if (lenis) open ? lenis.stop() : lenis.start();
    if (open) { var c = $(".m-drawer__close", drawer); c && c.focus(); }
    else if (burger) burger.focus();
  }
  burger && burger.addEventListener("click", function () { setDrawer(true); });
  $$("[data-drawer-close]").forEach(function (el) { el.addEventListener("click", function () { setDrawer(false); }); });
  $$(".m-drawer__nav a").forEach(function (a) { a.addEventListener("click", function () { setDrawer(false); }); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && drawer && drawer.classList.contains("is-open")) setDrawer(false);
  });

  // Keep the keyboard inside an open menu or video player
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Tab") return;
    var box = $(".m-lightbox.is-open") || $(".m-drawer.is-open");
    if (!box) return;
    var f = $$("a[href],button,video", box).filter(function (x) { return x.getClientRects().length && getComputedStyle(x).visibility !== "hidden"; });
    if (!f.length) return;
    var a = document.activeElement, first = f[0], last = f[f.length - 1];
    if (!box.contains(a)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last && last.tagName !== "VIDEO") { e.preventDefault(); first.focus(); }
  });

  // Accordion (one open at a time)
  $$(".m-acc__btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var item = btn.closest(".m-acc__item");
      var open = !item.classList.contains("is-open");
      $$(".m-acc__item.is-open", item.parentNode).forEach(function (o) {
        o.classList.remove("is-open");
        $(".m-acc__btn", o).setAttribute("aria-expanded", "false");
      });
      item.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (hasGsap) setTimeout(function () { ScrollTrigger.refresh(); }, 520);
    });
  });

  // Header: shrink after scrolling, hide on the way down, show on the way up
  var header = $(".m-header");
  var totop = $(".m-totop");
  var ring = totop && $(".m-totop__ring circle", totop);
  var lastY = 0;
  function onScroll(y) {
    if (header) {
      header.classList.toggle("is-scrolled", y > 60);
      var dy = y - lastY;
      if (y < 400 || (drawer && drawer.classList.contains("is-open"))) header.classList.remove("is-hidden");
      else if (dy > 4) header.classList.add("is-hidden");
      else if (dy < -4) header.classList.remove("is-hidden");
    }
    if (totop) {
      totop.classList.toggle("is-visible", y > 600);
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (ring && max > 0) ring.style.strokeDashoffset = String(163.4 * (1 - Math.min(y / max, 1)));
    }
    lastY = y;
  }
  totop && totop.addEventListener("click", function () {
    if (lenis) lenis.scrollTo(0, { duration: 1.6 });
    else window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });

  // Counters (plain JS so they work even without GSAP)
  function runCounter(el) {
    if (el.dataset.done) return;
    el.dataset.done = "1";
    var target = parseFloat(el.dataset.count);
    if (!motion) { el.textContent = target; return; }
    var dur = parseInt(el.dataset.speed || "1800", 10), start = null;
    function tick(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      el.textContent = Math.floor(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick); else el.textContent = target;
    }
    requestAnimationFrame(tick);
  }
  var counters = $$("[data-count]");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { runCounter(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.4 });
    counters.forEach(function (c) { io.observe(c); });
  } else counters.forEach(runCounter);

  // Portfolio filters: buttons[data-filter] toggle cards[data-category] in .m-pgrid
  var filterBtns = $$("[data-filter]");
  var pcards = $$(".m-pgrid > [data-category]");
  var pcount = $("[data-pcount]");
  function applyFilter(key, animate) {
    var shown = [];
    filterBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.filter === key ? "true" : "false"); });
    pcards.forEach(function (c) {
      var match = key === "all" || (" " + c.dataset.category + " ").indexOf(" " + key + " ") > -1;
      c.hidden = !match;
      if (match) shown.push(c);
    });
    if (pcount) pcount.textContent = "Showing " + shown.length + " of " + pcards.length + " projects";
    if (animate && motion) {
      gsap.fromTo(shown.slice(0, 12), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.05, ease: "power3.out", overwrite: true });
      gsap.set(shown.slice(12), { opacity: 1, y: 0 });
      ScrollTrigger.refresh();
    }
  }
  if (filterBtns.length && pcards.length) {
    filterBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        applyFilter(b.dataset.filter, true);
        if (history.replaceState) history.replaceState(null, "", b.dataset.filter === "all" ? location.pathname : "#" + b.dataset.filter);
      });
    });
    var fromHash = function () {
      var h = location.hash.slice(1);
      return filterBtns.some(function (b) { return b.dataset.filter === h; }) ? h : "all";
    };
    applyFilter(fromHash(), false);
    window.addEventListener("hashchange", function () { applyFilter(fromHash(), true); });
  }

  // Video lightbox: any [data-video] opens the MP4 in an overlay player
  var videoTriggers = $$("[data-video]");
  var lb = null, lastFocus = null;
  function closeVideo() {
    if (!lb || !lb.classList.contains("is-open")) return;
    var v = $("video", lb); v.pause(); v.removeAttribute("src"); v.load();
    lb.classList.remove("is-open"); lb.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
    if (lenis) lenis.start();
    lastFocus && lastFocus.focus();
  }
  if (videoTriggers.length) {
    lb = document.createElement("div");
    lb.className = "m-lightbox"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-hidden", "true"); lb.setAttribute("aria-label", "Video player");
    lb.innerHTML = '<p class="m-lightbox__title"></p><button class="m-lightbox__close" type="button" aria-label="Close video">✕</button><video controls playsinline preload="none"></video>';
    document.body.appendChild(lb);
    $(".m-lightbox__close", lb).addEventListener("click", closeVideo);
    lb.addEventListener("click", function (e) { if (e.target === lb) closeVideo(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeVideo(); });
    videoTriggers.forEach(function (t) {
      t.addEventListener("click", function (e) {
        e.preventDefault();
        lastFocus = t;
        var v = $("video", lb);
        $(".m-lightbox__title", lb).textContent = t.dataset.title || "";
        v.src = t.dataset.video;
        lb.classList.add("is-open"); lb.setAttribute("aria-hidden", "false");
        document.body.classList.add("is-locked");
        if (lenis) lenis.stop();
        var tries = 0, close = $(".m-lightbox__close", lb);
        (function grab() { // the overlay fades in, so try until the button accepts focus
          if (!lb.classList.contains("is-open")) return;
          close.focus();
          if (document.activeElement !== close && tries++ < 20) setTimeout(grab, 50);
        })();
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      });
    });
  }

  // WhatsApp enquiry form: builds the message and opens WhatsApp; nothing is stored or sent silently
  $$("[data-wa-form]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = $(".m-form__status", form);
      var name = (form.elements.name.value || "").trim();
      var msg = (form.elements.message.value || "").trim();
      var service = form.elements.service ? form.elements.service.value : "";
      if (!name || !msg) {
        if (status) status.textContent = "Please add your name and a few words about the project.";
        (!name ? form.elements.name : form.elements.message).focus();
        return;
      }
      var text = "Hello ALX, my name is " + name + "." + (service ? "\nService: " + service : "") + "\n\n" + msg;
      var url = "https://wa.me/" + (form.dataset.waForm || "923136269547") + "?text=" + encodeURIComponent(text);
      var link = document.createElement("a");
      link.href = url; link.target = "_blank"; link.rel = "noopener";
      link.textContent = "Open WhatsApp";
      if (status) {
        status.textContent = "Your message is ready. If WhatsApp did not open, use this link: ";
        status.appendChild(link);
      } else { link.hidden = true; document.body.appendChild(link); }
      link.click();
    });
  });

  if (!motion) {
    var loader = $(".m-loader"); loader && loader.remove();
    window.addEventListener("scroll", function () { onScroll(window.scrollY); }, { passive: true });
    onScroll(window.scrollY);
    return;
  }

  /* -------------------------------------------------------------- MOTION */
  gsap.registerPlugin(ScrollTrigger);
  if (hasSplit) gsap.registerPlugin(SplitText);
  var mm = gsap.matchMedia();

  // Smooth scroll (Lenis) driven by GSAP's ticker so ScrollTrigger stays in sync
  if (window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true,
      syncTouch: true, syncTouchLerp: 0.09, touchInertiaMultiplier: 28 });  // smooth on phones and tablets too
    lenis.on("scroll", function (e) { ScrollTrigger.update(); onScroll(e.scroll); });
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        var id = a.getAttribute("href");
        if (id.length < 2) return;
        var t = document.querySelector(id);
        if (!t) return;
        e.preventDefault();
        lenis.scrollTo(t, { offset: -20, duration: 1.4 });
        t.setAttribute("tabindex", "-1"); t.focus({ preventScroll: true });
      });
    });
  } else {
    window.addEventListener("scroll", function () { onScroll(window.scrollY); }, { passive: true });
  }

  // Helper: split text safely (falls back to doing nothing)
  function sayOnce(el, text) {
    if (/^H[1-6]$/.test(el.tagName)) return; // headings may carry a label, paragraphs may not
    el.removeAttribute("aria-label");
    var sr = document.createElement("span"); sr.className = "alx-sr"; sr.textContent = text;
    el.insertBefore(sr, el.firstChild);
  }
  function split(el, type) {
    if (!hasSplit) return null;
    // Lines and words stay readable to screen readers; single letters are hidden and the sentence is given once.
    var chars = type.indexOf("chars") > -1, said = el.textContent.replace(/\s+/g, " ").trim();
    var s = SplitText.create(el, { type: type, aria: chars ? "auto" : "none", wordsClass: "m-sw", charsClass: "m-sc", linesClass: "m-sl" });
    if (chars) sayOnce(el, said);
    return s;
  }

  /* 1. Letters fade in from the left with blur (CSS transition, staggered) */
  function lettersFade() {
    $$(".m-letters").forEach(function (el) {
      var step = parseFloat(el.dataset.step || "0.06"), i = 0;
      var nodes = Array.prototype.slice.call(el.childNodes);
      el.textContent = "";
      nodes.forEach(function (node) {
        if (node.nodeType === 1 && node.tagName === "BR") { el.appendChild(document.createElement("br")); return; }
        var isAccent = node.nodeType === 1;
        var text = node.textContent;
        text.split(/(\s+)/).forEach(function (chunk) {
          if (!chunk) return;
          if (/^\s+$/.test(chunk)) { el.appendChild(document.createTextNode(" ")); i++; return; }
          var w = document.createElement("span");
          w.className = "m-word" + (isAccent ? " " + node.className : "");
          Array.prototype.forEach.call(chunk, function (ch) {
            var c = document.createElement("span");
            c.className = "m-char"; c.textContent = ch;
            c.style.setProperty("--d", (i++ * step).toFixed(2) + "s");
            w.appendChild(c);
          });
          el.appendChild(w);
        });
      });
      el.setAttribute("aria-label", el.textContent);
      ScrollTrigger.create({ trigger: el, start: "top 88%", once: true, onEnter: function () { el.classList.add("is-visible"); } });
    });
  }

  /* 2. Paragraph lines "ink fill" scrubbed with scroll */
  function inkFill() {
    $$(".m-fill").forEach(function (el) {
      var s = split(el, "lines");
      if (!s) return;
      var light = el.classList.contains("m-fill--light");
      s.lines.forEach(function (line) {
        line.classList.add("m-fill-line");
        if (light) line.classList.add("m-fill-line--light");
        gsap.fromTo(line, { backgroundPositionX: "100%" }, {
          backgroundPositionX: "0%", ease: "none",
          scrollTrigger: { trigger: line, scrub: 1, start: "top 90%", end: "bottom 55%" }
        });
      });
    });
  }

  /* 3. 3D flip-up characters, staggered from the centre */
  function flipChars() {
    $$(".m-flip").forEach(function (el) {
      var s = split(el, "words,chars");
      if (!s) return;
      gsap.set(el, { perspective: 1000 });
      gsap.set(s.chars, { opacity: 0, rotateX: -80, transformOrigin: "center center -10px" });
      gsap.to(s.chars, {
        opacity: 1, rotateX: 0, duration: window.innerWidth <= 768 ? 0.5 : 1, ease: "power3.out",
        stagger: { each: 0.04, from: "center" },
        scrollTrigger: { trigger: el, start: "top 82%" }
      });
    });
  }

  /* 4. Words rise in out of a blur */
  function blurWords() {
    $$(".m-blur").forEach(function (el) {
      var s = split(el, "words");
      if (!s) return;
      gsap.from(s.words, {
        y: 20, filter: "blur(6px)", opacity: 0, duration: 0.8, stagger: 0.03, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 90%", once: true }
      });
    });
  }

  /* 5. Generic fades */
  function fades() {
    $$(".m-fade").forEach(function (el) {
      var dir = el.dataset.dir || "up", off = parseInt(el.dataset.offset || "50", 10);
      var vars = { opacity: 0, duration: 1.1, delay: parseFloat(el.dataset.delay || "0"), ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 88%" } };
      if (dir === "up") vars.y = off; else if (dir === "down") vars.y = -off;
      else if (dir === "left") vars.x = -off; else if (dir === "right") vars.x = off;
      gsap.from(el, vars);
    });
    $$("[data-stagger]").forEach(function (group) {
      gsap.fromTo(group.children, { y: 60, opacity: 0, transition: "none" }, {
        y: 0, opacity: 1, clearProps: "transform,transition", duration: 1, ease: "power3.out", stagger: 0.15,
        scrollTrigger: { trigger: group, start: "top 85%" }
      });
    });
  }

  /* 6. Image reveal: frame opens with a clip, picture settles from 1.3x */
  function imageReveals() {
    $$(".m-reveal").forEach(function (wrap) {
      var img = wrap.querySelector("img");
      var tl = gsap.timeline({ scrollTrigger: { trigger: wrap, start: "top 85%" } });
      tl.fromTo(wrap, { clipPath: "inset(12% 12% 12% 12% round 10px)" },
        { clipPath: "inset(0% 0% 0% 0% round 10px)", duration: 1.2, ease: "power3.out" });
      if (img) tl.fromTo(img, { scale: 1.3 }, { scale: 1, duration: 1.4, ease: "power2.out" }, 0);
    });
    mm.add("(min-width: 992px)", function () {
      $$(".m-parallax").forEach(function (wrap) {
        var img = wrap.querySelector("img");
        if (img) gsap.fromTo(img, { yPercent: -8 }, { yPercent: 8, ease: "none", scrollTrigger: { trigger: wrap, scrub: true } });
      });
    });
  }

  /* 7. Service cards slide in from the right while scrolling (desktop) */
  function services() {
    mm.add("(min-width: 992px)", function () {
      var cards = $$(".m-service");
      if (!cards.length) return;
      gsap.from(cards, {
        x: "60%", opacity: 0, stagger: 0.3, ease: "power2.out",
        scrollTrigger: { trigger: ".m-services__list", start: "top 95%", end: "bottom 70%", scrub: 2 }
      });
    });
  }

  /* 8. Footer giant word: slides in, then each letter stretches and settles */
  function footerBig() {
    var big = $(".m-footer__big");
    if (!big) return;
    var tl = gsap.timeline({ scrollTrigger: { trigger: big, start: "top 95%", once: true } });
    tl.from(big, { x: 300, opacity: 0, duration: 1.2, ease: "power4.out" })
      .fromTo(big.children, { scaleY: 1 }, { scaleY: 1.4, duration: 0.35, yoyo: true, repeat: 1, stagger: 0.12, ease: "power2.out" }, "-=0.3");
  }

  /* 8b. Portfolio cards rise in batches as they scroll into view */
  function cardBatches() {
    var cards = $$(".m-pcard");
    if (!cards.length) return;
    gsap.set(cards.filter(function (c) { return !c.hidden; }), { opacity: 0, y: 50 });
    ScrollTrigger.batch(cards, {
      start: "top 92%", once: true,
      onEnter: function (batch) { gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, stagger: 0.1, ease: "power3.out", overwrite: true }); }
    });
  }

  /* 9. Hero entrance — runs after the preloader lifts */
  function heroIntro() {
    var tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    var title = $(".m-hero__title") || $(".m-page-head__title");
    // Only animate elements that exist on this page (avoids GSAP "target not found" noise)
    var from = function (sel, vars, at) { if (document.querySelector(sel)) tl.from(sel, vars, at); return api; };
    var api = { from: from };
    // Arabic (RTL) letters must stay joined, so never split RTL titles into characters
    if (title && hasSplit && document.documentElement.dir !== "rtl") {
      var s = split(title, "words,chars");
      gsap.set(s.chars, { scaleY: 0, opacity: 0, transformOrigin: "top center" });
      s.words.forEach(function (w, i) {
        tl.to(w.querySelectorAll(".m-sc"), { scaleY: 1, opacity: 1, duration: 1, stagger: 0.05 }, i * 0.25);
      });
    } else if (title) tl.from(title, { y: 80, opacity: 0, duration: 1 });
    api.from(".m-hero__avatars img", { x: -80, opacity: 0, duration: 0.8, stagger: 0.15 }, 0.1)
      .from(".m-hero__customer-info", { x: -60, opacity: 0, duration: 0.8 }, 0.4)
      .from(".m-hero__quick", { x: 150, opacity: 0, duration: 1 }, 0.2)
      .from(".m-hero__list a", { x: 150, opacity: 0, duration: 1.2, stagger: 0.15 }, 0.5)
      .from(".m-hero__social", { opacity: 0, duration: 1 }, 0.8)
      .from(".m-hero__banner", { clipPath: "inset(18% 6% 0% 6%)", duration: 1.5, ease: "power4.out" }, 0.4)
      .from(".m-hero__badge", { scale: 0, rotate: -90, duration: 1, ease: "back.out(1.6)" }, 1.1)
      // Inner page header
      .from(".m-page-head__crumbs > *", { y: 20, opacity: 0, duration: 0.6, stagger: 0.08 }, 0)
      .from(".m-page-head__row > *", { y: 40, opacity: 0, duration: 1, stagger: 0.15 }, 0.5)
      .from(".m-page-head__star", { scale: 0, opacity: 0, duration: 1.4 }, 0.3);
    return tl;
  }

  /* 10. Custom cursor + "View" bubble */
  function cursor() {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var dot = $(".m-cursor"), bubble = $(".m-cursor-text");
    if (!dot || !bubble) return;
    var xDot = gsap.quickTo(dot, "x", { duration: 0.25, ease: "power3" }),
        yDot = gsap.quickTo(dot, "y", { duration: 0.25, ease: "power3" }),
        xB = gsap.quickTo(bubble, "left", { duration: 0.5, ease: "power3" }),
        yB = gsap.quickTo(bubble, "top", { duration: 0.5, ease: "power3" });
    var seen = false;
    window.addEventListener("mousemove", function (e) { if (!seen) { seen = true; gsap.set(dot, { x: e.clientX, y: e.clientY }); dot.classList.remove("is-hidden"); } xDot(e.clientX); yDot(e.clientY); xB(e.clientX); yB(e.clientY); }, { passive: true });
    document.addEventListener("mouseleave", function () { dot.classList.add("is-hidden"); });
    document.addEventListener("mouseenter", function () { dot.classList.remove("is-hidden"); });
    $$("a, button").forEach(function (el) {
      if (el.closest("[data-cursor]")) return;
      el.addEventListener("mouseenter", function () { dot.classList.add("is-hover"); });
      el.addEventListener("mouseleave", function () { dot.classList.remove("is-hover"); });
    });
    $$("[data-cursor]").forEach(function (el) {
      el.addEventListener("mouseenter", function () {
        bubble.firstChild.textContent = el.dataset.cursor;
        bubble.classList.add("is-active"); dot.classList.add("is-hidden");
      });
      el.addEventListener("mouseleave", function () { bubble.classList.remove("is-active"); dot.classList.remove("is-hidden"); });
    });
  }

  /* 11. Preloader: brand letters pulse, curtain curves and lifts */
  function preloader(done) {
    var loader = $(".m-loader");
    if (!loader) { done(); return; }
    var path = $("path", loader);
    var curve = "M0 502S175 272 500 272s500 230 500 230V0H0Z";
    var flat = "M0 2S175 1 500 1s500 1 500 1V0H0Z";
    var api3d = null, lifted = false;
    function lift(hold) {
      if (lifted) return; lifted = true;
      var tl = gsap.timeline({ onComplete: function () { loader.remove(); if (api3d) api3d.destroy(); } });
      tl.to(".m-loader__word, .m-loader__3d", { delay: hold, y: -100, opacity: 0, duration: 0.6, ease: "power2.in" })
        .to(path, { attr: { d: curve }, duration: 0.5, ease: "power2.in" })
        .to(path, { attr: { d: flat }, duration: 0.5, ease: "power2.out" })
        .add(done, "-=0.55")
        .to(loader, { y: -1500, duration: 0.01 });
    }
    var logo3d = window.alxLogo3D;                 // set by the inline starter when WebGL is available
    if (logo3d && logo3d.then) {
      logo3d.then(function (api) { api3d = api; if (!loader.isConnected) api.destroy(); else lift(0.9); },
                  function () { lift(0.2); });
      // slow connection: open the page with the letters; once the 3D logo is playing, let it finish
      setTimeout(function () { if (!loader.classList.contains("is-3d")) lift(0.1); }, 4000);
      setTimeout(function () { lift(0.1); }, 13000);
    } else {
      lift(0.4);
    }
  }

  function init() {
    lettersFade();
    inkFill();
    flipChars();
    blurWords();
    fades();
    imageReveals();
    services();
    footerBig();
    cardBatches();
    cursor();
    var hero = heroIntro().pause();
    preloader(function () {
      hero.play();
      if (lenis) lenis.start();
      ScrollTrigger.refresh();
    });
  }

  // Wait for web fonts so line splitting measures the final type
  var started = false;
  function start() { if (started) return; started = true; init(); }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(start);
    setTimeout(start, 2500);
  } else start();

  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();

// Share links use the address the page is actually served from.
document.querySelectorAll('[data-share]').forEach(function (a) { a.href = a.getAttribute('href').replace('__PAGE__', encodeURIComponent(location.href.split('#')[0])); });
