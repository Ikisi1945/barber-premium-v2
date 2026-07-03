(function () {
  'use strict';

  var FALLBACK = 'images/hero.png';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var config = window.GC_CONFIG || {};

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(n, a, b) { return Math.min(Math.max(n, a), b); }

  /* ---- Loader & page transition ---- */
  var loader = $('#loader');
  var loaderBar = $('#loaderProgress');
  var pageTransition = $('#pageTransition');
  document.body.classList.add('loading');

  var loadProgress = 0;
  var loadTimer = setInterval(function () {
    loadProgress = Math.min(loadProgress + 8 + Math.random() * 12, 92);
    if (loaderBar) loaderBar.style.width = loadProgress + '%';
  }, 120);

  window.addEventListener('load', function () {
    clearInterval(loadTimer);
    if (loaderBar) loaderBar.style.width = '100%';
    setTimeout(function () {
      loader.classList.add('is-hidden');
      document.body.classList.remove('loading');
      pageTransition.classList.add('is-done');
      initSplitText();
      initHeroReveal();
    }, reduced ? 0 : 500);
  });

  /* ---- Image reliability ---- */
  function markLoaded(img) {
    var media = img.closest('.media');
    if (media) media.classList.add('is-loaded');
    img.classList.add('is-loaded');
  }

  function bindImage(img) {
    if (!img.getAttribute('src')) img.setAttribute('src', FALLBACK);
    img.addEventListener('error', function () {
      if (img.src.indexOf('hero.png') === -1) img.src = FALLBACK;
      markLoaded(img);
    });
    if (img.complete && img.naturalWidth > 0) markLoaded(img);
    else img.addEventListener('load', function () { markLoaded(img); }, { once: true });
  }

  $$('img').forEach(bindImage);

  /* ---- Header ---- */
  var header = $('#header');
  function onScroll() {
    header.classList.toggle('is-scrolled', window.scrollY > 48);
    $('#fab').classList.toggle('is-visible', window.scrollY > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- Mobile nav ---- */
  var navToggle = $('#navToggle');
  var navDrawer = $('#navDrawer');
  navToggle.addEventListener('click', function () {
    var open = navDrawer.classList.toggle('is-open');
    navToggle.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navDrawer.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
  });
  $$('#navDrawer a').forEach(function (a) {
    a.addEventListener('click', function () {
      navDrawer.classList.remove('is-open');
      navToggle.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      navDrawer.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    });
  });

  /* ---- Smooth scroll ---- */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var target = $(id);
      if (!target) return;
      e.preventDefault();
      var offset = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header'), 10) || 76;
      window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - offset, behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  /* ---- Split text ---- */
  function initSplitText() {
    $$('[data-split]').forEach(function (el) {
      var text = el.textContent;
      el.textContent = '';
      text.split('').forEach(function (ch, i) {
        var span = document.createElement('span');
        span.className = 'char';
        span.style.setProperty('--i', i);
        span.textContent = ch === ' ' ? '\u00A0' : ch;
        el.appendChild(span);
      });
      requestAnimationFrame(function () { el.classList.add('is-split'); });
    });
  }

  function initHeroReveal() {
    $$('.hero .reveal').forEach(function (el, i) {
      setTimeout(function () { el.classList.add('is-visible'); }, reduced ? 0 : 200 + i * 100);
    });
  }

  /* ---- Scroll reveal ---- */
  var revealObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      var el = entry.target;
      var delay = parseInt(el.dataset.delay || '0', 10) * 90;
      setTimeout(function () { el.classList.add('is-visible'); }, reduced ? 0 : delay);
      revealObs.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });

  $$('.reveal, .reveal-mask').forEach(function (el) { revealObs.observe(el); });

  $$('.reveal-stagger').forEach(function (group) {
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    obs.observe(group);
  });

  /* ---- Count up ---- */
  function animateCount(el) {
    var target = parseInt(el.dataset.count, 10);
    var suffix = el.dataset.suffix || '';
    if (isNaN(target)) return;
    var start = performance.now();
    var dur = reduced ? 0 : 1600;
    (function tick(now) {
      var p = dur ? clamp((now - start) / dur, 0, 1) : 1;
      var eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  }

  var countObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { animateCount(e.target); countObs.unobserve(e.target); }
    });
  }, { threshold: 0.5 });
  $$('[data-count]').forEach(function (el) { countObs.observe(el); });

  /* ---- Cursor ---- */
  if (finePointer && !reduced) {
    document.body.classList.add('cursor-on');
    var cursor = $('#cursor');
    var dot = $('.cursor__dot', cursor);
    var ring = $('.cursor__ring', cursor);
    var mx = 0, my = 0, rx = 0, ry = 0;

    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px) translate(-50%,-50%)';
    }, { passive: true });

    (function loop() {
      rx += (mx - rx) * 0.14; ry += (my - ry) * 0.14;
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px) translate(-50%,-50%)';
      requestAnimationFrame(loop);
    })();

    $$('a, button, input, select, textarea, .gallery__cell, .magnetic').forEach(function (el) {
      el.addEventListener('mouseenter', function () { cursor.classList.add('is-hover'); });
      el.addEventListener('mouseleave', function () { cursor.classList.remove('is-hover'); });
    });
  }

  /* ---- Magnetic buttons ---- */
  if (finePointer && !reduced) {
    $$('.magnetic').forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        var r = btn.getBoundingClientRect();
        btn.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.1) + 'px)';
      });
      btn.addEventListener('mouseleave', function () { btn.style.transform = ''; });
    });
  }

  /* ---- Parallax ---- */
  if (!reduced) {
    var parallaxEls = $$('.parallax');
    function parallax() {
      parallaxEls.forEach(function (el) {
        var speed = parseFloat(el.dataset.speed) || 0.12;
        var rect = el.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          el.style.transform = 'translate3d(0,' + ((rect.top + rect.height / 2 - window.innerHeight / 2) * speed * -1) + 'px,0)';
        }
      });
    }
    window.addEventListener('scroll', parallax, { passive: true });
    parallax();
  }

  /* ---- Before / After compare ---- */
  $$('.compare__slider').forEach(function (slider) {
    var input = $('.compare__input', slider);
    var before = $('.compare__before', slider);
    var handle = $('.compare__handle', slider);
    function setPos(val) {
      slider.style.setProperty('--pos', val + '%');
      handle.style.left = val + '%';
    }
    input.addEventListener('input', function () { setPos(input.value); });
    setPos(input.value);
  });

  /* ---- Lightbox ---- */
  var lightbox = $('#lightbox');
  var lbImg = $('#lightboxImg');
  var lbAvif = $('#lightboxAvif');
  var lbWebp = $('#lightboxWebp');
  var lbCaption = $('#lightboxCaption');
  var galleryCells = $$('.gallery__cell');
  var lbIndex = 0;
  var lastFocus = null;

  function openLightbox(i) {
    var cell = galleryCells[i];
    if (!cell) return;
    var img = $('img', cell);
    var name = img.src.replace(/\.png.*$/, '').split('/').pop();
    lbAvif.srcset = 'images/' + name + '.avif';
    lbWebp.srcset = 'images/' + name + '.webp';
    lbImg.src = img.src;
    lbImg.alt = img.alt;
    lbCaption.textContent = $('span', cell).textContent;
    lbIndex = i;
    lastFocus = document.activeElement;
    lightbox.hidden = false;
    requestAnimationFrame(function () { lightbox.classList.add('is-open'); });
    document.body.style.overflow = 'hidden';
    $('#lightboxClose').focus();
  }

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
    setTimeout(function () {
      lightbox.hidden = true;
      if (lastFocus) lastFocus.focus();
    }, 300);
  }

  function navLightbox(d) {
    openLightbox((lbIndex + d + galleryCells.length) % galleryCells.length);
  }

  galleryCells.forEach(function (cell, i) {
    cell.addEventListener('click', function () { openLightbox(i); });
  });
  $('#lightboxClose').addEventListener('click', closeLightbox);
  $('#lightboxPrev').addEventListener('click', function () { navLightbox(-1); });
  $('#lightboxNext').addEventListener('click', function () { navLightbox(1); });
  lightbox.addEventListener('click', function (e) { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', function (e) {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') navLightbox(-1);
    if (e.key === 'ArrowRight') navLightbox(1);
  });

  /* ---- Carousel ---- */
  var slides = $$('.carousel__slide');
  var bar = $('#carouselBar');
  var cIndex = 0;
  var cTimer, cRAF, cStart;
  var C_DUR = 7000;

  function setCarousel(i) {
    slides.forEach(function (s, idx) { s.classList.toggle('is-active', idx === i); });
    cIndex = i;
    resetCarouselProgress();
  }

  function resetCarouselProgress() {
    clearTimeout(cTimer);
    if (cRAF) cancelAnimationFrame(cRAF);
    cStart = performance.now();
    (function tick(now) {
      var pct = clamp((now - cStart) / C_DUR, 0, 1) * 100;
      if (bar) bar.style.width = pct + '%';
      if (pct < 100) cRAF = requestAnimationFrame(tick);
    })(cStart);
    if (!reduced) cTimer = setTimeout(function () { setCarousel((cIndex + 1) % slides.length); }, C_DUR);
  }

  if (slides.length) {
    $('#carouselPrev').addEventListener('click', function () { setCarousel((cIndex - 1 + slides.length) % slides.length); });
    $('#carouselNext').addEventListener('click', function () { setCarousel((cIndex + 1) % slides.length); });
    resetCarouselProgress();
  }

  /* ---- Accordion ---- */
  $$('.accordion__item').forEach(function (item) {
    var trigger = $('.accordion__trigger', item);
    var panel = $('.accordion__panel', item);
    trigger.addEventListener('click', function () {
      var open = item.classList.contains('is-open');
      $$('.accordion__item.is-open').forEach(function (other) {
        if (other !== item) {
          other.classList.remove('is-open');
          $('.accordion__trigger', other).setAttribute('aria-expanded', 'false');
          $('.accordion__panel', other).hidden = true;
        }
      });
      item.classList.toggle('is-open', !open);
      trigger.setAttribute('aria-expanded', String(!open));
      panel.hidden = open;
    });
  });

  /* ---- Toast ---- */
  function showToast(msg, type) {
    var toast = $('#toast');
    toast.textContent = msg;
    toast.className = 'toast is-' + type;
    toast.hidden = false;
    setTimeout(function () { toast.hidden = true; }, 5000);
  }

  /* ---- Booking / EmailJS ---- */
  var form = $('#bookingForm');
  var submitBtn = $('#bookingSubmit');

  if (form) {
    var dateInput = $('#date');
    var minDays = (config.booking && config.booking.minLeadDays) || 1;
    var minDate = new Date();
    minDate.setDate(minDate.getDate() + minDays);
    dateInput.min = minDate.toISOString().split('T')[0];

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      if (form.website && form.website.value) return;

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      var label = $('.btn__label', submitBtn);
      var spinner = $('.btn__spinner', submitBtn);
      submitBtn.classList.add('is-loading');
      submitBtn.disabled = true;
      if (spinner) spinner.hidden = false;
      if (label) label.textContent = 'Sending…';

      var payload = {
        from_name: form.name.value.trim(),
        reply_to: form.email.value.trim(),
        phone: form.phone.value.trim(),
        service: form.service.value,
        date: form.date.value,
        notes: form.notes.value.trim(),
        to_email: (config.booking && config.booking.toEmail) || 'hello@gentlemanscut.com'
      };

      function resetBtn() {
        submitBtn.classList.remove('is-loading');
        submitBtn.disabled = false;
        if (spinner) spinner.hidden = true;
        if (label) label.textContent = 'Confirm Booking';
      }

      var ej = config.emailjs || {};
      if (typeof emailjs !== 'undefined' && ej.publicKey && ej.publicKey !== 'YOUR_PUBLIC_KEY') {
        emailjs.init(ej.publicKey);
        emailjs.send(ej.serviceId, ej.templateId, payload)
          .then(function () {
            showToast('Your appointment request has been received. We will confirm shortly.', 'success');
            form.reset();
            resetBtn();
          })
          .catch(function () {
            showToast('Unable to send booking request. Please call us directly.', 'error');
            resetBtn();
          });
      } else {
        setTimeout(function () {
          showToast('Booking request captured locally. Configure EmailJS in config.js for live delivery.', 'success');
          console.info('Booking payload:', payload);
          form.reset();
          resetBtn();
        }, 900);
      }
    });
  }

  /* ---- Newsletter (prevent default) ---- */
  var newsletter = $('.footer__newsletter');
  if (newsletter) {
    newsletter.addEventListener('submit', function (e) {
      e.preventDefault();
      showToast('Thank you for subscribing.', 'success');
      newsletter.reset();
    });
  }

})();
