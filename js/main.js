/* PatilWebsmith - site behaviour (plain JavaScript) */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- mobile menu ---- */
  var menu = $('.mobile-menu');
  function setMenu(open) {
    if (!menu) return;
    menu.classList.toggle('open', open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  $$('[data-menu-open]').forEach(function (b) { b.addEventListener('click', function () { setMenu(true); }); });
  $$('[data-menu-close]').forEach(function (b) { b.addEventListener('click', function () { setMenu(false); }); });
  if (menu) $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  /* ---- desktop dropdowns (hover via CSS, click/Escape for keyboard + touch) ---- */
  function closeDropdowns() {
    $$('.has-dd.open').forEach(function (d) {
      d.classList.remove('open');
      var b = $('button', d); if (b) b.setAttribute('aria-expanded', 'false');
    });
  }
  $$('.has-dd > button').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var p = btn.parentElement, willOpen = !p.classList.contains('open');
      closeDropdowns();
      p.classList.toggle('open', willOpen);
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.has-dd')) closeDropdowns(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeDropdowns(); setMenu(false); } });

  /* ---- hero video: pause if the visitor prefers reduced motion ---- */
  var video = $('.hero-video');
  if (video && reduce) { try { video.pause(); } catch (e) {} }

  /* ---- scroll reveal ---- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); rio.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -60px 0px', threshold: 0.05 });
    reveals.forEach(function (el) { rio.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---- 3D tilt cards ---- */
  if (!reduce) {
    $$('.tilt').forEach(function (el) {
      var max = el.classList.contains('framed') ? 5 : 9;
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.classList.add('moving');
        el.style.setProperty('--ry', ((x - 0.5) * 2 * max) + 'deg');
        el.style.setProperty('--rx', (-(y - 0.5) * 2 * max) + 'deg');
        el.style.setProperty('--gx', (x * 100) + '%');
        el.style.setProperty('--gy', (y * 100) + '%');
      });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('moving');
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---- process: 3D rotating ring ---- */
  var ring = $('.ring');
  if (ring) {
    var cards = $$('.ring-card'), details = $$('.detail'), chips = $$('.chip');
    var N = cards.length, turn = 0, paused = false;
    var idx = function () { return ((turn % N) + N) % N; };
    var render = function () {
      var i = idx();
      cards.forEach(function (c, k) {
        var d = (((k - i) % N) + N) % N;
        if (d > N / 2) d -= N; /* -2..2 : distance from the front card */
        var ad = Math.abs(d);
        c.style.setProperty('--d', d);
        c.style.setProperty('--ad', ad);
        c.style.setProperty('--o', ad === 0 ? 1 : ad === 1 ? 0.8 : 0);
        c.style.pointerEvents = ad > 1 ? 'none' : '';
        c.style.zIndex = 10 - ad;
        c.classList.toggle('active', k === i);
      });
      details.forEach(function (d, k) { d.classList.toggle('active', k === i); });
      chips.forEach(function (c, k) { c.classList.toggle('active', k === i); c.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
    };
    var go = function (k) {
      var d = (((k - idx()) % N) + N) % N;
      if (d > N / 2) d -= N; /* shortest way round */
      turn += d; render();
    };
    $$('[data-step]').forEach(function (b) {
      b.addEventListener('click', function () { go(parseInt(b.getAttribute('data-step'), 10)); });
    });
    var sec = $('.process');
    ['pointerenter', 'focusin'].forEach(function (ev) { sec.addEventListener(ev, function () { paused = true; }); });
    ['pointerleave', 'focusout'].forEach(function (ev) { sec.addEventListener(ev, function () { paused = false; }); });
    if (!reduce) setInterval(function () { if (!paused) { turn += 1; render(); } }, 3500);
    render();
  }

  /* ---- contact form ---- */
  var form = document.getElementById('contactForm');
  if (form) {
    var status = document.getElementById('formStatus');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = $('button[type=submit]', form);
      btn.disabled = true; btn.textContent = 'Sending...';
      status.className = 'form-status'; status.textContent = '';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); })
        .then(function () {
          status.className = 'form-status ok';
          status.textContent = 'Thank you! We will contact you within 24 hours.';
          form.reset();
        })
        .catch(function () {
          status.className = 'form-status err';
          status.textContent = 'Something went wrong. Please try again, or email us directly.';
        })
        .then(function () { btn.disabled = false; btn.textContent = 'Send Message'; });
    });
  }
})();
