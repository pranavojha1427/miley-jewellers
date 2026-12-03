/* ==========================================================================
   Miley Jewellers — Core Initialization, Navigation & Smooth Scroll
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let lenisInstance = null;

  /**
   * Initialize Lenis smooth scroll and sync with GSAP ticker when available.
   */
  function initSmoothScroll() {
    if (prefersReducedMotion.matches || typeof Lenis === 'undefined') {
      return null;
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: function (t) {
        return Math.min(1, 1.001 - Math.pow(2, -10 * t));
      },
      smoothWheel: true
    });

    if (typeof gsap !== 'undefined') {
      if (typeof ScrollTrigger !== 'undefined') {
        lenis.on('scroll', ScrollTrigger.update);
      }
      gsap.ticker.add(function (time) {
        lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    } else {
      function raf(time) {
        lenis.raf(time);
        window.requestAnimationFrame(raf);
      }
      window.requestAnimationFrame(raf);
    }

    return lenis;
  }

  /**
   * Toggle translucent blur state on sticky header when scrolled.
   */
  function initStickyHeader() {
    const header = document.getElementById('site-header');
    if (!header) return;

    function syncHeaderState() {
      header.classList.toggle('is-scrolled', window.scrollY > 24);
    }

    syncHeaderState();
    window.addEventListener('scroll', syncHeaderState, { passive: true });
  }

  /**
   * Toggle inert state on page landmarks behind an open modal dialog.
   */
  function setBackgroundInert(isInert) {
    const landmarks = document.querySelectorAll('#announcement, #site-header, #main-content, .site-footer');
    landmarks.forEach(function (el) {
      if ('inert' in el) {
        el.inert = isInert;
      }
    });
  }

  /**
   * Initialize accessible mobile navigation drawer.
   */
  function initMobileDrawer() {
    const toggle = document.getElementById('nav-toggle');
    const drawer = document.getElementById('mobile-drawer');
    if (!toggle || !drawer) return;

    const closeBtn = drawer.querySelector('.mobile-drawer__close');
    const closeTargets = drawer.querySelectorAll('[data-drawer-close]');
    const drawerLinks = drawer.querySelectorAll('.mobile-drawer__link');

    function openDrawer() {
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Close navigation menu');
      document.body.classList.add('is-drawer-open');
      setBackgroundInert(true);
      if (lenisInstance) lenisInstance.stop();
      if (closeBtn) closeBtn.focus();
    }

    function closeDrawer(restoreFocus, nextFocusTarget) {
      if (!drawer.classList.contains('is-open')) return;
      setBackgroundInert(false);

      if (nextFocusTarget) {
        if (!nextFocusTarget.hasAttribute('tabindex')) {
          nextFocusTarget.setAttribute('tabindex', '-1');
        }
        nextFocusTarget.focus({ preventScroll: true });
      } else if (restoreFocus || drawer.contains(document.activeElement)) {
        toggle.focus();
      }

      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open navigation menu');
      document.body.classList.remove('is-drawer-open');
      if (lenisInstance) lenisInstance.start();
    }

    toggle.addEventListener('click', function () {
      const isOpen = drawer.classList.contains('is-open');
      if (isOpen) {
        closeDrawer(true);
      } else {
        openDrawer();
      }
    });

    closeTargets.forEach(function (el) {
      el.addEventListener('click', function () {
        closeDrawer(true);
      });
    });

    drawerLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        const hash = link.getAttribute('href');
        const target = hash && hash.startsWith('#') ? document.querySelector(hash) : null;
        closeDrawer(!target, target);
      });
    });

    document.addEventListener('keydown', function (e) {
      if (!drawer.classList.contains('is-open')) return;

      if (e.key === 'Escape') {
        closeDrawer(true);
        return;
      }

      if (e.key === 'Tab') {
        const focusables = drawer.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /**
   * Handle in-page anchor links, cross-page hash hops, and clean URL bar paths (strip index.html and #hash).
   */
  function initAnchorLinks() {
    const header = document.getElementById('site-header');
    const CROSS_SCROLL_KEY = 'miley_scroll_target';

    function scrollToElement(target, immediate) {
      if (!target) return;
      const offset = header ? -header.offsetHeight : 0;

      if (lenisInstance) {
        lenisInstance.scrollTo(target, immediate ? { offset: offset, immediate: true } : { offset: offset });
      } else {
        const y = target.getBoundingClientRect().top + window.scrollY + offset;
        window.scrollTo({
          top: Math.max(0, y),
          behavior: immediate || prefersReducedMotion.matches ? 'auto' : 'smooth'
        });
      }
    }

    function cleanAddressBarUrl() {
      if (window.location.protocol === 'file:' || !window.history || typeof window.history.replaceState !== 'function') {
        return;
      }
      const cleanPath = window.location.pathname
        .replace(/\/index\.html$/i, '/')
        .replace(/\.html$/i, '');
      const cleanUrl = cleanPath + window.location.search;
      if (cleanPath !== window.location.pathname || window.location.hash) {
        window.history.replaceState(null, '', cleanUrl);
      }
    }

    let pendingHash = window.location.hash || '';
    try {
      const storedHash = window.sessionStorage.getItem(CROSS_SCROLL_KEY);
      if (storedHash) {
        window.sessionStorage.removeItem(CROSS_SCROLL_KEY);
        if (!pendingHash) {
          pendingHash = storedHash;
        }
      }
    } catch (_err) {
      // Ignore storage access errors
    }

    cleanAddressBarUrl();

    if (pendingHash && pendingHash.length > 1) {
      let initialTarget = null;
      try {
        initialTarget = document.querySelector(pendingHash);
      } catch (_err) {
        initialTarget = null;
      }
      if (initialTarget) {
        window.requestAnimationFrame(function () {
          scrollToElement(initialTarget, true);
        });
        window.addEventListener(
          'load',
          function () {
            scrollToElement(initialTarget, true);
          },
          { once: true }
        );
      }
    }

    window.addEventListener('hashchange', function () {
      const newHash = window.location.hash;
      cleanAddressBarUrl();
      if (newHash && newHash.length > 1) {
        try {
          const target = document.querySelector(newHash);
          if (target) scrollToElement(target, false);
        } catch (_err) {
          // Ignore invalid selector hashes
        }
      }
    });

    document.addEventListener('click', function (e) {
      const crossLink = e.target.closest('a[href^="./#"]');
      if (
        crossLink &&
        window.location.protocol !== 'file:' &&
        e.button === 0 &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.shiftKey &&
        !e.altKey
      ) {
        const crossHref = crossLink.getAttribute('href');
        const crossHash = crossHref ? crossHref.slice(2) : '';
        if (crossHash && crossHash.length > 1) {
          e.preventDefault();
          try {
            window.sessionStorage.setItem(CROSS_SCROLL_KEY, crossHash);
          } catch (_err) {
            window.location.href = crossHref;
            return;
          }
          window.location.href = './';
          return;
        }
      }

      const link = e.target.closest('a[href^="#"]');
      if (!link) return;

      const hash = link.getAttribute('href');
      if (!hash || hash === '#') return;

      const target = document.querySelector(hash);
      e.preventDefault();
      scrollToElement(target, false);
    });
  }

  /**
   * Guarantee preloader never stalls past the 1.2s cap.
   */
  function guardPreloaderTimeout() {
    const preloader = document.getElementById('preloader');
    if (!preloader) return;

    window.setTimeout(function () {
      if (!preloader.classList.contains('is-done')) {
        if (window.MileyAnimations && window.MileyAnimations.hidePreloaderInstant) {
          window.MileyAnimations.hidePreloaderInstant(preloader);
        } else {
          preloader.classList.add('is-done');
          preloader.style.display = 'none';
        }
      }
    }, 1200);
  }

  /**
   * Return minutes since midnight in Asia/Kolkata (IST, UTC+5:30).
   */
  function getKolkataMinutes(date) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kolkata',
        hourCycle: 'h23',
        hour: '2-digit',
        minute: '2-digit'
      }).formatToParts(date);

      const hourPart = parts.find(function (part) {
        return part.type === 'hour';
      });
      const minutePart = parts.find(function (part) {
        return part.type === 'minute';
      });

      if (hourPart && minutePart) {
        const hour = parseInt(hourPart.value, 10) % 24;
        const minute = parseInt(minutePart.value, 10);
        if (!Number.isNaN(hour) && !Number.isNaN(minute)) {
          return (hour * 60) + minute;
        }
      }
    } catch (err) {
      // Fallback to fixed UTC+5:30 offset if Intl timezone lookup is unavailable
    }

    const utcMinutes = (date.getUTCHours() * 60) + date.getUTCMinutes();
    return (utcMinutes + 330) % 1440;
  }

  /**
   * Update live Open now / Closed badge based on daily 10 am - 8 pm IST hours.
   */
  function initStoreStatusBadge() {
    const badge = document.getElementById('store-status-badge');
    if (!badge) return;

    const textEl = badge.querySelector('.status-badge__text');
    const openMinute = 10 * 60;
    const closeMinute = 20 * 60;

    function updateStatus() {
      const minutes = getKolkataMinutes(new Date());
      const isOpen = minutes >= openMinute && minutes < closeMinute;

      badge.dataset.status = isOpen ? 'open' : 'closed';
      badge.classList.toggle('status-badge--open', isOpen);
      badge.classList.toggle('status-badge--closed', !isOpen);
      badge.setAttribute(
        'aria-label',
        isOpen ? 'Open now (10 am to 8 pm IST)' : 'Closed now (open 10 am to 8 pm IST)'
      );

      if (textEl) {
        textEl.textContent = isOpen ? 'Open now' : 'Closed';
      }
    }

    updateStatus();
    window.setInterval(updateStatus, 60000);
  }

  /**
   * Validate an Indian or international contact phone number.
   */
  function isValidPhone(value) {
    const trimmed = value.trim();
    if (!trimmed || !/^[+\d\s().-]+$/.test(trimmed)) {
      return false;
    }

    const digits = trimmed.replace(/\D/g, '');
    if (!digits || /^(\d)\1+$/.test(digits)) {
      return false;
    }

    if (trimmed.startsWith('+') && !digits.startsWith('91')) {
      return digits.length >= 10 && digits.length <= 15;
    }

    let localDigits = digits;
    if (digits.length === 12 && digits.startsWith('91')) {
      localDigits = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith('0')) {
      localDigits = digits.slice(1);
    }

    return /^[6-9]\d{9}$/.test(localDigits);
  }

  /**
   * Validate enquiry fields and open WhatsApp with a prefilled message.
   */
  function initEnquiryForm() {
    const form = document.getElementById('enquiry-form');
    if (!form) return;

    const nameInput = document.getElementById('enquiry-name');
    const phoneInput = document.getElementById('enquiry-phone');
    const interestSelect = document.getElementById('enquiry-interest');
    const messageInput = document.getElementById('enquiry-message');
    const feedback = document.getElementById('enquiry-feedback');
    const fallbackLink = document.getElementById('enquiry-wa-fallback');

    const errorEls = {
      name: document.getElementById('enquiry-name-error'),
      phone: document.getElementById('enquiry-phone-error'),
      interest: document.getElementById('enquiry-interest-error')
    };

    function setFieldError(input, errorEl, message) {
      if (!input || !errorEl) return;
      const hasError = Boolean(message);
      errorEl.textContent = message;
      input.classList.toggle('is-invalid', hasError);
      input.setAttribute('aria-invalid', hasError ? 'true' : 'false');
    }

    if (nameInput) {
      nameInput.addEventListener('input', function () {
        if (nameInput.value.trim().length >= 2) {
          setFieldError(nameInput, errorEls.name, '');
        }
      });
    }

    if (phoneInput) {
      phoneInput.addEventListener('input', function () {
        if (isValidPhone(phoneInput.value)) {
          setFieldError(phoneInput, errorEls.phone, '');
        }
      });
    }

    if (interestSelect) {
      interestSelect.addEventListener('change', function () {
        if (interestSelect.value) {
          setFieldError(interestSelect, errorEls.interest, '');
        }
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      const nameVal = nameInput ? nameInput.value.trim() : '';
      const phoneVal = phoneInput ? phoneInput.value.trim() : '';
      const interestVal = interestSelect ? interestSelect.value.trim() : '';
      const messageVal = messageInput ? messageInput.value.trim() : '';

      let firstInvalid = null;

      if (nameVal.length < 2) {
        setFieldError(nameInput, errorEls.name, 'Please enter your name (at least 2 characters).');
        firstInvalid = firstInvalid || nameInput;
      } else {
        setFieldError(nameInput, errorEls.name, '');
      }

      if (!isValidPhone(phoneVal)) {
        setFieldError(
          phoneInput,
          errorEls.phone,
          'Please enter a valid 10-digit mobile number (e.g. 98765 43210).'
        );
        firstInvalid = firstInvalid || phoneInput;
      } else {
        setFieldError(phoneInput, errorEls.phone, '');
      }

      if (!interestVal) {
        setFieldError(interestSelect, errorEls.interest, 'Please select what you are interested in.');
        firstInvalid = firstInvalid || interestSelect;
      } else {
        setFieldError(interestSelect, errorEls.interest, '');
      }

      if (firstInvalid) {
        if (feedback) feedback.hidden = true;
        firstInvalid.focus();
        return;
      }

      const lines = [
        'Hello Miley Jewellers,',
        'I would like to enquire about: ' + interestVal,
        'Name: ' + nameVal,
        'Phone: ' + phoneVal
      ];
      if (messageVal) {
        lines.push('Message: ' + messageVal);
      }

      const whatsappUrl = 'https://wa.me/918250404335?text=' + encodeURIComponent(lines.join('\n'));

      if (fallbackLink) {
        fallbackLink.href = whatsappUrl;
      }
      if (feedback) {
        feedback.hidden = false;
      }

      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    });
  }

  /**
   * Format a per-gram bullion rate value from data/rates.json.
   */
  function formatPerGramRate(rawValue) {
    if (typeof rawValue === 'number' && Number.isFinite(rawValue) && rawValue > 0) {
      return {
        text: '\u20B9' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(rawValue),
        pending: false
      };
    }

    if (typeof rawValue === 'string' && rawValue.trim() !== '') {
      return {
        text: rawValue.trim(),
        pending: false
      };
    }

    return {
      text: 'Rate on request',
      pending: true
    };
  }

  /**
   * Apply a formatted rate value onto a rate tile element.
   */
  function setRateValue(element, formatted) {
    if (!element) return;
    element.textContent = formatted.text;
    element.classList.toggle('rate-tile__value--pending', formatted.pending);
  }

  /**
   * Return current calendar date in Asia/Kolkata (IST) as YYYY-MM-DD and readable label.
   */
  function getIstDateInfo() {
    const now = new Date();
    try {
      const iso = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(now);
      const label = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(now);
      return { iso: iso, label: label };
    } catch (_err) {
      const ist = new Date(now.getTime() + 330 * 60000);
      const iso = ist.toISOString().slice(0, 10);
      return { iso: iso, label: iso };
    }
  }

  /**
   * Format YYYY-MM-DD API date string into readable "DD Mon YYYY".
   */
  function formatIsoDateLabel(isoStr, fallbackLabel) {
    if (typeof isoStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) {
      return fallbackLabel;
    }
    const parts = isoStr.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const m = parseInt(parts[1], 10) - 1;
    const d = parseInt(parts[2], 10);
    if (m < 0 || m > 11 || Number.isNaN(d)) return fallbackLabel;
    return d + ' ' + months[m] + ' ' + parts[0];
  }

  /**
   * Fetch live daily XAU/XAG in INR from jsDelivr currency-api (with Cloudflare fallback).
   */
  async function fetchDailyInternetMetals(baseData, istToday) {
    const CACHE_KEY = 'miley_daily_rates_v3';
    try {
      const cachedRaw = window.localStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (
          cached &&
          cached.istIso === istToday.iso &&
          cached.gold24k > 0 &&
          cached.gold22k > 0 &&
          cached.gold18k > 0 &&
          cached.silver > 0
        ) {
          return cached;
        }
      }
    } catch (_err) {
      // Ignore storage read issues
    }

    const TROY_OZ_GRAMS = 31.1034768;
    const goldFactor = typeof baseData.marketFactorGold === 'number' && baseData.marketFactorGold > 0 ? baseData.marketFactorGold : 1.1658;
    const silverFactor = typeof baseData.marketFactorSilver === 'number' && baseData.marketFactorSilver > 0 ? baseData.marketFactorSilver : 1.3289;

    async function fetchCurrencyJson(code) {
      const urls = [
        'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/' + code + '.min.json',
        'https://latest.currency-api.pages.dev/v1/currencies/' + code + '.min.json'
      ];
      for (let i = 0; i < urls.length; i += 1) {
        try {
          const res = await fetch(urls[i], { headers: { Accept: 'application/json' } });
          if (res.ok) return await res.json();
        } catch (_e) {
          // Try next endpoint
        }
      }
      return null;
    }

    const results = await Promise.all([fetchCurrencyJson('xau'), fetchCurrencyJson('xag')]);
    const xauJson = results[0];
    const xagJson = results[1];

    const xauInr = xauJson && xauJson.xau && typeof xauJson.xau.inr === 'number' ? xauJson.xau.inr : null;
    const xagInr = xagJson && xagJson.xag && typeof xagJson.xag.inr === 'number' ? xagJson.xag.inr : null;

    if (!xauInr || !xagInr) {
      return null;
    }

    const gold24k = Math.round((xauInr / TROY_OZ_GRAMS) * goldFactor);
    const gold22k = Math.round(gold24k * (22 / 24));
    const gold18k = Math.round(gold24k * (18 / 24));
    const silver = Math.round((xagInr / TROY_OZ_GRAMS) * silverFactor);
    const feedDate = (xauJson && xauJson.date) || istToday.iso;

    const payload = {
      istIso: istToday.iso,
      gold24k: gold24k,
      gold22k: gold22k,
      gold18k: gold18k,
      silver: silver,
      lastUpdated: formatIsoDateLabel(feedDate, istToday.label) + ' \u00B7 Daily Auto-Sync'
    };

    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
    } catch (_err) {
      // Ignore storage quota issues
    }

    return payload;
  }

  /**
   * Sync visible making-charge % and GST % copy labels across storefront pages.
   */
  function syncPercentageCopy(makingPct, gstPct) {
    const mk = Number.isFinite(Number(makingPct)) ? Number(makingPct) : 4;
    const gst = Number.isFinite(Number(gstPct)) ? Number(gstPct) : 3;

    const pricingMaking = document.getElementById('pricing-making-chip');
    const pricingGst = document.getElementById('pricing-gst-chip');
    const orderMaking = document.getElementById('order-making-label');
    const orderGst = document.getElementById('order-gst-label');
    const goldNote = document.getElementById('gold-pricing-note');
    const pdpTax = document.getElementById('pdp-tax-note');
    const pdpMaking = document.getElementById('pdp-making-label');
    const pdpGst = document.getElementById('pdp-gst-label');
    const cartNotice = document.getElementById('cart-making-notice');
    const cartDisclaimer = document.getElementById('cart-totals-disclaimer');

    if (pricingMaking) pricingMaking.textContent = 'From ' + mk + '% (Indicative)';
    if (pricingGst) pricingGst.textContent = gst + '% GST (Indicative)';
    if (orderMaking) orderMaking.textContent = 'Indicative Making Charges (From ' + mk + '%)';
    if (orderGst) orderGst.textContent = 'Indicative GST (' + gst + '%)';
    if (goldNote) {
      goldNote.textContent =
        'Clear itemized pricing (Gold Value + Making Charge from ' +
        mk +
        '% + ' +
        gst +
        '% GST) shared transparently before you confirm.';
    }
    if (pdpTax) pdpTax.textContent = 'Est. total incl. ' + mk + '% making & ' + gst + '% GST';
    if (pdpMaking) pdpMaking.textContent = 'Making Charges (From ' + mk + '% indicative)';
    if (pdpGst) pdpGst.textContent = 'Indicative GST (' + gst + '%)';
    if (cartNotice) {
      cartNotice.textContent =
        'Synced to today\u2019s Durgapur daily metal rate \u00B7 Transparent billing with lowest making charges (From ' +
        mk +
        '% indicative).';
    }
    if (cartDisclaimer) {
      cartDisclaimer.textContent =
        'Indicative totals reflect Durgapur daily metal rates + ' +
        mk +
        '% indicative making + ' +
        gst +
        '% GST (or owner fixed item pricing where set). Final invoice is confirmed before payment.';
    }
  }

  /**
   * Update #our-story showcase photo and caption safely.
   */
  function applyStoryMedia(imageUrl, captionText) {
    const imgEl = document.getElementById('our-story-img');
    const capEl = document.getElementById('our-story-caption');
    const supa = window.MileySupabase;
    if (imgEl && imageUrl && (!supa || supa.isSafeMediaUrl(imageUrl))) {
      imgEl.src = imageUrl.trim();
    }
    if (capEl && typeof captionText === 'string' && captionText.trim() !== '') {
      capEl.textContent = captionText.trim();
    }
  }

  /**
   * Rebuild gallery masonry grid dynamically from Supabase store_settings.gallery_items.
   */
  function applyGalleryItems(items) {
    const masonry = document.querySelector('#gallery .gallery-masonry');
    const supa = window.MileySupabase;
    if (!masonry || !Array.isArray(items) || !items.length) return;

    const validItems = items.filter(function (item) {
      return item && item.imageUrl && (!supa || supa.isSafeMediaUrl(item.imageUrl));
    });
    if (!validItems.length) return;

    const shapeMap = {
      landscape: { cls: 'gallery-tile--landscape', w: 1024, h: 640 },
      square: { cls: 'gallery-tile--square', w: 1024, h: 1024 },
      tall: { cls: 'gallery-tile--tall', w: 819, h: 1024 }
    };

    masonry.textContent = '';
    validItems.forEach(function (item, idx) {
      const wrap = document.createElement('div');
      wrap.className = 'gallery-masonry__item';

      const shape = shapeMap[String(item.shape || 'square').toLowerCase()] || shapeMap.square;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gallery-tile ' + shape.cls;
      btn.setAttribute('data-gallery-index', String(idx));
      btn.setAttribute('data-gallery-title', String(item.title || 'Miley Gallery Piece'));
      btn.setAttribute('data-gallery-note', String(item.note || ''));
      btn.setAttribute('aria-label', 'Inspect ' + String(item.title || 'gallery piece'));

      const frame = document.createElement('span');
      frame.className = 'gallery-tile__frame';
      const img = document.createElement('img');
      img.className = 'gallery-tile__img';
      img.src = item.imageUrl.trim();
      img.alt = String(item.imageAlt || item.title || 'Miley Jewellers gallery piece');
      img.width = shape.w;
      img.height = shape.h;
      img.loading = 'lazy';
      img.decoding = 'async';
      frame.appendChild(img);

      const meta = document.createElement('span');
      meta.className = 'gallery-tile__meta';
      const tag = document.createElement('span');
      tag.className = 'gallery-tile__tag';
      tag.textContent = String(item.tag || 'Miley Curated');
      const name = document.createElement('span');
      name.className = 'gallery-tile__name';
      name.textContent = String(item.title || 'Jewellery Showcase').replace(/^\d+\s*[\u2014\-]\s*/, '');
      meta.appendChild(tag);
      meta.appendChild(name);

      btn.appendChild(frame);
      btn.appendChild(meta);
      wrap.appendChild(btn);
      masonry.appendChild(wrap);
    });
  }

  let heroController = null;

  /**
   * Load daily Durgapur 18K, 22K, 24K gold and silver rates + live Supabase settings/catalog.
   */
  async function initLiveRates() {
    const rate24kEl = document.getElementById('rate-gold-24k');
    const rate22kEl = document.getElementById('rate-gold-22k');
    const rate18kEl = document.getElementById('rate-gold-18k');
    const rateSilverEl = document.getElementById('rate-silver');
    const updatedEl = document.getElementById('rates-updated-date');
    const statusEl = document.getElementById('rates-status');
    const footnoteEl = document.getElementById('rates-footnote');

    let supabaseRatesApplied = false;

    function applyRatesToDom(ratePayload, noteText) {
      const g24Raw = Number(ratePayload && ratePayload.gold24k);
      const g22Raw = Number(ratePayload && ratePayload.gold22k);
      const g18Raw = Number(ratePayload && ratePayload.gold18k);
      const silRaw = Number(ratePayload && ratePayload.silver);

      const g24Num = Number.isFinite(g24Raw) && g24Raw > 0 ? g24Raw : NaN;
      const g22Num = Number.isFinite(g22Raw) && g22Raw > 0 ? g22Raw : NaN;
      const g18Num =
        Number.isFinite(g18Raw) && g18Raw > 0
          ? g18Raw
          : Number.isFinite(g24Num)
            ? Math.round(g24Num * (18 / 24))
            : NaN;
      const silNum = Number.isFinite(silRaw) && silRaw > 0 ? silRaw : NaN;

      const gold24k = formatPerGramRate(Number.isFinite(g24Num) ? g24Num : ratePayload && ratePayload.gold24k);
      const gold22k = formatPerGramRate(Number.isFinite(g22Num) ? g22Num : ratePayload && ratePayload.gold22k);
      const gold18k = formatPerGramRate(Number.isFinite(g18Num) ? g18Num : ratePayload && ratePayload.gold18k);
      const silver = formatPerGramRate(Number.isFinite(silNum) ? silNum : ratePayload && ratePayload.silver);

      if (rate24kEl) setRateValue(rate24kEl, gold24k);
      if (rate22kEl) setRateValue(rate22kEl, gold22k);
      if (rate18kEl) setRateValue(rate18kEl, gold18k);
      if (rateSilverEl) setRateValue(rateSilverEl, silver);

      const hasDate = ratePayload && typeof ratePayload.lastUpdated === 'string' && ratePayload.lastUpdated.trim() !== '';
      const dateText = hasDate ? ratePayload.lastUpdated.trim() : 'Daily update';
      if (updatedEl) {
        updatedEl.textContent = dateText;
      }

      if (footnoteEl && typeof noteText === 'string' && noteText.trim() !== '') {
        footnoteEl.textContent = noteText.trim();
      }

      const prevRates = window.MileyRates || {};
      const mkNum = Number(ratePayload && ratePayload.makingChargePct);
      const gstNum = Number(ratePayload && ratePayload.gstPct);
      const makingChargePct = Number.isFinite(mkNum) && mkNum >= 0 ? mkNum : (Number.isFinite(prevRates.makingChargePct) ? prevRates.makingChargePct : 4);
      const gstPct = Number.isFinite(gstNum) && gstNum >= 0 ? gstNum : (Number.isFinite(prevRates.gstPct) ? prevRates.gstPct : 3);
      const goldPurities =
        Array.isArray(ratePayload && ratePayload.goldPurities) && ratePayload.goldPurities.length
          ? ratePayload.goldPurities
          : prevRates.goldPurities || ['18K', '22K', '24K'];
      const silverPercentages =
        Array.isArray(ratePayload && ratePayload.silverPercentages) && ratePayload.silverPercentages.length
          ? ratePayload.silverPercentages
          : prevRates.silverPercentages || ['80%', '92.5%', '99.9%'];

      syncPercentageCopy(makingChargePct, gstPct);

      if (Number.isFinite(g22Num) && Number.isFinite(g24Num) && Number.isFinite(silNum)) {
        window.MileyRates = {
          gold24k: Math.round(g24Num),
          gold22k: Math.round(g22Num),
          gold18k: Math.round(g18Num),
          silver: Math.round(silNum),
          makingChargePct: makingChargePct,
          gstPct: gstPct,
          goldPurities: goldPurities,
          silverPercentages: silverPercentages,
          lastUpdated: dateText
        };
        document.dispatchEvent(new CustomEvent('miley:ratesready', { detail: window.MileyRates }));
      }

      if (statusEl) {
        if (gold18k.pending && gold22k.pending && gold24k.pending && silver.pending) {
          statusEl.hidden = false;
          statusEl.classList.remove('rates-status--fallback');
          statusEl.textContent =
            'Live Durgapur rates are temporarily unavailable. Message us on WhatsApp for today\u2019s verified Online Showroom rate.';
        } else {
          statusEl.hidden = true;
          statusEl.textContent = '';
        }
      }
    }

    // Kick off live Supabase storefront sync in parallel with local fallback JSON
    const supaPromise =
      window.MileySupabase && typeof window.MileySupabase.fetchStoreData === 'function'
        ? window.MileySupabase.fetchStoreData()
        : Promise.resolve({ configured: false, settings: null, products: null });

    let baseRatesData = null;
    try {
      const response = await fetch('data/rates.json', {
        cache: 'no-store',
        headers: { Accept: 'application/json' }
      });
      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }

      baseRatesData = await response.json();
      const istToday = getIstDateInfo();

      applyRatesToDom(baseRatesData, baseRatesData && baseRatesData.note);

      if (!baseRatesData.lastUpdatedIso || istToday.iso > baseRatesData.lastUpdatedIso) {
        const liveDaily = await fetchDailyInternetMetals(baseRatesData, istToday);
        if (liveDaily && !supabaseRatesApplied) {
          applyRatesToDom(
            liveDaily,
            'Auto-updated daily Durgapur indicative reference per gram (18K, 22K, 24K Gold & Silver), excluding making charges and GST.'
          );
        }
      }
    } catch (_err) {
      const unavailable = { text: 'Enquire', pending: true };
      if (rate24kEl) setRateValue(rate24kEl, unavailable);
      if (rate22kEl) setRateValue(rate22kEl, unavailable);
      if (rate18kEl) setRateValue(rate18kEl, unavailable);
      if (rateSilverEl) setRateValue(rateSilverEl, unavailable);

      if (updatedEl) {
        updatedEl.textContent = 'Unavailable';
      }

      if (statusEl) {
        statusEl.hidden = false;
        statusEl.classList.add('rates-status--fallback');
        statusEl.textContent =
          'Live rates could not be loaded right now. Please message us on WhatsApp for today\u2019s 18K, 22K, 24K gold and silver rates per gram.';
      }
    }

    try {
      const store = await supaPromise;
      if (store && store.settings) {
        const s = store.settings;
        supabaseRatesApplied = true;
        applyRatesToDom(
          {
            gold24k: s.gold_24k,
            gold22k: s.gold_22k,
            gold18k: s.gold_18k,
            silver: s.silver,
            makingChargePct: s.making_charge_pct,
            gstPct: s.gst_pct,
            goldPurities: Array.isArray(s.gold_purities) ? s.gold_purities : null,
            silverPercentages: Array.isArray(s.silver_percentages) ? s.silver_percentages : null,
            lastUpdated: s.rate_updated_label || 'Online Showroom Live'
          },
          s.rate_note
        );

        if (s.auto_sync_daily === true && baseRatesData) {
          const istNow = getIstDateInfo();
          const updatedIso = typeof s.updated_at === 'string' ? s.updated_at.slice(0, 10) : '';
          if (updatedIso && istNow.iso > updatedIso) {
            const synced = await fetchDailyInternetMetals(baseRatesData, istNow);
            if (synced) {
              synced.makingChargePct = s.making_charge_pct;
              synced.gstPct = s.gst_pct;
              synced.goldPurities = s.gold_purities;
              synced.silverPercentages = s.silver_percentages;
              applyRatesToDom(
                synced,
                'Auto-updated daily Durgapur indicative reference per gram (18K, 22K, 24K Gold & Silver), excluding making charges and GST.'
              );
            }
          }
        }

        applyStoryMedia(s.our_story_image, s.our_story_caption);
        applyGalleryItems(s.gallery_items);
        if (heroController && Array.isArray(s.hero_slides) && s.hero_slides.length) {
          heroController.setSlides(s.hero_slides);
        }
      }

      if (store && Array.isArray(store.products) && store.products.length && window.MileyProducts && window.MileySupabase) {
        const normalizedCatalog = store.products
          .map(window.MileySupabase.normalizeProductRow)
          .filter(Boolean);
        if (normalizedCatalog.length) {
          window.MileyProducts.applyExternalCatalog(normalizedCatalog);
        }
      }
    } catch (_err) {
      // Keep local fallback smoothly if cloud sync fails
    }
  }

  /**
   * Initialize accessible testimonials slider with button, dot, keyboard, and swipe controls.
   */
  function initTestimonialsSlider() {
    const track = document.getElementById('testimonial-track');
    if (!track) return;

    const slider = track.closest('.testimonial-slider');
    const slides = track.querySelectorAll('.testimonial-card');
    const prevBtn = document.getElementById('testimonial-prev');
    const nextBtn = document.getElementById('testimonial-next');
    const dots = slider ? slider.querySelectorAll('.slider-dot') : [];
    const statusEl = document.getElementById('testimonial-status');

    if (!slides.length) return;

    let currentIndex = 0;
    let touchStartX = 0;

    function goToSlide(index, announce) {
      currentIndex = (index + slides.length) % slides.length;
      track.style.transform = 'translate3d(-' + (currentIndex * 100) + '%, 0, 0)';

      slides.forEach(function (slide, i) {
        const active = i === currentIndex;
        slide.setAttribute('aria-hidden', active ? 'false' : 'true');
        if ('inert' in slide) {
          slide.inert = !active;
        }
      });

      dots.forEach(function (dot, i) {
        const active = i === currentIndex;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-current', active ? 'true' : 'false');
      });

      if (statusEl) {
        statusEl.textContent = 'Showing testimonial ' + (currentIndex + 1) + ' of ' + slides.length;
      }
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        goToSlide(currentIndex - 1, true);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        goToSlide(currentIndex + 1, true);
      });
    }

    dots.forEach(function (dot) {
      dot.addEventListener('click', function () {
        const idx = parseInt(dot.getAttribute('data-slide-to'), 10);
        if (!Number.isNaN(idx)) {
          goToSlide(idx, true);
        }
      });
    });

    if (slider) {
      slider.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goToSlide(currentIndex - 1, true);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          goToSlide(currentIndex + 1, true);
        }
      });

      track.addEventListener(
        'touchstart',
        function (e) {
          if (e.changedTouches && e.changedTouches[0]) {
            touchStartX = e.changedTouches[0].clientX;
          }
        },
        { passive: true }
      );

      track.addEventListener(
        'touchend',
        function (e) {
          if (!e.changedTouches || !e.changedTouches[0]) return;
          const deltaX = e.changedTouches[0].clientX - touchStartX;
          if (Math.abs(deltaX) >= 40) {
            goToSlide(deltaX < 0 ? currentIndex + 1 : currentIndex - 1, true);
          }
        },
        { passive: true }
      );
    }

    goToSlide(0, false);
  }

  /**
   * Initialize accessible gallery lightbox modal with event delegation so dynamic Supabase updates work automatically.
   */
  function initGalleryLightbox() {
    const lightbox = document.getElementById('gallery-lightbox');
    const masonry = document.querySelector('#gallery .gallery-masonry');
    if (!lightbox || !masonry) return;

    const mediaEl = document.getElementById('lightbox-media');
    const titleEl = document.getElementById('lightbox-title');
    const noteEl = document.getElementById('lightbox-note');
    const counterEl = document.getElementById('lightbox-counter');
    const closeBtn = document.getElementById('lightbox-close');
    const prevBtn = document.getElementById('lightbox-prev');
    const nextBtn = document.getElementById('lightbox-next');
    const closeTargets = lightbox.querySelectorAll('[data-lightbox-close]');

    let activeIndex = 0;
    let lastTrigger = null;

    function getTiles() {
      return Array.prototype.slice.call(masonry.querySelectorAll('.gallery-tile[data-gallery-index]'));
    }

    function renderSlide(index) {
      const tiles = getTiles();
      if (!tiles.length) return;
      activeIndex = (index + tiles.length) % tiles.length;
      const tile = tiles[activeIndex];
      const title = tile.getAttribute('data-gallery-title') || '';
      const note = tile.getAttribute('data-gallery-note') || '';

      if (mediaEl) {
        mediaEl.textContent = '';
        const img = tile.querySelector('img');
        const svg = tile.querySelector('.gallery-tile__svg');
        if (img) {
          const cloneImg = document.createElement('img');
          cloneImg.src = img.currentSrc || img.src;
          cloneImg.alt = img.alt || title;
          if (img.width) cloneImg.width = img.width;
          if (img.height) cloneImg.height = img.height;
          mediaEl.appendChild(cloneImg);
        } else if (svg) {
          const cloneSvg = svg.cloneNode(true);
          cloneSvg.removeAttribute('class');
          cloneSvg.setAttribute('aria-hidden', 'true');
          mediaEl.appendChild(cloneSvg);
        }
      }

      if (titleEl) titleEl.textContent = title;
      if (noteEl) noteEl.textContent = note;
      if (counterEl) counterEl.textContent = (activeIndex + 1) + ' / ' + tiles.length;
    }

    function openLightbox(index, triggerEl) {
      lastTrigger = triggerEl || null;
      renderSlide(index);
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-lightbox-open');
      setBackgroundInert(true);
      if (lenisInstance) lenisInstance.stop();
      if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
      if (!lightbox.classList.contains('is-open')) return;
      setBackgroundInert(false);
      if (lastTrigger) {
        lastTrigger.focus();
        lastTrigger = null;
      }
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-lightbox-open');
      if (lenisInstance) lenisInstance.start();
    }

    masonry.addEventListener('click', function (e) {
      const tile = e.target.closest('.gallery-tile[data-gallery-index]');
      if (!tile) return;
      const tiles = getTiles();
      const idx = tiles.indexOf(tile);
      openLightbox(idx >= 0 ? idx : 0, tile);
    });

    closeTargets.forEach(function (target) {
      target.addEventListener('click', closeLightbox);
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        renderSlide(activeIndex - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        renderSlide(activeIndex + 1);
      });
    }

    document.addEventListener('keydown', function (e) {
      if (!lightbox.classList.contains('is-open')) return;

      if (e.key === 'Escape') {
        closeLightbox();
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        renderSlide(activeIndex - 1);
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        renderSlide(activeIndex + 1);
        return;
      }

      if (e.key === 'Tab') {
        const focusables = lightbox.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /**
   * Initialize accessible WAI-ARIA FAQ accordion with keyboard arrow navigation.
   */
  function initFaqAccordion() {
    const accordion = document.getElementById('faq-accordion');
    if (!accordion) return;

    const triggers = Array.prototype.slice.call(accordion.querySelectorAll('.faq-trigger'));
    if (!triggers.length) return;

    function setExpanded(trigger, expanded) {
      const panelId = trigger.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      trigger.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      if (panel) {
        panel.hidden = !expanded;
      }
    }

    triggers.forEach(function (trigger, idx) {
      trigger.addEventListener('click', function () {
        const isOpen = trigger.getAttribute('aria-expanded') === 'true';

        triggers.forEach(function (other) {
          if (other !== trigger) {
            setExpanded(other, false);
          }
        });

        setExpanded(trigger, !isOpen);

        if (typeof ScrollTrigger !== 'undefined') {
          ScrollTrigger.refresh();
        }
      });

      trigger.addEventListener('keydown', function (e) {
        let nextIndex = null;

        if (e.key === 'ArrowDown') {
          nextIndex = (idx + 1) % triggers.length;
        } else if (e.key === 'ArrowUp') {
          nextIndex = (idx - 1 + triggers.length) % triggers.length;
        } else if (e.key === 'Home') {
          nextIndex = 0;
        } else if (e.key === 'End') {
          nextIndex = triggers.length - 1;
        }

        if (nextIndex !== null) {
          e.preventDefault();
          triggers[nextIndex].focus();
        }
      });
    });
  }

  /**
   * Initialize calm 3-slide (or owner-edited) hero mood & model portrait switcher.
   */
  function initHeroSlides() {
    const hero = document.getElementById('hero');
    const tabList = hero ? hero.querySelector('.hero__slides') : null;
    const modelFrame = hero ? hero.querySelector('.hero__model-frame') : null;
    const captionEl = document.getElementById('hero-slide-caption');
    const modelLabelEl = document.getElementById('hero-model-label');
    if (!hero || !tabList || !modelFrame) return null;

    const moods = {
      gold: hero.querySelector('.hero__mood--gold'),
      diamond: hero.querySelector('.hero__mood--diamond'),
      silver: hero.querySelector('.hero__mood--silver')
    };

    const MODEL_LABELS = {
      gold: '01 \u00B7 Classic Gold',
      diamond: '02 \u00B7 Bridal Highlights',
      silver: '03 \u00B7 Silver'
    };

    let activeIdx = 0;
    let timerId = null;

    function getTabs() {
      return Array.prototype.slice.call(tabList.querySelectorAll('.hero__slide-tab'));
    }

    function getModelSlides() {
      return Array.prototype.slice.call(modelFrame.querySelectorAll('.hero__model-slide'));
    }

    function activateSlide(index) {
      const tabs = getTabs();
      const modelSlides = getModelSlides();
      if (!tabs.length) return;

      activeIdx = (index + tabs.length) % tabs.length;
      const tab = tabs[activeIdx];
      const slideKey = tab.getAttribute('data-slide-key') || tab.getAttribute('data-slide-target') || 'gold';
      const moodKey = tab.getAttribute('data-slide-target') || 'gold';
      const captionText = tab.getAttribute('data-slide-caption');
      const customModelLabel = tab.getAttribute('data-model-label');

      hero.setAttribute('data-hero-slide', moodKey);

      tabs.forEach(function (btn, i) {
        const isActive = i === activeIdx;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });

      Object.keys(moods).forEach(function (key) {
        if (moods[key]) {
          moods[key].classList.toggle('is-active', key === moodKey);
        }
      });

      modelSlides.forEach(function (slide, idx) {
        const keyAttr = slide.getAttribute('data-slide-key') || slide.getAttribute('data-model-slide');
        const isActive = keyAttr ? keyAttr === slideKey : idx === activeIdx;
        slide.classList.toggle('is-active', isActive);
      });

      if (modelLabelEl) {
        modelLabelEl.textContent = customModelLabel || MODEL_LABELS[moodKey] || tab.textContent || '01 \u00B7 Classic Gold';
      }

      if (captionEl && captionText) {
        captionEl.textContent = captionText;
      }
    }

    function stopAutoRotate() {
      if (timerId) {
        window.clearInterval(timerId);
        timerId = null;
      }
    }

    function setSlides(slidesArray) {
      const supa = window.MileySupabase;
      const valid = Array.isArray(slidesArray)
        ? slidesArray.filter(function (s) {
            return s && s.imageUrl && (!supa || supa.isSafeMediaUrl(s.imageUrl));
          })
        : [];
      if (!valid.length) return;

      stopAutoRotate();
      tabList.textContent = '';

      const oldSlides = getModelSlides();
      oldSlides.forEach(function (el) {
        if (el.parentNode === modelFrame) modelFrame.removeChild(el);
      });

      const scrim = modelFrame.querySelector('.hero__model-scrim');

      valid.forEach(function (item, i) {
        const moodKey = item.mood === 'diamond' || item.mood === 'silver' ? item.mood : 'gold';
        const slideKey = String(item.key || 'slide-' + i);

        const tabBtn = document.createElement('button');
        tabBtn.type = 'button';
        tabBtn.className = 'hero__slide-tab' + (i === 0 ? ' is-active' : '');
        tabBtn.setAttribute('role', 'tab');
        tabBtn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
        tabBtn.setAttribute('data-slide-target', moodKey);
        tabBtn.setAttribute('data-slide-key', slideKey);
        tabBtn.setAttribute('data-slide-caption', String(item.caption || ''));
        tabBtn.setAttribute('data-model-label', String(item.modelLabel || item.tabLabel || 'Showcase'));
        tabBtn.textContent = String(item.tabLabel || 'Showcase');
        tabList.appendChild(tabBtn);

        const slideDiv = document.createElement('div');
        slideDiv.className = 'hero__model-slide' + (i === 0 ? ' is-active' : '');
        slideDiv.setAttribute('data-model-slide', moodKey);
        slideDiv.setAttribute('data-slide-key', slideKey);

        const img = document.createElement('img');
        img.src = item.imageUrl.trim();
        img.alt = String(item.imageAlt || item.modelLabel || item.tabLabel || 'Miley Jewellers showcase');
        img.className = 'hero__model-img';
        img.width = 720;
        img.height = 900;
        img.loading = i === 0 ? 'eager' : 'lazy';
        img.decoding = 'async';
        slideDiv.appendChild(img);

        if (scrim) {
          modelFrame.insertBefore(slideDiv, scrim);
        } else {
          modelFrame.appendChild(slideDiv);
        }
      });

      activateSlide(0);
      startAutoRotate();
    }

    function startAutoRotate() {
      stopAutoRotate();
      if (!prefersReducedMotion.matches && getTabs().length > 1) {
        timerId = window.setInterval(function () {
          if (!document.hidden) {
            activateSlide(activeIdx + 1);
          }
        }, 6500);
      }
    }

    tabList.addEventListener('click', function (e) {
      const tab = e.target.closest('.hero__slide-tab');
      if (!tab) return;
      const tabs = getTabs();
      const idx = tabs.indexOf(tab);
      if (idx >= 0) {
        stopAutoRotate();
        activateSlide(idx);
      }
    });

    startAutoRotate();
    return { setSlides: setSlides, activateSlide: activateSlide };
  }

  /**
   * Initialize online ordering configurator (#order-online), persistent Order Bag, and All-India checkout drawer.
   */
  function initOrderSystem() {
    const BAG_KEY = 'miley_order_bag_v1';
    const pricing = window.MileyPricing;
    const bagToggle = document.getElementById('bag-toggle');
    const bagCountEl = document.getElementById('bag-count');
    const drawer = document.getElementById('order-drawer');
    const bagListEl = document.getElementById('order-bag-list');
    const totalsEl = document.getElementById('order-totals');
    const checkoutForm = document.getElementById('order-checkout-form');
    const orderFeedbackEl = document.getElementById('order-form-feedback');

    if (!pricing) return;

    function loadBag() {
      try {
        const raw = window.localStorage.getItem(BAG_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (_err) {
        return [];
      }
    }

    function saveBag(items) {
      try {
        window.localStorage.setItem(BAG_KEY, JSON.stringify(items));
      } catch (_err) {
        // Ignore storage errors
      }
    }

    let bag = loadBag();
    let lastFocus = null;
    let toastTimer = null;
    let toastEl = null;
    let lastRemoved = null;

    function updateBadgeCount() {
      if (!bagCountEl) return;
      const totalQty = bag.reduce(function (sum, item) {
        return sum + Math.max(1, parseInt(item.qty, 10) || 1);
      }, 0);
      bagCountEl.textContent = String(totalQty);
    }

    function createCheckoutRow(label, value, isGrand) {
      const row = document.createElement('div');
      row.className = 'order-checkout-totals__row' + (isGrand ? ' order-checkout-totals__row--grand' : '');
      const span = document.createElement('span');
      span.textContent = label;
      const strong = document.createElement('strong');
      strong.textContent = value;
      row.appendChild(span);
      row.appendChild(strong);
      return row;
    }

    function getItemEstimateOpts(item) {
      return {
        fixedPrice: item.fixedPrice || null,
        makingPct: item.makingPct !== undefined ? item.makingPct : null,
        basePurity: item.basePurity || null,
        baseWeight: item.baseWeight || null
      };
    }

    function computeBagTotals() {
      let metalSum = 0;
      let makingSum = 0;
      let gstSum = 0;
      let grandSum = 0;
      let itemCount = 0;

      bag.forEach(function (item) {
        const q = Math.max(1, parseInt(item.qty, 10) || 1);
        itemCount += q;
        const est = pricing.calculateEstimate(item.metal, item.purity, item.weight, q, getItemEstimateOpts(item));
        metalSum += est.metalValue;
        makingSum += est.makingCharge;
        gstSum += est.gst;
        grandSum += est.total;
      });

      return {
        itemCount: itemCount,
        metalSum: metalSum,
        makingSum: makingSum,
        gstSum: gstSum,
        grandSum: grandSum
      };
    }

    function showCartToast(itemName, purity) {
      if (document.getElementById('cart-items-container')) return;
      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.className = 'floating-cart-toast';
        toastEl.setAttribute('role', 'status');
        toastEl.setAttribute('aria-live', 'polite');

        const textWrap = document.createElement('div');
        textWrap.className = 'floating-cart-toast__text';
        const strongLine = document.createElement('strong');
        strongLine.id = 'floating-toast-title';
        const subLine = document.createElement('span');
        subLine.id = 'floating-toast-sub';
        textWrap.appendChild(strongLine);
        textWrap.appendChild(subLine);

        const actionWrap = document.createElement('div');
        actionWrap.className = 'floating-cart-toast__actions';
        const viewBtn = document.createElement('a');
        viewBtn.className = 'btn btn--gold';
        viewBtn.href = 'cart';
        viewBtn.textContent = 'View Cart \u2192';
        actionWrap.appendChild(viewBtn);

        const dismissBtn = document.createElement('button');
        dismissBtn.type = 'button';
        dismissBtn.className = 'order-drawer__close';
        dismissBtn.setAttribute('aria-label', 'Dismiss cart notification');
        dismissBtn.textContent = '\u00D7';
        dismissBtn.addEventListener('click', function () {
          toastEl.classList.remove('is-visible');
        });
        actionWrap.appendChild(dismissBtn);

        toastEl.appendChild(textWrap);
        toastEl.appendChild(actionWrap);
        document.body.appendChild(toastEl);
      }

      const totals = computeBagTotals();
      const titleEl = toastEl.querySelector('#floating-toast-title');
      const subEl = toastEl.querySelector('#floating-toast-sub');
      if (titleEl) {
        titleEl.textContent = 'Added to Cart: ' + (purity ? purity + ' ' : '') + itemName;
      }
      if (subEl) {
        subEl.textContent =
          totals.itemCount +
          (totals.itemCount === 1 ? ' item' : ' items') +
          ' in cart \u00B7 Est. ' +
          pricing.formatInr(totals.grandSum);
      }

      toastEl.classList.add('is-visible');
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(function () {
        if (toastEl) toastEl.classList.remove('is-visible');
      }, 6500);
    }

    function bindPincodeChecker(inputId, btnId, resultId) {
      const input = document.getElementById(inputId);
      const btn = document.getElementById(btnId);
      const result = document.getElementById(resultId);
      if (!input || !btn || !result) return;

      function runCheck() {
        const pin = input.value.replace(/[^\d]/g, '').slice(0, 6);
        input.value = pin;
        if (!/^[1-9]\d{5}$/.test(pin)) {
          result.classList.add('is-error');
          result.textContent = 'Please enter a valid 6-digit Indian pin code (e.g. 713201, 700001, 400001).';
          return;
        }
        result.classList.remove('is-error');
        result.textContent =
          'Insured All-India Delivery is serviceable to pin code ' +
          pin +
          ' (dispatched safely from our Durgapur Online Showroom studio).';
        const checkoutPin = document.getElementById('order-pincode');
        if (checkoutPin && !checkoutPin.value) {
          checkoutPin.value = pin;
        }
      }

      btn.addEventListener('click', runCheck);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          runCheck();
        }
      });
    }

    function renderBag() {
      updateBadgeCount();
      if (!bagListEl || !totalsEl) return;

      bagListEl.textContent = '';

      if (!bag.length) {
        const empty = document.createElement('p');
        empty.className = 'order-bag-empty';
        empty.textContent =
          'Your order bag is empty. Pick any piece from Collections or customise gold/silver purity in Order Online to check out for all-India delivery.';
        bagListEl.appendChild(empty);

        totalsEl.textContent = '';
        totalsEl.appendChild(createCheckoutRow('Order Items', '0 items', false));
        totalsEl.appendChild(createCheckoutRow('Estimated Total', '\u20B90', true));
        return;
      }

      bag.forEach(function (item, idx) {
        const card = document.createElement('article');
        card.className = 'order-bag-item';

        const head = document.createElement('div');
        head.className = 'order-bag-item__head';

        const nameEl = document.createElement('h3');
        nameEl.className = 'order-bag-item__name';
        nameEl.textContent = item.name + (item.note ? ' (' + item.note + ')' : '');
        head.appendChild(nameEl);

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'order-bag-item__remove';
        removeBtn.textContent = 'Remove';
        removeBtn.addEventListener('click', function () {
          bag.splice(idx, 1);
          saveBag(bag);
          renderBag();
        });
        head.appendChild(removeBtn);
        card.appendChild(head);

        const controls = document.createElement('div');
        controls.className = 'order-bag-item__controls';

        // Purity select
        const purityWrap = document.createElement('div');
        purityWrap.className = 'order-bag-item__field';
        const purityId = 'bag-purity-' + idx;
        const purityLabel = document.createElement('label');
        purityLabel.setAttribute('for', purityId);
        purityLabel.textContent = item.metal === 'silver' ? 'Silver %' : 'Gold Purity';
        const puritySelect = document.createElement('select');
        puritySelect.id = purityId;

        pricing.getPurityOptions(item.metal).forEach(function (optVal) {
          const opt = document.createElement('option');
          opt.value = optVal;
          opt.textContent = optVal;
          if (optVal === item.purity) opt.selected = true;
          puritySelect.appendChild(opt);
        });
        puritySelect.addEventListener('change', function () {
          bag[idx].purity = puritySelect.value;
          saveBag(bag);
          renderBag();
        });
        purityWrap.appendChild(purityLabel);
        purityWrap.appendChild(puritySelect);
        controls.appendChild(purityWrap);

        // Weight input
        const weightWrap = document.createElement('div');
        weightWrap.className = 'order-bag-item__field';
        const weightId = 'bag-weight-' + idx;
        const weightLabel = document.createElement('label');
        weightLabel.setAttribute('for', weightId);
        weightLabel.textContent = 'Weight (g)';
        const weightInput = document.createElement('input');
        weightInput.type = 'number';
        weightInput.id = weightId;
        weightInput.min = '0.5';
        weightInput.max = '1000';
        weightInput.step = '0.5';
        weightInput.value = String(item.weight);
        weightInput.addEventListener('change', function () {
          const val = parseFloat(weightInput.value);
          bag[idx].weight = Number.isFinite(val) && val >= 0.5 ? val : 10;
          saveBag(bag);
          renderBag();
        });
        weightWrap.appendChild(weightLabel);
        weightWrap.appendChild(weightInput);
        controls.appendChild(weightWrap);

        // Quantity input
        const qtyWrap = document.createElement('div');
        qtyWrap.className = 'order-bag-item__field';
        const qtyId = 'bag-qty-' + idx;
        const qtyLabel = document.createElement('label');
        qtyLabel.setAttribute('for', qtyId);
        qtyLabel.textContent = 'Qty';
        const qtyInput = document.createElement('input');
        qtyInput.type = 'number';
        qtyInput.id = qtyId;
        qtyInput.min = '1';
        qtyInput.max = '20';
        qtyInput.step = '1';
        qtyInput.value = String(item.qty);
        qtyInput.addEventListener('change', function () {
          const q = parseInt(qtyInput.value, 10);
          bag[idx].qty = !Number.isNaN(q) && q >= 1 ? Math.min(20, q) : 1;
          saveBag(bag);
          renderBag();
        });
        qtyWrap.appendChild(qtyLabel);
        qtyWrap.appendChild(qtyInput);
        controls.appendChild(qtyWrap);

        card.appendChild(controls);

        const est = pricing.calculateEstimate(item.metal, item.purity, item.weight, item.qty, getItemEstimateOpts(item));
        const priceRow = document.createElement('div');
        priceRow.className = 'order-bag-item__price';
        const leftTxt = document.createElement('span');
        leftTxt.textContent =
          pricing.getPurityLabel(item.metal, item.purity) + ' \u00B7 ' + item.weight + ' g \u00D7 ' + item.qty;
        const rightTxt = document.createElement('span');
        rightTxt.textContent = (est.fixedPriceApplied ? '' : 'Est. ') + pricing.formatInr(est.total);
        priceRow.appendChild(leftTxt);
        priceRow.appendChild(rightTxt);
        card.appendChild(priceRow);

        bagListEl.appendChild(card);
      });

      const totals = computeBagTotals();
      const mkPct = pricing.getMakingChargePct ? pricing.getMakingChargePct() : 4;
      const gstPct = pricing.getGstPct ? pricing.getGstPct() : 3;
      totalsEl.textContent = '';
      totalsEl.appendChild(createCheckoutRow('Metal Value', pricing.formatInr(totals.metalSum), false));
      totalsEl.appendChild(createCheckoutRow('Indicative Making (' + mkPct + '%)', pricing.formatInr(totals.makingSum), false));
      totalsEl.appendChild(createCheckoutRow('Indicative GST (' + gstPct + '%)', pricing.formatInr(totals.gstSum), false));
      totalsEl.appendChild(createCheckoutRow('All-India Insured Dispatch', 'Pan-India Available', false));
      totalsEl.appendChild(createCheckoutRow('Estimated Total', pricing.formatInr(totals.grandSum), true));
    }

    function openDrawer() {
      if (!drawer) return;
      renderBag();
      lastFocus = document.activeElement;
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-order-open');
      if (bagToggle) bagToggle.setAttribute('aria-expanded', 'true');
      if (lenisInstance && typeof lenisInstance.stop === 'function') lenisInstance.stop();
      setBackgroundInert(true);
      const closeBtn = document.getElementById('order-drawer-close');
      if (closeBtn) closeBtn.focus();
    }

    function closeDrawer() {
      if (!drawer || !drawer.classList.contains('is-open')) return;
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-order-open');
      if (bagToggle) bagToggle.setAttribute('aria-expanded', 'false');
      setBackgroundInert(false);
      if (lenisInstance && typeof lenisInstance.start === 'function') lenisInstance.start();
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    }

    function addItem(spec, opts) {
      const metal = pricing.normalizeMetal(spec.metal);
      const purity = pricing.normalizePurity(metal, spec.purity);
      const weight = Math.max(0.5, Number(spec.weight) || 10);
      const qty = Math.max(1, parseInt(spec.qty, 10) || 1);
      const note = String(spec.note || '').trim();
      const giftMessage = String(spec.giftMessage || '').trim();
      const name = String(spec.name || 'Custom Jewellery Piece').trim();
      const id = String(spec.id || name).trim();
      const category = String(spec.category || '').trim();
      const image = String(spec.image || '').trim();
      const hoverImage = String(spec.hoverImage || '').trim();

      const existingIdx = bag.findIndex(function (it) {
        return it.id === id && it.metal === metal && it.purity === purity && Math.abs(it.weight - weight) < 0.01 && it.note === note;
      });

      if (existingIdx !== -1) {
        bag[existingIdx].qty = Math.min(20, (parseInt(bag[existingIdx].qty, 10) || 1) + qty);
      } else {
        bag.push({
          id: id,
          name: name,
          metal: metal,
          category: category,
          purity: purity,
          weight: weight,
          qty: qty,
          image: image,
          hoverImage: hoverImage,
          note: note,
          giftMessage: giftMessage
        });
      }

      saveBag(bag);
      renderBag();
      if (typeof renderCartPage === 'function') renderCartPage();

      if (opts && opts.openDrawer && drawer) {
        openDrawer();
      } else if (opts && opts.openDrawer && !drawer) {
        window.location.href = 'cart';
      } else if (!opts || opts.notify !== false) {
        showCartToast(name, purity);
      }
    }

    window.MileyOrder = {
      addItem: addItem,
      openDrawer: openDrawer,
      closeDrawer: closeDrawer
    };

    if (bagToggle && bagToggle.tagName === 'BUTTON' && drawer) {
      bagToggle.addEventListener('click', openDrawer);
    }

    if (drawer) {
      Array.prototype.slice.call(drawer.querySelectorAll('[data-order-close]')).forEach(function (el) {
        el.addEventListener('click', closeDrawer);
      });

      document.addEventListener('keydown', function (e) {
        if (!drawer.classList.contains('is-open')) return;
        if (e.key === 'Escape') {
          closeDrawer();
          return;
        }
        if (e.key === 'Tab') {
          const focusables = drawer.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          );
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      });
    }

    // Checkout submission -> WhatsApp All-India Order confirmation
    if (checkoutForm) {
      checkoutForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!bag.length) {
          if (orderFeedbackEl) {
            orderFeedbackEl.hidden = false;
            orderFeedbackEl.className = 'enquiry-feedback enquiry-feedback--error';
            orderFeedbackEl.textContent = 'Please add at least one gold or silver jewellery item before placing your order.';
          }
          return;
        }

        const name = (document.getElementById('order-name') && document.getElementById('order-name').value || '').trim();
        const phoneRaw = (document.getElementById('order-phone') && document.getElementById('order-phone').value || '').trim();
        const phoneDigits = phoneRaw.replace(/[^\d]/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
        const address = (document.getElementById('order-address') && document.getElementById('order-address').value || '').trim();
        const city = (document.getElementById('order-city') && document.getElementById('order-city').value || '').trim();
        const pincode = (document.getElementById('order-pincode') && document.getElementById('order-pincode').value || '').trim();
        const state = (document.getElementById('order-state') && document.getElementById('order-state').value || '').trim();
        const payMode = (document.getElementById('order-payment-note') && document.getElementById('order-payment-note').value) || 'Insured All-India Delivery';

        if (!name || !/^[6-9]\d{9}$/.test(phoneDigits) || !address || !city || !/^\d{6}$/.test(pincode) || !state) {
          if (orderFeedbackEl) {
            orderFeedbackEl.hidden = false;
            orderFeedbackEl.className = 'enquiry-feedback enquiry-feedback--error';
            orderFeedbackEl.textContent =
              'Please fill in recipient name, a valid 10-digit Indian mobile number, complete address, city, 6-digit pin code, and state.';
          }
          return;
        }

        const totals = computeBagTotals();
        const lines = [
          'ONLINE JEWELLERY ORDER — MILEY JEWELLERS (ALL-INDIA DELIVERY)',
          '',
          'Items:'
        ];

        bag.forEach(function (item, idx) {
          const est = pricing.calculateEstimate(item.metal, item.purity, item.weight, item.qty, getItemEstimateOpts(item));
          lines.push(
            (idx + 1) +
              '. ' +
              item.name +
              (item.note ? ' (' + item.note + ')' : '') +
              ' | Purity: ' +
              pricing.getPurityLabel(item.metal, item.purity) +
              ' | Weight: ' +
              item.weight +
              ' g | Qty: ' +
              item.qty +
              ' | Price: ' +
              pricing.formatInr(est.total) +
              (item.giftMessage ? ' | Gift Note: "' + item.giftMessage + '"' : '')
          );
        });

        const cartOrderNote = document.getElementById('cart-order-note');
        const extraOrderNote = cartOrderNote && cartOrderNote.value ? cartOrderNote.value.trim() : '';
        const mkPct = pricing.getMakingChargePct ? pricing.getMakingChargePct() : 4;
        const gstPct = pricing.getGstPct ? pricing.getGstPct() : 3;

        lines.push('');
        lines.push('Metal Value Subtotal: ' + pricing.formatInr(totals.metalSum));
        lines.push('Making Charges (From ' + mkPct + '%): ' + pricing.formatInr(totals.makingSum));
        lines.push('Indicative GST (' + gstPct + '%): ' + pricing.formatInr(totals.gstSum));
        lines.push('Estimated Total: ' + pricing.formatInr(totals.grandSum));
        lines.push('Delivery / Payment Mode: ' + payMode);
        if (extraOrderNote) {
          lines.push('Order / Offer Note: ' + extraOrderNote);
        }
        lines.push('');
        lines.push('Customer Details:');
        lines.push('Name: ' + name);
        lines.push('Mobile: ' + phoneDigits);
        lines.push('Address: ' + address + ', ' + city + ', ' + state + ' - ' + pincode);

        const waUrl = 'https://wa.me/918250404335?text=' + encodeURIComponent(lines.join('\n'));
        window.open(waUrl, '_blank', 'noopener,noreferrer');

        if (orderFeedbackEl) {
          orderFeedbackEl.hidden = false;
          orderFeedbackEl.className = 'enquiry-feedback enquiry-feedback--success';
          orderFeedbackEl.textContent = 'Order summary prepared for ' + city + ' (' + pincode + ')! ';
          const waAnchor = document.createElement('a');
          waAnchor.href = waUrl;
          waAnchor.target = '_blank';
          waAnchor.rel = 'noopener noreferrer';
          waAnchor.textContent = 'Open WhatsApp order confirmation \u2192';
          orderFeedbackEl.appendChild(waAnchor);
        }
      });
    }

    // Online Customizer section (#order-online) on index.html
    const designSelect = document.getElementById('order-design-select');
    const metalBtns = Array.prototype.slice.call(document.querySelectorAll('[data-order-metal]'));
    const purityGroup = document.getElementById('order-purity-group');
    const purityLabelEl = document.getElementById('order-purity-label');
    const weightInput = document.getElementById('order-weight-input');
    const weightPresets = Array.prototype.slice.call(document.querySelectorAll('[data-order-weight]'));
    const customNoteInput = document.getElementById('order-custom-note');
    const addToBagBtn = document.getElementById('order-add-to-bag');

    const summaryNameEl = document.getElementById('order-summary-name');
    const calcPurityTagEl = document.getElementById('order-calc-purity-tag');
    const calcWeightTagEl = document.getElementById('order-calc-weight-tag');
    const calcRateEl = document.getElementById('order-calc-rate');
    const calcMetalEl = document.getElementById('order-calc-metal');
    const calcMakingEl = document.getElementById('order-calc-making');
    const calcGstEl = document.getElementById('order-calc-gst');
    const calcTotalEl = document.getElementById('order-calc-total');
    const directWaEl = document.getElementById('order-direct-wa');

    const configState = {
      metal: 'gold',
      purity: '22K',
      weight: 10
    };

    function getActiveDesignName() {
      if (!designSelect || designSelect.value === 'custom') {
        return configState.metal === 'silver' ? 'Custom Silver Jewellery Piece' : 'Custom Gold Jewellery Piece';
      }
      return designSelect.value;
    }

    function renderPurityPills() {
      if (!purityGroup) return;
      purityGroup.textContent = '';
      if (purityLabelEl) {
        purityLabelEl.textContent = configState.metal === 'silver' ? 'Silver Percentage' : 'Gold Karat Purity';
      }
      const opts = pricing.getPurityOptions(configState.metal);
      if (opts.indexOf(configState.purity) === -1 && opts.length) {
        configState.purity = opts[0];
      }
      const defs = opts.map(function (val) {
        if (configState.metal === 'silver') {
          return {
            value: val,
            text: val === '92.5%' ? '92.5% Sterling' : val === '99.9%' ? '99.9% Fine' : val + ' Silver'
          };
        }
        const pctLabel = val === '18K' ? '18K (75%)' : val === '22K' ? '22K (91.6%)' : val === '24K' ? '24K (99.9%)' : val;
        return { value: val, text: pctLabel };
      });

      defs.forEach(function (def) {
        const btn = document.createElement('button');
        btn.type = 'button';
        const active = def.value === configState.purity;
        btn.className = 'order-choice-pill' + (active ? ' is-selected' : '');
        btn.setAttribute('data-order-purity', def.value);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.textContent = def.text;
        btn.addEventListener('click', function () {
          configState.purity = def.value;
          renderPurityPills();
          updateConfigurator();
        });
        purityGroup.appendChild(btn);
      });
    }

    function updateConfigurator() {
      if (!summaryNameEl) return;

      metalBtns.forEach(function (btn) {
        const active = btn.getAttribute('data-order-metal') === configState.metal;
        btn.classList.toggle('is-selected', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      weightPresets.forEach(function (btn) {
        const preset = parseFloat(btn.getAttribute('data-order-weight'));
        btn.classList.toggle('is-selected', Math.abs(preset - configState.weight) < 0.01);
      });

      const designName = getActiveDesignName();
      const purityLabel = pricing.getPurityLabel(configState.metal, configState.purity);
      const est = pricing.calculateEstimate(configState.metal, configState.purity, configState.weight, 1);

      summaryNameEl.textContent = configState.purity + ' ' + designName + ' \u00B7 ' + configState.weight + ' g';
      if (calcPurityTagEl) calcPurityTagEl.textContent = purityLabel;
      if (calcWeightTagEl) calcWeightTagEl.textContent = configState.weight + ' g';
      if (calcRateEl) calcRateEl.textContent = pricing.formatInr(est.ratePerGram) + ' / g';
      if (calcMetalEl) calcMetalEl.textContent = pricing.formatInr(est.metalValue);
      if (calcMakingEl) calcMakingEl.textContent = pricing.formatInr(est.makingCharge);
      if (calcGstEl) calcGstEl.textContent = pricing.formatInr(est.gst);
      if (calcTotalEl) calcTotalEl.textContent = pricing.formatInr(est.total);

      if (directWaEl) {
        const noteText = (customNoteInput && customNoteInput.value || '').trim();
        const msg =
          'Hello Miley Jewellers, I would like to order online (' +
          designName +
          ', Purity: ' +
          purityLabel +
          ', Weight: ' +
          configState.weight +
          ' g, Indicative Estimate: ' +
          pricing.formatInr(est.total) +
          (noteText ? ', Note: ' + noteText : '') +
          ') with all-India delivery.';
        directWaEl.href = 'https://wa.me/918250404335?text=' + encodeURIComponent(msg);
      }
    }

    if (designSelect) {
      designSelect.addEventListener('change', function () {
        const v = String(designSelect.value || '').toLowerCase();
        if (v.indexOf('silver') !== -1) {
          configState.metal = 'silver';
          configState.purity = '92.5%';
        } else if (v !== 'custom') {
          configState.metal = 'gold';
          configState.purity = '22K';
        }
        renderPurityPills();
        updateConfigurator();
      });
    }

    metalBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = btn.getAttribute('data-order-metal') === 'silver' ? 'silver' : 'gold';
        if (configState.metal !== target) {
          configState.metal = target;
          configState.purity = target === 'silver' ? '92.5%' : '22K';
          renderPurityPills();
          updateConfigurator();
        }
      });
    });

    if (weightInput) {
      weightInput.addEventListener('input', function () {
        const parsed = parseFloat(weightInput.value);
        configState.weight = Number.isFinite(parsed) && parsed >= 0.5 ? Math.min(1000, parsed) : 0.5;
        updateConfigurator();
      });
    }

    weightPresets.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const val = parseFloat(btn.getAttribute('data-order-weight'));
        if (Number.isFinite(val) && val > 0) {
          configState.weight = val;
          if (weightInput) weightInput.value = String(val);
          updateConfigurator();
        }
      });
    });

    if (customNoteInput) {
      customNoteInput.addEventListener('input', updateConfigurator);
    }

    if (addToBagBtn) {
      addToBagBtn.addEventListener('click', function () {
        const DESIGN_IMAGES = {
          'Gold Jhumka Earrings': 'assets/img/gold-jhumka-front.webp',
          'Gold Necklace': 'assets/img/gold-necklace-front.webp',
          'Gold Bangles': 'assets/img/gold-bangles-front.webp',
          'Bridal Gold Choker': 'assets/img/bridal-choker-front.webp',
          'Daily Wear Gold Pendant': 'assets/img/daily-pendant-front.webp',
          'Silver Payal': 'assets/img/silver-payal-front.webp',
          'Silver Sindoor Dani': 'assets/img/silver-sindoor-front.webp',
          'Silver Necklace Set': 'assets/img/hero-silver.webp'
        };
        const selectedKey = designSelect ? designSelect.value : 'piece';
        const noteText = (customNoteInput && customNoteInput.value || '').trim();
        addItem(
          {
            id: 'custom-' + selectedKey,
            name: getActiveDesignName(),
            metal: configState.metal,
            category: configState.metal === 'silver' ? 'Silver' : 'Gold',
            purity: configState.purity,
            weight: configState.weight,
            qty: 1,
            image: DESIGN_IMAGES[selectedKey] || '',
            note: noteText
          },
          { notify: true }
        );
      });
    }

    // Dedicated View Cart Page Controller (cart.html)
    const cartContainer = document.getElementById('cart-items-container');
    const cartSummaryRowsEl = document.getElementById('cart-summary-rows');
    const cartBottomCountEl = document.getElementById('cart-bottom-count');
    const cartBottomTotalEl = document.getElementById('cart-bottom-total');
    const cartUndoBanner = document.getElementById('cart-undo-banner');
    const cartUndoText = document.getElementById('cart-undo-text');
    const cartUndoBtn = document.getElementById('cart-undo-btn');
    const cartProceedBtn = document.getElementById('cart-proceed-btn');

    function createSummaryLine(label, value, isTotal) {
      const row = document.createElement('div');
      row.className = 'cart-summary-row' + (isTotal ? ' cart-summary-row--total' : '');
      const span = document.createElement('span');
      span.textContent = label;
      const strong = document.createElement('strong');
      strong.textContent = value;
      row.appendChild(span);
      row.appendChild(strong);
      return row;
    }

    function renderCartPage() {
      updateBadgeCount();
      if (!cartContainer) return;

      cartContainer.textContent = '';

      if (cartUndoBanner) {
        if (lastRemoved && lastRemoved.item) {
          cartUndoBanner.hidden = false;
          if (cartUndoText) {
            cartUndoText.textContent = 'Removed "' + lastRemoved.item.name + '" from your cart.';
          }
        } else {
          cartUndoBanner.hidden = true;
        }
      }

      const totals = computeBagTotals();
      if (cartBottomCountEl) {
        cartBottomCountEl.textContent =
          totals.itemCount + (totals.itemCount === 1 ? ' item' : ' items');
      }
      if (cartBottomTotalEl) {
        cartBottomTotalEl.textContent = pricing.formatInr(totals.grandSum);
      }

      if (cartSummaryRowsEl) {
        const mkPct = pricing.getMakingChargePct ? pricing.getMakingChargePct() : 4;
        const gstPct = pricing.getGstPct ? pricing.getGstPct() : 3;
        cartSummaryRowsEl.textContent = '';
        cartSummaryRowsEl.appendChild(createSummaryLine('Metal Value (All Items)', pricing.formatInr(totals.metalSum), false));
        cartSummaryRowsEl.appendChild(createSummaryLine('Making Charges (From ' + mkPct + '%)', pricing.formatInr(totals.makingSum), false));
        cartSummaryRowsEl.appendChild(createSummaryLine('Indicative GST (' + gstPct + '%)', pricing.formatInr(totals.gstSum), false));
        cartSummaryRowsEl.appendChild(createSummaryLine('Sub Total', pricing.formatInr(totals.metalSum + totals.makingSum + totals.gstSum), false));
        cartSummaryRowsEl.appendChild(createSummaryLine('All-India Insured Delivery', 'Pan-India Available', false));
        cartSummaryRowsEl.appendChild(createSummaryLine('TOTAL (Incl. taxes)', pricing.formatInr(totals.grandSum), true));
      }

      if (!bag.length) {
        const emptyCard = document.createElement('div');
        emptyCard.className = 'cart-empty-state';
        const h2 = document.createElement('h2');
        h2.textContent = 'Your Shopping Cart is Empty';
        const p = document.createElement('p');
        p.textContent =
          'Explore certified 18K, 22K & 24K gold and fine silver collections or customise your own piece for safe all-India delivery.';
        const linkRow = document.createElement('div');
        linkRow.className = 'collection-pills';
        [
          { href: 'gold', label: 'Browse Gold' },
          { href: 'silver', label: 'Browse Silver' },
          { href: 'bridal', label: 'Bridal Edit' },
          { href: 'daily-wear', label: 'Daily Wear' },
          { href: './#order-online', label: 'Customise Online' }
        ].forEach(function (nav) {
          const a = document.createElement('a');
          a.className = 'collection-pill';
          a.href = nav.href;
          a.textContent = nav.label;
          linkRow.appendChild(a);
        });
        emptyCard.appendChild(h2);
        emptyCard.appendChild(p);
        emptyCard.appendChild(linkRow);
        cartContainer.appendChild(emptyCard);
        return;
      }

      bag.forEach(function (item, idx) {
        const card = document.createElement('article');
        card.className = 'cart-item-card';

        const est = pricing.calculateEstimate(item.metal, item.purity, item.weight, item.qty, getItemEstimateOpts(item));
        const main = document.createElement('div');
        main.className = 'cart-item-card__main';

        // Left thumbnail
        const thumb = document.createElement('div');
        thumb.className = 'cart-item-card__thumb';
        if (typeof pricing.createMediaView === 'function') {
          thumb.appendChild(
            pricing.createMediaView(
              {
                name: item.name,
                category: item.category || (item.metal === 'silver' ? 'Silver' : 'Gold'),
                metal: item.metal,
                image: item.image || '',
                sample: true
              },
              false
            )
          );
        }
        main.appendChild(thumb);

        // Middle details + purity & weight edit
        const info = document.createElement('div');
        info.className = 'cart-item-card__info';

        const priceLine = document.createElement('p');
        priceLine.className = 'cart-item-card__price';
        priceLine.textContent = pricing.formatInr(est.total);
        info.appendChild(priceLine);

        const titleEl = document.createElement('h2');
        titleEl.className = 'cart-item-card__name';
        if (item.id && item.id.indexOf('custom-') !== 0) {
          const link = document.createElement('a');
          link.className = 'product-card__title-link';
          link.href = 'product?id=' + encodeURIComponent(item.id);
          link.textContent = item.name;
          titleEl.appendChild(link);
        } else {
          titleEl.textContent = item.name;
        }
        info.appendChild(titleEl);

        const metaEl = document.createElement('p');
        metaEl.className = 'cart-item-card__meta';
        metaEl.textContent =
          pricing.getPurityLabel(item.metal, item.purity) +
          ' \u00B7 Weight: ' +
          item.weight +
          ' g' +
          (item.note ? ' \u00B7 ' + item.note : '');
        info.appendChild(metaEl);

        const specEdit = document.createElement('div');
        specEdit.className = 'cart-item-card__spec-edit';

        // Purity selector inside cart card
        const purityControl = document.createElement('label');
        purityControl.className = 'cart-item-card__inline-control';
        purityControl.textContent = item.metal === 'silver' ? 'Silver %:' : 'Purity:';
        const puritySel = document.createElement('select');
        puritySel.setAttribute('aria-label', 'Change purity for ' + item.name);
        pricing.getPurityOptions(item.metal).forEach(function (optVal) {
          const opt = document.createElement('option');
          opt.value = optVal;
          opt.textContent = optVal;
          if (optVal === item.purity) opt.selected = true;
          puritySel.appendChild(opt);
        });
        puritySel.addEventListener('change', function () {
          bag[idx].purity = puritySel.value;
          saveBag(bag);
          renderCartPage();
        });
        purityControl.appendChild(puritySel);
        specEdit.appendChild(purityControl);

        // Weight input inside cart card
        const weightControl = document.createElement('label');
        weightControl.className = 'cart-item-card__inline-control';
        weightControl.textContent = 'Weight (g):';
        const weightInp = document.createElement('input');
        weightInp.type = 'number';
        weightInp.min = '0.5';
        weightInp.max = '1000';
        weightInp.step = '0.5';
        weightInp.value = String(item.weight);
        weightInp.setAttribute('aria-label', 'Change weight in grams for ' + item.name);
        weightInp.addEventListener('change', function () {
          const parsed = parseFloat(weightInp.value);
          bag[idx].weight = Number.isFinite(parsed) && parsed >= 0.5 ? parsed : 10;
          saveBag(bag);
          renderCartPage();
        });
        weightControl.appendChild(weightInp);
        specEdit.appendChild(weightControl);

        info.appendChild(specEdit);
        main.appendChild(info);

        // Right Qty Stepper + Explicit Remove (×) button matching Tanishq screenshot
        const right = document.createElement('div');
        right.className = 'cart-item-card__right';

        const stepper = document.createElement('div');
        stepper.className = 'qty-stepper';
        const decBtn = document.createElement('button');
        decBtn.type = 'button';
        decBtn.className = 'qty-stepper__btn';
        decBtn.setAttribute('aria-label', 'Decrease quantity of ' + item.name);
        decBtn.textContent = '\u2212';
        decBtn.addEventListener('click', function () {
          const current = Math.max(1, parseInt(bag[idx].qty, 10) || 1);
          if (current > 1) {
            bag[idx].qty = current - 1;
            saveBag(bag);
            renderCartPage();
          }
        });

        const qtySpan = document.createElement('span');
        qtySpan.className = 'qty-stepper__val';
        qtySpan.textContent = String(Math.max(1, parseInt(item.qty, 10) || 1));

        const incBtn = document.createElement('button');
        incBtn.type = 'button';
        incBtn.className = 'qty-stepper__btn';
        incBtn.setAttribute('aria-label', 'Increase quantity of ' + item.name);
        incBtn.textContent = '+';
        incBtn.addEventListener('click', function () {
          const current = Math.max(1, parseInt(bag[idx].qty, 10) || 1);
          bag[idx].qty = Math.min(20, current + 1);
          saveBag(bag);
          renderCartPage();
        });

        stepper.appendChild(decBtn);
        stepper.appendChild(qtySpan);
        stepper.appendChild(incBtn);
        right.appendChild(stepper);

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'cart-item-card__remove';
        removeBtn.setAttribute('aria-label', 'Remove ' + item.name + ' from cart');
        removeBtn.title = 'Remove item';
        removeBtn.textContent = '\u00D7';
        removeBtn.addEventListener('click', function () {
          const removed = bag.splice(idx, 1)[0];
          lastRemoved = { item: removed, index: idx };
          saveBag(bag);
          renderCartPage();
        });
        right.appendChild(removeBtn);

        main.appendChild(right);
        card.appendChild(main);

        // Card Footer: per-item mini breakdown + "+ Add A Gift Message"
        const foot = document.createElement('div');
        foot.className = 'cart-item-card__foot';

        const miniBreakup = document.createElement('span');
        miniBreakup.className = 'cart-item-card__mini-breakup';
        miniBreakup.textContent =
          'Metal ' +
          pricing.formatInr(est.metalValue) +
          ' + Making ' +
          pricing.formatInr(est.makingCharge) +
          ' + GST ' +
          pricing.formatInr(est.gst);
        foot.appendChild(miniBreakup);

        const giftBtn = document.createElement('button');
        giftBtn.type = 'button';
        giftBtn.className = 'cart-gift-toggle';
        const plusBadge = document.createElement('span');
        plusBadge.className = 'cart-gift-toggle__plus';
        plusBadge.textContent = '+';
        const giftLabel = document.createElement('span');
        giftLabel.textContent = item.giftMessage ? 'Edit Gift Message' : 'Add A Gift Message';
        giftBtn.appendChild(plusBadge);
        giftBtn.appendChild(giftLabel);
        foot.appendChild(giftBtn);

        const giftBox = document.createElement('div');
        giftBox.className = 'cart-gift-box';
        giftBox.hidden = !item.giftMessage;
        const giftInput = document.createElement('input');
        giftInput.type = 'text';
        giftInput.className = 'form-control';
        giftInput.value = item.giftMessage || '';
        giftInput.placeholder = 'Write a personal gift message to include with your parcel';
        const giftSaveBtn = document.createElement('button');
        giftSaveBtn.type = 'button';
        giftSaveBtn.className = 'pincode-checker__btn';
        giftSaveBtn.textContent = 'Save';
        giftSaveBtn.addEventListener('click', function () {
          bag[idx].giftMessage = giftInput.value.trim();
          saveBag(bag);
          renderCartPage();
        });
        giftBox.appendChild(giftInput);
        giftBox.appendChild(giftSaveBtn);
        foot.appendChild(giftBox);

        giftBtn.addEventListener('click', function () {
          giftBox.hidden = !giftBox.hidden;
          if (!giftBox.hidden) giftInput.focus();
        });

        card.appendChild(foot);
        cartContainer.appendChild(card);
      });
    }

    if (cartUndoBtn) {
      cartUndoBtn.addEventListener('click', function () {
        if (!lastRemoved || !lastRemoved.item) return;
        const insertAt = Math.min(lastRemoved.index, bag.length);
        bag.splice(insertAt, 0, lastRemoved.item);
        lastRemoved = null;
        saveBag(bag);
        renderCartPage();
      });
    }

    if (cartProceedBtn) {
      cartProceedBtn.addEventListener('click', function (e) {
        const checkoutSec = document.getElementById('cart-checkout-section');
        if (!checkoutSec) return;
        e.preventDefault();
        checkoutSec.scrollIntoView({ behavior: prefersReducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
        const nameEl = document.getElementById('order-name');
        if (nameEl) nameEl.focus({ preventScroll: true });
      });
    }

    bindPincodeChecker('cart-pincode-input', 'cart-pincode-btn', 'cart-pincode-result');
    bindPincodeChecker('pdp-pincode-input', 'pdp-pincode-btn', 'pdp-pincode-result');

    // Dedicated Product Detail Page Controller (product.html)
    async function initProductDetailPage() {
      const pdpTitle = document.getElementById('pdp-title');
      if (!pdpTitle) return;

      const picker = document.getElementById('pdp-design-picker');
      const eyebrow = document.getElementById('pdp-eyebrow');
      const crumbCat = document.getElementById('pdp-crumb-category');
      const crumbName = document.getElementById('pdp-crumb-name');
      const mediaPrimary = document.getElementById('pdp-media-primary');
      const mediaSecondary = document.getElementById('pdp-media-secondary');
      const priceMain = document.getElementById('pdp-price-main');
      const purityGroup = document.getElementById('pdp-purity-group');
      const purityHeading = document.getElementById('pdp-purity-heading');
      const weightInput = document.getElementById('pdp-weight-input');
      const qtyDec = document.getElementById('pdp-qty-dec');
      const qtyInc = document.getElementById('pdp-qty-inc');
      const qtyVal = document.getElementById('pdp-qty-val');
      const noteInput = document.getElementById('pdp-note-input');
      const calcPurity = document.getElementById('pdp-calc-purity');
      const calcRate = document.getElementById('pdp-calc-rate');
      const calcSpec = document.getElementById('pdp-calc-spec');
      const calcMetal = document.getElementById('pdp-calc-metal');
      const calcMaking = document.getElementById('pdp-calc-making');
      const calcGst = document.getElementById('pdp-calc-gst');
      const calcTotal = document.getElementById('pdp-calc-total');
      const waLink = document.getElementById('pdp-wa-link');
      const addCardBtn = document.getElementById('pdp-add-card-btn');

      const barPrice = document.getElementById('pdp-bar-price');
      const barWeight = document.getElementById('pdp-bar-weight');
      const barPurity = document.getElementById('pdp-bar-purity');
      const addToCartBarBtn = document.getElementById('pdp-add-to-cart');

      let catalog = [];
      let activeProduct = null;
      const pdpState = {
        metal: 'gold',
        purity: '22K',
        weight: 10,
        qty: 1
      };

      const CAT_HREF = {
        gold: 'gold',
        silver: 'silver',
        bridal: 'bridal',
        'daily wear': 'daily-wear'
      };

      function syncBarWeightOptions(baseWeight) {
        if (!barWeight) return;
        const presets = [5, 10, 20, 30, 50];
        if (baseWeight && presets.indexOf(baseWeight) === -1) {
          presets.unshift(baseWeight);
        }
        presets.sort(function (a, b) {
          return a - b;
        });
        barWeight.textContent = '';
        presets.forEach(function (w) {
          const opt = document.createElement('option');
          opt.value = String(w);
          opt.textContent = w + ' g';
          if (Math.abs(w - pdpState.weight) < 0.01) opt.selected = true;
          barWeight.appendChild(opt);
        });
      }

      function renderPdpPurityControls() {
        const opts = pricing.getPurityOptions(pdpState.metal);
        if (purityHeading) {
          purityHeading.textContent = pdpState.metal === 'silver' ? 'Select Silver Percentage' : 'Select Gold Purity';
        }
        if (purityGroup) {
          purityGroup.textContent = '';
          opts.forEach(function (val) {
            const btn = document.createElement('button');
            btn.type = 'button';
            const active = val === pdpState.purity;
            btn.className = 'order-choice-pill' + (active ? ' is-selected' : '');
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            btn.textContent = val;
            btn.addEventListener('click', function () {
              pdpState.purity = val;
              renderPdpPurityControls();
              updatePdpBreakdown();
            });
            purityGroup.appendChild(btn);
          });
        }
        if (barPurity) {
          barPurity.textContent = '';
          opts.forEach(function (val) {
            const opt = document.createElement('option');
            opt.value = val;
            opt.textContent = val;
            if (val === pdpState.purity) opt.selected = true;
            barPurity.appendChild(opt);
          });
        }
      }

      function updatePdpBreakdown() {
        if (!activeProduct) return;
        const basePurity = pricing.normalizePurity(pdpState.metal, activeProduct.purity);
        const baseWeight = pricing.parseWeightGrams(activeProduct.weight);
        const est = pricing.calculateEstimate(pdpState.metal, pdpState.purity, pdpState.weight, pdpState.qty, {
          fixedPrice: activeProduct.fixedPrice || null,
          makingPct: activeProduct.makingChargePct !== undefined ? activeProduct.makingChargePct : null,
          basePurity: basePurity,
          baseWeight: baseWeight
        });
        const purityLabel = pricing.getPurityLabel(pdpState.metal, pdpState.purity);
        const totalFormatted = pricing.formatInr(est.total);

        if (priceMain) priceMain.textContent = totalFormatted;
        if (barPrice) barPrice.textContent = totalFormatted;
        if (qtyVal) qtyVal.textContent = String(pdpState.qty);
        if (calcPurity) calcPurity.textContent = purityLabel;
        if (calcRate) {
          calcRate.textContent = est.fixedPriceApplied
            ? pricing.formatInr(est.total / Math.max(1, pdpState.qty)) + ' (Fixed)'
            : pricing.formatInr(est.ratePerGram) + ' / g';
        }
        if (calcSpec) calcSpec.textContent = pdpState.weight + ' g \u00D7 ' + pdpState.qty;
        if (calcMetal) calcMetal.textContent = pricing.formatInr(est.metalValue);
        if (calcMaking) calcMaking.textContent = pricing.formatInr(est.makingCharge);
        if (calcGst) calcGst.textContent = pricing.formatInr(est.gst);
        if (calcTotal) calcTotal.textContent = totalFormatted;

        const pdpTaxNote = document.getElementById('pdp-tax-note');
        const pdpMakingLbl = document.getElementById('pdp-making-label');
        const pdpGstLbl = document.getElementById('pdp-gst-label');
        if (pdpTaxNote) {
          pdpTaxNote.textContent =
            (est.fixedPriceApplied ? 'Fixed price incl. ' : 'Est. total incl. ') +
            est.makingChargePct +
            '% making & ' +
            est.gstPct +
            '% GST';
        }
        if (pdpMakingLbl) pdpMakingLbl.textContent = 'Making Charges (' + est.makingChargePct + '%)';
        if (pdpGstLbl) pdpGstLbl.textContent = 'GST (' + est.gstPct + '%)';

        if (waLink) {
          const noteText = noteInput && noteInput.value ? noteInput.value.trim() : '';
          const msg =
            'Hello Miley Jewellers, I would like to order "' +
            activeProduct.name +
            '" (' +
            purityLabel +
            ', ' +
            pdpState.weight +
            ' g \u00D7 ' +
            pdpState.qty +
            ', Est. ' +
            totalFormatted +
            (noteText ? ', Note: ' + noteText : '') +
            ') with all-India delivery.';
          waLink.href = 'https://wa.me/918250404335?text=' + encodeURIComponent(msg);
        }
      }

      function setActiveProduct(product) {
        activeProduct = product;
        pdpState.metal = pricing.normalizeMetal(product.metal || product.category);
        pdpState.purity = pricing.normalizePurity(pdpState.metal, product.purity);
        pdpState.weight = pricing.parseWeightGrams(product.weight);
        pdpState.qty = 1;

        document.title = product.name + ' | Miley Jewellers Online Showroom';
        const seoDesc =
          product.name +
          ' (' +
          (product.purity || product.metal || 'Certified') +
          ', ' +
          (product.weight || '10 g') +
          ') — transparent pricing, lowest making charges & safe insured all-India delivery from Miley Jewellers Online Showroom.';
        const metaDescEl = document.querySelector('meta[name="description"]');
        if (metaDescEl) metaDescEl.setAttribute('content', seoDesc);
        const ogTitleEl = document.querySelector('meta[property="og:title"]');
        if (ogTitleEl) ogTitleEl.setAttribute('content', document.title);
        const ogDescEl = document.querySelector('meta[property="og:description"]');
        if (ogDescEl) ogDescEl.setAttribute('content', seoDesc);
        const pdpEst = pricing.calculateEstimate(pdpState.metal, pdpState.purity, pdpState.weight, 1, {
          fixedPrice: product.fixedPrice || null,
          makingPct: product.makingChargePct !== undefined ? product.makingChargePct : null
        });
        let absProductImg = '';
        let canonicalHref = '';
        if (window.location.protocol !== 'file:') {
          canonicalHref =
            window.location.origin +
            window.location.pathname.replace(/\.html$/i, '') +
            '?id=' +
            encodeURIComponent(product.id);
          const canonEl = document.querySelector('link[rel="canonical"]');
          if (canonEl) canonEl.setAttribute('href', canonicalHref);
          const ogUrlEl = document.querySelector('meta[property="og:url"]');
          if (ogUrlEl) ogUrlEl.setAttribute('href', canonicalHref);
          if (product.image) {
            try {
              absProductImg = new URL(product.image, window.location.href).href;
              const ogImgEl = document.querySelector('meta[property="og:image"]');
              if (ogImgEl) ogImgEl.setAttribute('content', absProductImg);
            } catch (_urlErr) {
              // Keep existing og:image if relative URL cannot resolve
            }
          }
        }
        let pdpLdEl = document.getElementById('pdp-jsonld');
        if (!pdpLdEl && document.head) {
          pdpLdEl = document.createElement('script');
          pdpLdEl.id = 'pdp-jsonld';
          pdpLdEl.type = 'application/ld+json';
          document.head.appendChild(pdpLdEl);
        }
        if (pdpLdEl) {
          const ldData = {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.name,
            description: seoDesc,
            category: product.category || 'Jewellery',
            material: product.metal || 'Gold',
            brand: { '@type': 'Brand', name: 'Miley Jewellers' },
            offers: {
              '@type': 'Offer',
              priceCurrency: 'INR',
              price: String(pdpEst.total),
              availability: 'https://schema.org/InStock',
              url: canonicalHref || 'https://mileyjewellers.in/product?id=' + encodeURIComponent(product.id),
              seller: { '@type': 'Organization', name: 'Miley Jewellers Online Showroom' }
            }
          };
          if (absProductImg) ldData.image = absProductImg;
          pdpLdEl.textContent = JSON.stringify(ldData);
        }
        pdpTitle.textContent = product.name;
        if (eyebrow) {
          eyebrow.textContent = (product.category || 'Certified Collection') + (product.sample ? ' \u00B7 Sample Preview' : '');
        }
        if (crumbCat) {
          crumbCat.textContent = product.category || 'Collection';
          crumbCat.href = CAT_HREF[String(product.category || '').toLowerCase()] || 'gold';
        }
        if (crumbName) crumbName.textContent = product.name;
        if (weightInput) weightInput.value = String(pdpState.weight);

        if (typeof pricing.createMediaView === 'function') {
          if (mediaPrimary) {
            mediaPrimary.textContent = '';
            const primaryView = pricing.createMediaView(product, false);
            const primaryImg = primaryView.querySelector('img');
            if (primaryImg) primaryImg.loading = 'eager';
            mediaPrimary.appendChild(primaryView);
            const tag = document.createElement('span');
            tag.className = 'pdp-media-tile__tag';
            tag.textContent = 'Front View';
            mediaPrimary.appendChild(tag);
          }
          if (mediaSecondary) {
            mediaSecondary.textContent = '';
            const secondaryView = pricing.createMediaView(product, true);
            secondaryView.removeAttribute('aria-hidden');
            const secondaryImg = secondaryView.querySelector('img');
            if (secondaryImg) {
              secondaryImg.loading = 'eager';
              secondaryImg.alt = (product.name || 'Jewellery piece') + ' close-up detail and finish view';
            }
            mediaSecondary.appendChild(secondaryView);
            const tag2 = document.createElement('span');
            tag2.className = 'pdp-media-tile__tag';
            tag2.textContent = 'Detail & Finish';
            mediaSecondary.appendChild(tag2);
          }
        }

        syncBarWeightOptions(pdpState.weight);
        renderPdpPurityControls();
        updatePdpBreakdown();
      }

      function populateCatalogPicker(list, selectedId) {
        if (!picker || !Array.isArray(list)) return;
        picker.textContent = '';
        list.forEach(function (item) {
          const opt = document.createElement('option');
          opt.value = item.id;
          opt.textContent = item.name + ' (' + item.category + ' \u00B7 ' + item.weight + ')';
          if (selectedId && item.id === selectedId) opt.selected = true;
          picker.appendChild(opt);
        });
      }

      if (window.MileyProducts && window.MileyProducts.isExternalCatalogActive()) {
        catalog = window.MileyProducts.getCatalog();
      } else {
        try {
          const res = await fetch('data/products.json', { headers: { Accept: 'application/json' } });
          const payload = await res.json();
          catalog = Array.isArray(payload) ? payload : payload && Array.isArray(payload.products) ? payload.products : [];
        } catch (_err) {
          catalog = [];
        }
      }

      if (!catalog.length) {
        pdpTitle.textContent = 'Custom Gold / Silver Jewellery Piece';
        catalog = [
          {
            id: 'custom-gold-piece',
            name: 'Custom Gold Jewellery Piece',
            metal: 'Gold',
            category: 'Gold',
            weight: '10 g',
            purity: '22K Gold',
            sample: true
          }
        ];
      }

      const params = new URLSearchParams(window.location.search);
      const requestedId = params.get('id');
      const matched = catalog.find(function (item) {
        return item.id === requestedId;
      });

      if (picker) {
        populateCatalogPicker(catalog, matched ? matched.id : catalog[0].id);
        picker.addEventListener('change', function () {
          const chosen = catalog.find(function (it) {
            return it.id === picker.value;
          });
          if (chosen) {
            setActiveProduct(chosen);
            if (window.location.protocol !== 'file:' && window.history && typeof window.history.replaceState === 'function') {
              const nextPath = window.location.pathname.replace(/\.html$/i, '');
              window.history.replaceState(null, '', nextPath + '?id=' + encodeURIComponent(chosen.id));
            }
          }
        });
      }

      setActiveProduct(matched || catalog[0]);

      document.addEventListener('miley:catalogready', function (e) {
        if (!Array.isArray(e.detail) || !e.detail.length) return;
        catalog = e.detail;
        const currentId = (activeProduct && activeProduct.id) || requestedId;
        const nextMatch =
          catalog.find(function (item) {
            return item.id === currentId;
          }) || catalog[0];
        populateCatalogPicker(catalog, nextMatch.id);
        setActiveProduct(nextMatch);
      });

      if (weightInput) {
        weightInput.addEventListener('input', function () {
          const parsed = parseFloat(weightInput.value);
          pdpState.weight = Number.isFinite(parsed) && parsed >= 0.5 ? Math.min(1000, parsed) : 0.5;
          updatePdpBreakdown();
        });
      }

      if (barWeight) {
        barWeight.addEventListener('change', function () {
          const parsed = parseFloat(barWeight.value);
          if (Number.isFinite(parsed) && parsed >= 0.5) {
            pdpState.weight = parsed;
            if (weightInput) weightInput.value = String(parsed);
            updatePdpBreakdown();
          }
        });
      }

      if (barPurity) {
        barPurity.addEventListener('change', function () {
          pdpState.purity = barPurity.value;
          renderPdpPurityControls();
          updatePdpBreakdown();
        });
      }

      if (qtyDec) {
        qtyDec.addEventListener('click', function () {
          pdpState.qty = Math.max(1, pdpState.qty - 1);
          updatePdpBreakdown();
        });
      }

      if (qtyInc) {
        qtyInc.addEventListener('click', function () {
          pdpState.qty = Math.min(20, pdpState.qty + 1);
          updatePdpBreakdown();
        });
      }

      if (noteInput) {
        noteInput.addEventListener('input', updatePdpBreakdown);
      }

      function handlePdpAdd(btnEl) {
        if (!activeProduct) return;
        const noteText = noteInput && noteInput.value ? noteInput.value.trim() : '';
        addItem(
          {
            id: activeProduct.id,
            name: activeProduct.name,
            metal: pdpState.metal,
            category: activeProduct.category || '',
            purity: pdpState.purity,
            weight: pdpState.weight,
            qty: pdpState.qty,
            fixedPrice: activeProduct.fixedPrice || null,
            makingPct: activeProduct.makingChargePct !== undefined ? activeProduct.makingChargePct : null,
            basePurity: pricing.normalizePurity(pdpState.metal, activeProduct.purity),
            baseWeight: pricing.parseWeightGrams(activeProduct.weight),
            image: activeProduct.image || '',
            hoverImage: activeProduct.hoverImage || '',
            note: noteText || (activeProduct.category ? activeProduct.category + ' Collection' : '')
          },
          { notify: true }
        );
        if (btnEl) {
          const orig = btnEl.textContent;
          btnEl.textContent = 'Added to Cart \u2713';
          window.setTimeout(function () {
            btnEl.textContent = orig;
          }, 1600);
        }
      }

      if (addToCartBarBtn) {
        addToCartBarBtn.addEventListener('click', function () {
          handlePdpAdd(addToCartBarBtn);
        });
      }
      if (addCardBtn) {
        addCardBtn.addEventListener('click', function () {
          handlePdpAdd(addCardBtn);
        });
      }

      document.addEventListener('miley:ratesready', function () {
        renderPdpPurityControls();
        updatePdpBreakdown();
      });
    }

    renderPurityPills();
    updateConfigurator();
    renderBag();
    renderCartPage();
    initProductDetailPage();

    document.addEventListener('miley:catalogready', function (e) {
      if (!Array.isArray(e.detail) || !e.detail.length) return;
      let changed = false;
      bag = bag.map(function (bagItem) {
        const fresh = e.detail.find(function (p) {
          return p.id === bagItem.id;
        });
        if (!fresh) return bagItem;
        changed = true;
        return Object.assign({}, bagItem, {
          name: fresh.name,
          image: fresh.image || bagItem.image,
          hoverImage: fresh.hoverImage || bagItem.hoverImage,
          fixedPrice: fresh.fixedPrice || null,
          makingPct: fresh.makingChargePct !== undefined ? fresh.makingChargePct : null,
          basePurity: pricing.normalizePurity(bagItem.metal, fresh.purity),
          baseWeight: pricing.parseWeightGrams(fresh.weight)
        });
      });
      if (changed) {
        saveBag(bag);
        renderBag();
        renderCartPage();
      }
    });

    document.addEventListener('miley:ratesready', function () {
      renderPurityPills();
      updateConfigurator();
      renderBag();
      renderCartPage();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    guardPreloaderTimeout();
    if (window.MileyAnimations && window.MileyAnimations.init) {
      window.MileyAnimations.init();
    }
    lenisInstance = initSmoothScroll();
    initStickyHeader();
    initMobileDrawer();
    heroController = initHeroSlides();
    initOrderSystem();
    initAnchorLinks();
    initLiveRates();
    initTestimonialsSlider();
    initGalleryLightbox();
    initFaqAccordion();
    initStoreStatusBadge();
    initEnquiryForm();
  });
})();
