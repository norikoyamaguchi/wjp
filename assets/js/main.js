(function () {
  "use strict";

  var CONTENT_URL = "content/content.json";
  var SLIDE_DIR = "slideshow/";
  var SLIDE_PREFIX = "slide-";
  var SLIDE_EXTS = ["jpg"];
  var SLIDE_MAX = 40;
  var SLIDE_INTERVAL = 7000;

  var root = document.documentElement;
  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mobileQuery = window.matchMedia ? window.matchMedia("(max-width: 899px)") : { matches: false };

  var content = { ui: {}, sections: [], socials: [], captions: {} };
  var state = { slides: [], index: 0, timer: null, userPaused: reducedMotion, busy: false, started: false };
  var el = {};

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }

  function make(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      });
    }
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function ui(key, fallback) {
    return (content.ui && content.ui[key]) || fallback || "";
  }

  function pad(n) { return n < 10 ? "0" + n : String(n); }

  function textOf(item) {
    if (item && typeof item === "object") return { text: item.text || "", lang: item.lang || null };
    return { text: item || "", lang: null };
  }

  function renderMail() {
    var c = content.contact || {};
    if (!c.user || !c.domain) return;
    var address = c.user + "@" + c.domain;
    el.mail.textContent = address;
    el.mail.setAttribute("href", "mailto:" + address);
  }

  function renderSocials() {
    el.socials.textContent = "";
    (content.socials || []).forEach(function (s) {
      if (s.hidden) return;
      var li = make("li");
      var inner = s.url
        ? make("a", { href: s.url, target: "_blank", rel: "noopener me" })
        : make("span", { "aria-disabled": "true" });
      if (s.icon) {
        var glyph = make("span", { class: "socials__icon", "aria-hidden": "true" });
        var url = "url(\"" + String(s.icon).replace(/"/g, "%22") + "\")";
        glyph.style.webkitMaskImage = url;
        glyph.style.maskImage = url;
        inner.appendChild(glyph);
        inner.appendChild(make("span", { class: "sr-only" }, s.label));
        inner.setAttribute("title", s.label);
        inner.classList.add("is-icon");
      } else {
        inner.textContent = s.label;
      }
      li.appendChild(inner);
      el.socials.appendChild(li);
    });
  }

  function hasContent(s) {
    if (s.type === "text") return Array.isArray(s.body) && s.body.length > 0;
    return Array.isArray(s.groups) && s.groups.some(function (g) { return g.items && g.items.length; });
  }

  function renderSections() {
    var navList = $("ul", el.nav);
    el.content.textContent = "";
    navList.textContent = "";
    (content.sections || []).filter(hasContent).forEach(function (s) {
      var section = make("section", { id: s.id, class: "section", "aria-labelledby": s.id + "-title" });
      section.appendChild(make("h2", { id: s.id + "-title", class: "section__title" }, s.title));
      if (s.type === "text") {
        var wrap = make("div", { class: "statement" });
        s.body.forEach(function (p) { wrap.appendChild(make("p", null, p)); });
        section.appendChild(wrap);
      } else {
        s.groups.forEach(function (g) {
          if (!g.items || !g.items.length) return;
          var group = make("div", { class: "group" });
          group.appendChild(make("h3", { class: "group__year" }, g.year));
          var ul = make("ul", { class: "group__items" });
          g.items.forEach(function (item) {
            var t = textOf(item);
            ul.appendChild(make("li", t.lang ? { lang: t.lang } : null, t.text));
          });
          group.appendChild(ul);
          section.appendChild(group);
        });
      }
      el.content.appendChild(section);
      var li = make("li");
      li.appendChild(make("a", { href: "#" + s.id }, s.title));
      navList.appendChild(li);
    });
    el.nav.hidden = !navList.children.length;
  }

  function renderCaption() {
    var file = state.slides[state.index];
    var cap = (file && content.captions && content.captions[file]) || {};
    el.caption.textContent = "";
    var title = cap.exhibition || "";
    var year = cap.year ? String(cap.year) : "";
    if (title || year) {
      var line = make("span", { class: "caption__title" });
      if (title) line.appendChild(make("span", null, title));
      if (title && year) line.appendChild(document.createTextNode(ui("separator", ", ")));
      if (year) line.appendChild(make("span", { class: "caption__year" }, year));
      el.caption.appendChild(line);
    }
    if (cap.photographer) {
      var credit = make("span", { class: "caption__credit" }, ui("photo", "Photo") + ui("colon", ": "));
      credit.appendChild(make("span", cap.photographer_lang ? { lang: cap.photographer_lang } : null, cap.photographer));
      el.caption.appendChild(credit);
    }
    el.counter.textContent = state.slides.length > 1 ? pad(state.index + 1) + " / " + pad(state.slides.length) : "";
  }

  function exists(url) {
    return fetch(url, { method: "HEAD", cache: "no-cache" })
      .then(function (r) { return r.ok; })
      .catch(function () { return false; });
  }

  function findSlide(n) {
    var i = 0;
    function next() {
      if (i >= SLIDE_EXTS.length) return Promise.resolve(null);
      var name = SLIDE_PREFIX + pad(n) + "." + SLIDE_EXTS[i++];
      return exists(SLIDE_DIR + name).then(function (ok) { return ok ? name : next(); });
    }
    return next();
  }

  function discoverSlides() {
    var found = [];
    function step(n) {
      if (n > SLIDE_MAX) return Promise.resolve(found);
      return findSlide(n).then(function (name) {
        if (!name) return found;
        found.push(name);
        return step(n + 1);
      });
    }
    return step(1);
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(src); };
      img.onerror = function () { reject(src); };
      img.src = src;
    });
  }

  function activeImg() { return el.imgs[0].classList.contains("is-active") ? el.imgs[0] : el.imgs[1]; }
  function idleImg() { return el.imgs[0].classList.contains("is-active") ? el.imgs[1] : el.imgs[0]; }

  function show(index) {
    if (state.busy || !state.slides.length) return Promise.resolve();
    state.busy = true;
    var next = idleImg();
    var current = activeImg();
    next.src = SLIDE_DIR + state.slides[index];
    var ready = next.decode ? next.decode() : loadImage(next.src);
    return ready.catch(function () { }).then(function () {
      next.classList.add("is-active");
      current.classList.remove("is-active");
      state.index = index;
      renderCaption();
      state.busy = false;
      var upcoming = state.slides[(index + 1) % state.slides.length];
      if (upcoming && state.slides.length > 1) loadImage(SLIDE_DIR + upcoming).catch(function () { });
    });
  }

  function running() {
    return state.slides.length > 1 && !state.userPaused && !document.hidden;
  }

  function schedule() {
    window.clearTimeout(state.timer);
    if (!running()) return;
    state.timer = window.setTimeout(function () {
      show((state.index + 1) % state.slides.length).then(schedule);
    }, SLIDE_INTERVAL);
  }

  function updateToggle() {
    var label = state.userPaused ? ui("play", "Play slideshow") : ui("pause", "Pause slideshow");
    el.toggle.setAttribute("aria-pressed", String(state.userPaused));
    el.toggle.setAttribute("title", label);
    $(".sr-only", el.toggle).textContent = label;
  }

  function startSlideshow() {
    if (state.started || state.slides.length < 2) return;
    state.started = true;
    el.toggle.hidden = false;
    updateToggle();
    renderCaption();
    loadImage(SLIDE_DIR + state.slides[1]).catch(function () { });
    el.toggle.addEventListener("click", function () {
      state.userPaused = !state.userPaused;
      updateToggle();
      if (state.userPaused) window.clearTimeout(state.timer);
      else show((state.index + 1) % state.slides.length).then(schedule);
    });
    document.addEventListener("visibilitychange", schedule);
    schedule();
  }

  function initSlides() {
    var first = el.imgs[0].getAttribute("src");
    if (first) state.slides = [first.split("/").pop()];
    discoverSlides().then(function (list) {
      if (list.length) state.slides = list;
      if (!first && list.length) {
        el.imgs[0].src = SLIDE_DIR + list[0];
        el.imgs[0].classList.add("is-active");
      }
      renderCaption();
      startSlideshow();
    });
  }

  function stickyHeight() {
    var mast = mobileQuery.matches ? 0 : el.masthead.offsetHeight;
    var nav = el.nav.hidden ? 0 : el.nav.offsetHeight;
    return mast + nav;
  }

  function measure() {
    root.style.setProperty("--mast-h", (mobileQuery.matches ? 0 : el.masthead.offsetHeight) + "px");
    root.style.setProperty("--sticky-h", stickyHeight() + "px");
  }

  function setCurrent(id) {
    Array.prototype.forEach.call(el.nav.querySelectorAll("a"), function (a) {
      if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  function checkBottom() {
    var doc = document.documentElement;
    if (window.innerHeight + window.pageYOffset >= doc.scrollHeight - 4) {
      var all = el.content.querySelectorAll(".section");
      if (all.length) setCurrent(all[all.length - 1].id);
    }
  }

  var sectionObserver = null;

  function observeSections() {
    if (sectionObserver) sectionObserver.disconnect();
    if (!("IntersectionObserver" in window)) return;
    var sections = el.content.querySelectorAll(".section");
    var visible = {};
    sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
      for (var i = 0; i < sections.length; i++) {
        if (visible[sections[i].id]) { setCurrent(sections[i].id); break; }
      }
    }, { rootMargin: "-" + (stickyHeight() + 1) + "px 0px -55% 0px", threshold: 0 });
    Array.prototype.forEach.call(sections, function (sec) { sectionObserver.observe(sec); });
  }

  function initLayout() {
    measure();
    window.addEventListener("scroll", checkBottom, { passive: true });
    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(measure);
      ro.observe(el.masthead);
      ro.observe(el.nav);
    } else {
      window.addEventListener("resize", measure);
    }
    var onMedia = function () { measure(); observeSections(); };
    if (mobileQuery.addEventListener) mobileQuery.addEventListener("change", onMedia);
    else if (mobileQuery.addListener) mobileQuery.addListener(onMedia);
  }

  function init() {
    el.imgs = document.querySelectorAll(".stage__img");
    el.caption = $(".caption");
    el.counter = $(".counter");
    el.toggle = $(".toggle");
    el.mail = $(".mail");
    el.socials = $(".socials");
    el.nav = $(".sections-nav");
    el.masthead = $(".masthead");
    el.content = $("#content");

    initLayout();

    fetch(CONTENT_URL, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        content = data || content;
        renderMail();
        renderSocials();
        renderSections();
        measure();
        observeSections();
        if (window.location.hash) {
          var target = document.getElementById(window.location.hash.slice(1));
          if (target) target.scrollIntoView();
        }
      })
      .catch(function () { })
      .then(initSlides);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
