/* Ladoo and Lights shared behavior: consent-gated analytics, navigation,
   inquiry dialog and forms, gallery and lightbox. No dependencies. */
(function () {
  'use strict';

  var GA_ID = 'G-NCG686845Z';
  var CONSENT_KEY = 'll_consent_3'; // "granted" | "denied". Renamed whenever the notice changes, so everyone sees the new one.

  /* ---------- Analytics with consent ---------- */
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;

  // Everything is denied until the visitor chooses. The Google script is not
  // requested at all unless they accept.
  gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied'
  });

  var gaLoaded = false;

  function readChoice() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }
  function saveChoice(value) {
    try { localStorage.setItem(CONSENT_KEY, value); } catch (e) { /* storage blocked */ }
  }
  function gpcOn() { return navigator.globalPrivacyControl === true; }

  function loadAnalytics() {
    window['ga-disable-' + GA_ID] = false;
    gtag('consent', 'update', { analytics_storage: 'granted' });
    if (gaLoaded) return;
    gaLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
  }

  function clearGaCookies() {
    var host = location.hostname;
    var parts = host.split('.');
    var domains = [host, '.' + host];
    if (parts.length > 2) domains.push('.' + parts.slice(-2).join('.'));
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name === '_ga' || name.indexOf('_ga_') === 0 || name === '_gid' || name.indexOf('_gat') === 0) {
        var expire = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
        document.cookie = expire;
        domains.forEach(function (d) { document.cookie = expire + '; domain=' + d; });
      }
    });
  }

  function stopAnalytics() {
    window['ga-disable-' + GA_ID] = true;
    gtag('consent', 'update', { analytics_storage: 'denied' });
    clearGaCookies();
  }

  var banner = null;

  function setBannerHeight() {
    if (!banner) return;
    document.documentElement.style.setProperty('--consent-h', banner.offsetHeight + 'px');
  }

  function hideBanner() {
    if (banner) { banner.remove(); banner = null; }
    document.body.classList.remove('has-consent');
    document.documentElement.style.removeProperty('--consent-h');
  }

  function choose(value) {
    saveChoice(value);
    if (value === 'granted') loadAnalytics(); else stopAnalytics();
    hideBanner();
  }

  function showBanner(takeFocus) {
    if (banner) { if (takeFocus) banner.querySelector('h2').focus(); return; }
    var current = readChoice();
    banner = document.createElement('div');
    banner.id = 'consent';
    banner.className = 'consent';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Cookie notice');
    banner.innerHTML =
      '<div class="wrap consent__inner">' +
        '<div>' +
          '<h2 tabindex="-1">Your privacy choices</h2>' +
          '<p>We use Google Analytics cookies to count visits. They stay off unless you accept. Our homepage also shows our Instagram posts to every visitor, and Instagram may set its own cookies whichever you choose. ' +
          (current ? 'Your current choice: ' + (current === 'granted' ? 'accepted' : 'declined') + '. ' : '') +
          'You can change your analytics choice at any time from "Cookie settings" in the footer. ' +
          '<a href="privacy.html#cookies">Read our Privacy Policy</a>.</p>' +
        '</div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn--light" data-consent="granted">Accept analytics</button>' +
          '<button type="button" class="btn btn--light" data-consent="denied">Decline analytics</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(banner);
    document.body.classList.add('has-consent');
    setBannerHeight();
    banner.addEventListener('click', function (e) {
      var b = e.target.closest('[data-consent]');
      if (b) choose(b.getAttribute('data-consent'));
    });
    if (takeFocus) banner.querySelector('h2').focus();
  }

  window.addEventListener('resize', setBannerHeight);

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-cookie-settings]')) { e.preventDefault(); showBanner(true); }
  });

  function initConsent() {
    var choice = readChoice();
    if (choice === 'granted') { loadAnalytics(); return; }
    if (choice === 'denied') { window['ga-disable-' + GA_ID] = true; return; }
    // No saved choice. Honor the Global Privacy Control signal as a decline.
    if (gpcOn()) { window['ga-disable-' + GA_ID] = true; return; }
    showBanner(false);
  }

  /* ---------- Instagram feed: loads for every visitor, as the cookie notice says. The linked
     photo stays in place until Instagram answers, so a blocked feed never leaves a gap. ---------- */
  function loadInstagram() {
    var box = document.querySelector('[data-instagram]');
    if (!box || box.querySelector('iframe')) return;
    var frame = document.createElement('iframe');
    frame.title = 'Instagram posts from ladooandlightsevents';
    frame.loading = 'lazy'; // Instagram is contacted only when the visitor scrolls near it
    frame.src = box.getAttribute('data-instagram');
    window.addEventListener('message', function (e) {
      if (e.origin !== 'https://www.instagram.com' || e.source !== frame.contentWindow) return;
      if (String(e.data).indexOf('MOUNTED') !== -1) box.classList.add('is-loaded');
    });
    box.appendChild(frame);
  }

  /* ---------- Mobile navigation ---------- */
  function initNav() {
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('site-nav');
    if (!toggle || !nav) return;
    function setOpen(open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) nav.setAttribute('data-open', 'true'); else nav.removeAttribute('data-open');
    }
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setOpen(false); toggle.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (toggle.getAttribute('aria-expanded') === 'true' && !e.target.closest('.site-header')) setOpen(false);
    });
    window.matchMedia('(min-width: 62rem)').addEventListener('change', function (m) { if (m.matches) setOpen(false); });
  }

  /* ---------- Forms (Formspree) ---------- */
  function initForms() {
    var today = new Date();
    var iso = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    document.querySelectorAll('input[type="date"][data-min-today]').forEach(function (i) { i.min = iso; });

    document.querySelectorAll('form[data-form]').forEach(function (form) {
      var status = form.querySelector('.form__status');
      var btn = form.querySelector('button[type="submit"]');
      var label = btn ? btn.textContent : '';
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
        status.className = 'form__status';
        status.textContent = '';
        fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
          .then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (data) { return { ok: res.ok, data: data }; });
          })
          .then(function (r) {
            if (r.ok) {
              form.reset();
              status.className = 'form__status form__status--ok';
              status.textContent = 'Thank you! We will be in touch soon.';
            } else {
              var msg = r.data && r.data.errors && r.data.errors.length
                ? r.data.errors.map(function (x) { return x.message; }).join(' ')
                : 'Something went wrong. Please email ladooandlights@gmail.com instead.';
              status.className = 'form__status form__status--err';
              status.textContent = msg;
            }
          })
          .catch(function () {
            status.className = 'form__status form__status--err';
            status.textContent = 'Something went wrong. Please email ladooandlights@gmail.com instead.';
          })
          .then(function () { if (btn) { btn.disabled = false; btn.textContent = label; } });
      });
    });
  }

  /* ---------- Inquiry dialog ---------- */
  function initInquiry() {
    var dlg = document.getElementById('inquiry');
    if (!dlg || typeof dlg.showModal !== 'function') return; // links fall back to the contact form page
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-open-inquiry]');
      if (!t) return;
      e.preventDefault();
      var type = t.getAttribute('data-event-type');
      var select = dlg.querySelector('select[name="event_type"]');
      if (select && type) select.value = type;
      // On touch screens start on the heading, so the keyboard does not cover the form.
      if (window.matchMedia('(pointer: coarse)').matches) {
        var title = dlg.querySelector('h2');
        dlg.querySelectorAll('[autofocus]').forEach(function (el) { el.removeAttribute('autofocus'); });
        title.setAttribute('tabindex', '-1');
        title.setAttribute('autofocus', '');
      }
      dlg.showModal();
    });
    dlg.querySelector('[data-close-inquiry]').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () {
      var s = dlg.querySelector('.form__status');
      if (s) { s.textContent = ''; s.className = 'form__status'; }
    });
  }

  /* ---------- Gallery and lightbox ---------- */
  var LABELS = { weddings: 'Weddings', receptions: 'Receptions', 'floral-mandaps': 'Floral mandaps', 'haldi-ceremonies': 'Haldi ceremonies', sangeet: 'Sangeet' };
  function titleCase(slug) {
    return LABELS[slug] || slug.replace(/-/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }

  // Gallery categories, in the order they appear in the menu.
  var CATEGORY_NAMES = {
    'weddings': 'Weddings and Receptions',
    'home-functions': 'Home Functions',
    'pujas': 'Pujas',
    'stages-and-backdrops': 'Stages and Backdrops',
    'garlands': 'Garlands',
    'tables-and-welcome': 'Tables and Welcome Displays',
    'outdoor-events': 'Outdoor Events',
    'cultural-events': 'Cultural Events',
    'birthdays-and-graduations': 'Birthdays and Graduations'
  };

  function initGallery() {
    var grid = document.getElementById('autoGalleryGrid');
    if (!grid) return;
    var PAGE = 32;
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.break-inside-avoid'));
    var count = document.getElementById('gallery-count');
    var moreWrap = document.getElementById('gallery-more');
    var moreBtn = document.getElementById('gallery-more-btn');
    var empty = document.getElementById('gallery-empty');
    var filterBox = document.getElementById('gallery-filter');
    var filter = 'all';
    var shown = PAGE;
    var matches = cards.slice();

    function cats(card) { return (card.getAttribute('data-category') || '').trim().split(/\s+/).filter(Boolean); }

    cards.forEach(function (card, i) {
      var img = card.querySelector('img');
      card.setAttribute('role', 'button');
      card.tabIndex = 0;
      if (img) {
        if (!img.alt || img.alt === 'Ladoo and Lights event decor') img.alt = 'Event decor photo ' + (i + 1);
        card.setAttribute('aria-label', 'View larger: ' + img.alt);
        img.decoding = 'async';
        if (i > 5) img.loading = 'lazy';
        if (!img.getAttribute('width')) img.addEventListener('load', function () { layout(); });
        img.addEventListener('error', function () {
          if (!img.dataset.fallbackTried && img.dataset.fallback) { img.dataset.fallbackTried = '1'; img.src = img.dataset.fallback; }
          else { card.setAttribute('data-broken', '1'); render(false); }
        });
      }
    });

    /* Masonry with fixed positions: each photo is placed once in the shortest
       column, so loading more only adds below and nothing already seen moves. */
    var gridWidth = 0;
    function layout() {
      gridWidth = grid.clientWidth;
      if (!gridWidth) return;
      var gap = gridWidth < 600 ? 8 : 14;
      var cols = Math.max(2, Math.round(gridWidth / 300));
      var w = (gridWidth - gap * (cols - 1)) / cols;
      var heights = [];
      for (var k = 0; k < cols; k++) heights.push(0);
      matches.slice(0, shown).forEach(function (c) {
        var img = c.querySelector('img');
        var iw = Number(img.getAttribute('width')) || img.naturalWidth || 4;
        var ih = Number(img.getAttribute('height')) || img.naturalHeight || 3;
        var col = heights.indexOf(Math.min.apply(null, heights));
        var h = Math.round(w * ih / iw);
        c.style.width = w + 'px';
        c.style.height = h + 'px';
        c.style.left = col * (w + gap) + 'px';
        c.style.top = heights[col] + 'px';
        heights[col] += h + gap;
      });
      grid.style.height = Math.max.apply(null, heights) + 'px';
    }
    grid.classList.add('is-masonry');
    if ('ResizeObserver' in window) new ResizeObserver(function () { if (grid.clientWidth !== gridWidth) layout(); }).observe(grid);

    function render(focusFirstNew) {
      matches = cards.filter(function (c) {
        if (c.getAttribute('data-broken')) return false;
        return filter === 'all' || cats(c).indexOf(filter) !== -1;
      });
      var page = matches.slice(0, shown);
      cards.forEach(function (c) { c.classList.toggle('hidden', page.indexOf(c) === -1); });
      layout();
      if (count) count.textContent = matches.length ? page.length + ' of ' + matches.length + ' photos' : '';
      if (empty) empty.classList.toggle('hidden', matches.length > 0);
      if (moreWrap) moreWrap.classList.toggle('hidden', page.length >= matches.length);
      // Move keyboard focus to the first new photo without scrolling the page.
      if (focusFirstNew && matches[shown - PAGE]) matches[shown - PAGE].focus({ preventScroll: true });
    }

    // The category menu only appears when photos are actually tagged with categories.
    var tags = {};
    cards.forEach(function (c) { cats(c).forEach(function (t) { if (t !== 'all') tags[t] = (tags[t] || 0) + 1; }); });
    // A filter is only worth showing once it holds a few photos.
    var known = Object.keys(CATEGORY_NAMES);
    var tagList = known.concat(Object.keys(tags).filter(function (t) { return known.indexOf(t) === -1; }))
      .filter(function (t) { return tags[t] >= 3; });
    if (filterBox && tagList.length) {
      var toggle = filterBox.querySelector('.filter__toggle');
      var menu = filterBox.querySelector('.filter__menu');
      var list = menu.querySelector('ul');
      var openMenu = function (open) {
        menu.hidden = !open;
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      ['all'].concat(tagList).forEach(function (t) {
        var name = t === 'all' ? 'All photos' : CATEGORY_NAMES[t] || titleCase(t);
        var li = document.createElement('li');
        var b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = '<span></span> <span class="filter__n"></span>';
        b.firstChild.textContent = name;
        b.lastChild.textContent = t === 'all' ? cards.length : tags[t];
        b.setAttribute('aria-pressed', t === 'all' ? 'true' : 'false');
        b.addEventListener('click', function () {
          filter = t; shown = PAGE;
          list.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          filterBox.querySelector('.filter__current').textContent = name;
          openMenu(false);
          toggle.focus({ preventScroll: true });
          render(false);
        });
        li.appendChild(b);
        list.appendChild(li);
      });
      toggle.addEventListener('click', function () { openMenu(menu.hidden); });
      filterBox.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !menu.hidden) { openMenu(false); toggle.focus(); }
      });
      filterBox.addEventListener('focusout', function (e) {
        if (e.relatedTarget && !filterBox.contains(e.relatedTarget)) openMenu(false);
      });
      document.addEventListener('click', function (e) { if (!filterBox.contains(e.target)) openMenu(false); });
      filterBox.classList.remove('hidden');
    }

    if (moreBtn) moreBtn.addEventListener('click', function () { shown += PAGE; render(true); });
    render(false);

    var openPhoto = createLightbox(function () { return matches.slice(0, shown); });
    grid.addEventListener('click', function (e) {
      var card = e.target.closest('.break-inside-avoid');
      if (card && grid.contains(card)) openPhoto(card);
    });
    grid.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var card = e.target.closest('.break-inside-avoid');
      if (card && card === e.target) { e.preventDefault(); openPhoto(card); }
    });
  }

  /* Full screen viewer. getList returns the elements (each holding an img) to page through. */
  function createLightbox(getList) {
    var lb = document.getElementById('lightbox');
    if (!lb || typeof lb.showModal !== 'function') return function () {};
    var lbImg = lb.querySelector('img');
    var lbCap = lb.querySelector('.lightbox__caption');
    var index = 0;
    function show(i) {
      var list = getList();
      if (!list.length) return;
      index = (i + list.length) % list.length;
      var img = list[index].querySelector('img');
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt;
      lbCap.textContent = 'Photo ' + (index + 1) + ' of ' + list.length;
    }
    lb.querySelector('[data-lb-close]').addEventListener('click', function () { lb.close(); });
    lb.querySelector('[data-lb-prev]').addEventListener('click', function () { show(index - 1); });
    lb.querySelector('[data-lb-next]').addEventListener('click', function () { show(index + 1); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
    });
    onSwipe(lb, function (dir) { show(index + dir); });
    lb.addEventListener('close', function () { lbImg.removeAttribute('src'); });
    return function (el) { show(getList().indexOf(el)); lb.showModal(); };
  }

  function onSwipe(el, fn) {
    var x = null, y = null;
    el.addEventListener('touchstart', function (e) { x = e.changedTouches[0].clientX; y = e.changedTouches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (x === null) return;
      var dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
      x = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) fn(dx < 0 ? 1 : -1);
    });
  }

  function initFeatured() {
    var box = document.getElementById('featured-photos');
    if (!box) return;
    var tiles = Array.prototype.slice.call(box.querySelectorAll('[data-photo]'));
    var open = createLightbox(function () { return tiles; });
    tiles.forEach(function (t) { t.addEventListener('click', function () { open(t); }); });
  }

  /* ---------- Homepage slideshow ---------- */
  function initSlideshow() {
    var root = document.getElementById('slideshow');
    if (!root) return;
    var DELAY = 5000, SPEED = 1000;
    var slides = Array.prototype.slice.call(root.querySelectorAll('.slide'));
    var controls = root.querySelector('.slides__controls');
    var now = root.querySelector('[data-slide-now]');
    var pauseBtn = root.querySelector('[data-slide-pause]');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var paused = still, held = false, busy = false, current = 0, timer = null;

    function load(i) {
      var img = slides[i].querySelector('img');
      if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
      return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
    }
    function schedule() {
      clearTimeout(timer);
      if (!paused && !held && !document.hidden) timer = setTimeout(function () { go(1); }, DELAY);
    }
    function go(dir) {
      if (busy) return;
      busy = true;
      clearTimeout(timer);
      var target = (current + dir + slides.length) % slides.length;
      load(target).then(function () {
        var from = slides[current], to = slides[target];
        var ms = still ? 0 : SPEED;
        to.style.transition = 'none';
        to.style.transform = 'translateX(' + (dir * 100) + '%)';
        to.classList.add('is-active');
        to.removeAttribute('aria-hidden');
        from.setAttribute('aria-hidden', 'true');
        void to.offsetWidth; // commit the starting position before animating
        from.style.transition = to.style.transition = 'transform ' + ms + 'ms cubic-bezier(.65, 0, .2, 1)';
        from.style.transform = 'translateX(' + (dir * -100) + '%)';
        to.style.transform = 'translateX(0)';
        current = target;
        now.textContent = target + 1;
        setTimeout(function () {
          from.classList.remove('is-active');
          busy = false;
          load((current + 1) % slides.length);
          schedule();
        }, ms + 30);
      });
    }
    function setPaused(v) { paused = v; pauseBtn.textContent = v ? 'Play' : 'Pause'; pauseBtn.setAttribute('aria-label', v ? 'Play slideshow' : 'Pause slideshow'); schedule(); }

    controls.hidden = false;
    root.querySelector('[data-slide-prev]').addEventListener('click', function () { go(-1); });
    root.querySelector('[data-slide-next]').addEventListener('click', function () { go(1); });
    pauseBtn.addEventListener('click', function () { setPaused(!paused); });
    // Hold while someone is using the controls with a keyboard.
    root.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) { held = true; schedule(); } });
    root.addEventListener('focusout', function () { held = false; schedule(); });
    document.addEventListener('visibilitychange', schedule);
    onSwipe(root, go);
    setPaused(paused);
    if (document.readyState === 'complete') load(1); else window.addEventListener('load', function () { load(1); });
  }

  /* ---------- Scroll reveals and counting stats ---------- */
  function initMotion() {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var items = [];
    document.querySelectorAll('.reveal').forEach(function (el) { items.push(el); });
    document.querySelectorAll('.reveal-group').forEach(function (g) {
      Array.prototype.forEach.call(g.children, function (el, i) { el.style.setProperty('--d', Math.min(i, 5) * 0.08 + 's'); items.push(el); });
    });
    function finish(el) { el.classList.remove('will-reveal', 'is-in'); el.style.removeProperty('--d'); }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        en.target.classList.add('is-in');
        setTimeout(finish, 1500, en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) {
      // Leave anything already on screen alone so it never flickers.
      if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
      el.classList.add('will-reveal');
      io.observe(el);
    });
    // Keyboard focus must never land on something still hidden.
    document.addEventListener('focusin', function (e) {
      var el = e.target.closest('.will-reveal');
      if (el) finish(el);
    });
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var end = Number(el.getAttribute('data-count')), start = null;
      function step(t) {
        if (start === null) start = t;
        var p = Math.min((t - start) / 1100, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + '+';
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn();
  }
  ready(function () {
    initNav();
    initForms();
    initInquiry();
    initGallery();
    initFeatured();
    initSlideshow();
    loadInstagram();
    initConsent();
    initMotion();
  });
})();
