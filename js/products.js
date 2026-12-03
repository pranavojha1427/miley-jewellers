/* ==========================================================================
   Miley Jewellers — Featured Pieces Catalog Renderer & WhatsApp Links
   ========================================================================== */

(function () {
  'use strict';

  const WHATSAPP_NUMBER = '918250404335';
  const DATA_URL = 'data/products.json';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const DEFAULT_GOLD_PURITIES = ['18K', '22K', '24K'];
  const DEFAULT_SILVER_PURITIES = ['80%', '92.5%', '99.9%'];
  const DEFAULT_RATES = {
    gold24k: 12704,
    gold22k: 11645,
    gold18k: 9528,
    silver: 175,
    makingChargePct: 4,
    gstPct: 3,
    goldPurities: DEFAULT_GOLD_PURITIES,
    silverPercentages: DEFAULT_SILVER_PURITIES,
    lastUpdated: '1 Dec 2026'
  };
  const cardUpdaters = [];
  let activeCatalog = [];
  let catalogLoaded = false;

  function parseWeightGrams(weightText) {
    const match = String(weightText || '').match(/(\d+(?:\.\d+)?)/);
    if (!match) return 10;
    const val = parseFloat(match[1]);
    return Number.isFinite(val) && val > 0 ? val : 10;
  }

  function normalizeMetal(metal) {
    return String(metal || '').toLowerCase().indexOf('silver') !== -1 ? 'silver' : 'gold';
  }

  function normalizePurity(metal, rawPurity) {
    const m = normalizeMetal(metal);
    const p = String(rawPurity || '').trim();
    const low = p.toLowerCase();
    if (m === 'silver') {
      if (low.indexOf('999') !== -1 || low.indexOf('99.9') !== -1) return '99.9%';
      if (low.indexOf('925') !== -1 || low.indexOf('92.5') !== -1) return '92.5%';
      const pctMatch = p.match(/(\d+(?:\.\d+)?)\s*%/);
      if (pctMatch) return pctMatch[1] + '%';
      const numMatch = p.match(/^(\d+(?:\.\d+)?)$/);
      if (numMatch) return numMatch[1] + '%';
      if (low.indexOf('80') !== -1) return '80%';
      return '92.5%';
    }
    const karatMatch = p.match(/(\d{1,2})\s*[kK]/);
    if (karatMatch) return karatMatch[1] + 'K';
    if (low.indexOf('18') !== -1) return '18K';
    if (low.indexOf('24') !== -1) return '24K';
    return '22K';
  }

  function getPurityOptions(metal) {
    const r = window.MileyRates || DEFAULT_RATES;
    if (normalizeMetal(metal) === 'silver') {
      if (Array.isArray(r.silverPercentages) && r.silverPercentages.length) {
        return r.silverPercentages;
      }
      return DEFAULT_SILVER_PURITIES;
    }
    if (Array.isArray(r.goldPurities) && r.goldPurities.length) {
      return r.goldPurities;
    }
    return DEFAULT_GOLD_PURITIES;
  }

  function getPurityLabel(metal, purity) {
    const m = normalizeMetal(metal);
    const norm = normalizePurity(m, purity);
    if (m === 'silver') {
      if (norm === '99.9%') return '99.9% Fine Silver';
      if (norm === '92.5%') return '92.5% Sterling Silver';
      return norm + ' Silver';
    }
    return norm + ' Gold';
  }

  function getMakingChargePct(overridePct) {
    const custom = Number(overridePct);
    if (Number.isFinite(custom) && custom >= 0 && overridePct !== null && overridePct !== '') {
      return custom;
    }
    const r = window.MileyRates || DEFAULT_RATES;
    const globalPct = Number(r.makingChargePct);
    return Number.isFinite(globalPct) && globalPct >= 0 ? globalPct : DEFAULT_RATES.makingChargePct;
  }

  function getGstPct() {
    const r = window.MileyRates || DEFAULT_RATES;
    const pct = Number(r.gstPct);
    return Number.isFinite(pct) && pct >= 0 ? pct : DEFAULT_RATES.gstPct;
  }

  function getRatePerGram(metal, purity, ratesInput) {
    const r = ratesInput || window.MileyRates || DEFAULT_RATES;
    const m = normalizeMetal(metal);
    const norm = normalizePurity(m, purity);
    if (m === 'silver') {
      const fineSilver = Number(r.silver) > 0 ? Number(r.silver) : DEFAULT_RATES.silver;
      const pctMatch = norm.match(/(\d+(?:\.\d+)?)/);
      const pct = pctMatch ? parseFloat(pctMatch[1]) : 92.5;
      return Math.round(fineSilver * (Math.min(100, Math.max(1, pct)) / 100));
    }
    const g24 = Number(r.gold24k) > 0 ? Number(r.gold24k) : DEFAULT_RATES.gold24k;
    const g22 = Number(r.gold22k) > 0 ? Number(r.gold22k) : DEFAULT_RATES.gold22k;
    const g18 = Number(r.gold18k) > 0 ? Number(r.gold18k) : Math.round(g24 * (18 / 24));
    if (norm === '24K') return Math.round(g24);
    if (norm === '22K') return Math.round(g22);
    if (norm === '18K') return Math.round(g18);
    const karatMatch = norm.match(/(\d{1,2})/);
    const kVal = karatMatch ? parseInt(karatMatch[1], 10) : 22;
    return Math.round(g24 * (Math.min(24, Math.max(1, kVal)) / 24));
  }

  function calculateEstimate(metal, purity, weightGrams, qty, options) {
    const w = Math.max(0.5, Number(weightGrams) || 10);
    const q = Math.max(1, parseInt(qty, 10) || 1);
    const opts = options && typeof options === 'object' ? options : {};
    const ratesArg = opts.rates || (opts.gold22k || opts.gold24k || opts.silver ? opts : null);
    const makingPct = getMakingChargePct(opts.makingPct);
    const gstPct = getGstPct();

    const rawFixed = Number(opts.fixedPrice);
    const hasFixed = Number.isFinite(rawFixed) && rawFixed > 0;
    const basePurityNorm = opts.basePurity ? normalizePurity(metal, opts.basePurity) : null;
    const activePurityNorm = normalizePurity(metal, purity);
    const samePurity = !basePurityNorm || activePurityNorm === basePurityNorm;
    const sameWeight = !Number.isFinite(Number(opts.baseWeight)) || Math.abs(w - Number(opts.baseWeight)) < 0.01;

    if (hasFixed && samePurity && sameWeight) {
      const total = Math.round(rawFixed * q);
      const preTax = Math.round(total / (1 + gstPct / 100));
      const gst = total - preTax;
      const metalValue = Math.round(preTax / (1 + makingPct / 100));
      const makingCharge = preTax - metalValue;
      return {
        fixedPriceApplied: true,
        ratePerGram: Math.round(metalValue / (w * q)),
        weightGrams: w,
        qty: q,
        metalValue: metalValue,
        makingCharge: makingCharge,
        makingChargePct: makingPct,
        gst: gst,
        gstPct: gstPct,
        total: total
      };
    }

    const ratePerGram = getRatePerGram(metal, purity, ratesArg);
    const metalValue = Math.round(ratePerGram * w * q);
    const makingCharge = Math.round(metalValue * (makingPct / 100));
    const gst = Math.round((metalValue + makingCharge) * (gstPct / 100));
    const total = metalValue + makingCharge + gst;
    return {
      fixedPriceApplied: false,
      ratePerGram: ratePerGram,
      weightGrams: w,
      qty: q,
      metalValue: metalValue,
      makingCharge: makingCharge,
      makingChargePct: makingPct,
      gst: gst,
      gstPct: gstPct,
      total: total
    };
  }

  function formatInr(amount) {
    return '\u20B9' + Math.round(Number(amount) || 0).toLocaleString('en-IN');
  }

  window.MileyPricing = {
    parseWeightGrams: parseWeightGrams,
    normalizeMetal: normalizeMetal,
    normalizePurity: normalizePurity,
    getPurityOptions: getPurityOptions,
    getPurityLabel: getPurityLabel,
    getMakingChargePct: getMakingChargePct,
    getGstPct: getGstPct,
    getRatePerGram: getRatePerGram,
    calculateEstimate: calculateEstimate,
    formatInr: formatInr,
    createMediaView: createMediaView
  };

  /**
   * Build an inline SVG element safely using DOM APIs.
   */
  function createSvgIcon(width, height, paths) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.6');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    paths.forEach(function (spec) {
      const el = document.createElementNS(SVG_NS, spec.tag);
      Object.keys(spec.attrs).forEach(function (attr) {
        el.setAttribute(attr, spec.attrs[attr]);
      });
      svg.appendChild(el);
    });

    return svg;
  }

  /**
   * Build bespoke jewellery silhouette SVG for gradient placeholders.
   */
  function createPlaceholderMotif(category, isAlt) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', '140');
    svg.setAttribute('height', '140');
    svg.setAttribute('viewBox', '0 0 140 140');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const cat = String(category || '').toLowerCase();

    if (cat === 'bridal') {
      const outer = document.createElementNS(SVG_NS, 'path');
      outer.setAttribute('d', isAlt ? 'M26 42c16 48 72 48 88 0' : 'M22 36c20 58 76 58 96 0');
      outer.setAttribute('stroke', 'currentColor');
      outer.setAttribute('stroke-width', '1.25');
      outer.setAttribute('opacity', '0.62');
      svg.appendChild(outer);

      const gem = document.createElementNS(SVG_NS, 'rect');
      gem.setAttribute('x', '70');
      gem.setAttribute('y', isAlt ? '74' : '82');
      gem.setAttribute('width', '16');
      gem.setAttribute('height', '16');
      gem.setAttribute('transform', 'rotate(45 70 ' + (isAlt ? '74' : '82') + ')');
      gem.setAttribute('stroke', 'currentColor');
      gem.setAttribute('stroke-width', '1.25');
      gem.setAttribute('opacity', '0.78');
      svg.appendChild(gem);
    } else if (cat === 'silver') {
      const ring1 = document.createElementNS(SVG_NS, 'circle');
      ring1.setAttribute('cx', '70');
      ring1.setAttribute('cy', '70');
      ring1.setAttribute('r', isAlt ? '26' : '38');
      ring1.setAttribute('stroke', 'currentColor');
      ring1.setAttribute('stroke-width', '1.25');
      ring1.setAttribute('opacity', '0.62');
      svg.appendChild(ring1);

      const ring2 = document.createElementNS(SVG_NS, 'circle');
      ring2.setAttribute('cx', '70');
      ring2.setAttribute('cy', '70');
      ring2.setAttribute('r', isAlt ? '44' : '22');
      ring2.setAttribute('stroke', 'currentColor');
      ring2.setAttribute('stroke-width', '1');
      ring2.setAttribute('opacity', '0.35');
      svg.appendChild(ring2);
    } else {
      const halo = document.createElementNS(SVG_NS, 'circle');
      halo.setAttribute('cx', '70');
      halo.setAttribute('cy', '68');
      halo.setAttribute('r', isAlt ? '30' : '40');
      halo.setAttribute('stroke', 'currentColor');
      halo.setAttribute('stroke-width', '1.1');
      halo.setAttribute('opacity', '0.45');
      svg.appendChild(halo);

      const diamond = document.createElementNS(SVG_NS, 'rect');
      diamond.setAttribute('x', '70');
      diamond.setAttribute('y', isAlt ? '46' : '50');
      diamond.setAttribute('width', isAlt ? '30' : '24');
      diamond.setAttribute('height', isAlt ? '30' : '24');
      diamond.setAttribute('transform', 'rotate(45 70 ' + (isAlt ? '46' : '50') + ')');
      diamond.setAttribute('stroke', 'currentColor');
      diamond.setAttribute('stroke-width', '1.25');
      diamond.setAttribute('opacity', '0.75');
      svg.appendChild(diamond);
    }

    return svg;
  }

  /**
   * Resolve placeholder colour theme based on product metal and category.
   */
  function getPlaceholderTheme(product) {
    const category = String(product.category || '').toLowerCase();
    const metal = String(product.metal || '').toLowerCase();

    if (category === 'bridal') return 'bridal';
    if (metal === 'silver' || category === 'silver') return 'silver';
    return 'gold';
  }

  /**
   * Build either a real lazy WebP <img> (with fallback) or gradient placeholder view.
   */
  function createMediaView(product, isSecondary) {
    const view = document.createElement('div');
    view.className = 'product-card__view ' + (isSecondary ? 'product-card__view--secondary' : 'product-card__view--primary');
    if (isSecondary) {
      view.setAttribute('aria-hidden', 'true');
    }

    const theme = getPlaceholderTheme(product);
    const placeholder = document.createElement('div');
    placeholder.className = 'product-card__placeholder product-card__placeholder--' + theme + (isSecondary ? '-alt' : '');
    placeholder.appendChild(createPlaceholderMotif(product.category, isSecondary));

    const caption = document.createElement('span');
    caption.className = 'product-card__placeholder-caption';
    caption.textContent = (product.sample ? 'Sample · ' : '') + (isSecondary ? 'Detail view' : 'Front view');
    placeholder.appendChild(caption);

    const src = isSecondary ? product.hoverImage : product.image;
    if (typeof src === 'string' && src.trim() !== '') {
      const img = document.createElement('img');
      img.className = 'product-card__img';
      img.src = src.trim();
      img.alt = isSecondary ? '' : (product.imageAlt || product.name || 'Jewellery piece');
      img.width = 508;
      img.height = 571;
      img.loading = 'lazy';
      img.decoding = 'async';

      img.addEventListener('error', function () {
        if (img.parentNode === view) {
          view.removeChild(img);
          view.appendChild(placeholder);
        }
      });

      view.appendChild(img);
      return view;
    }

    view.appendChild(placeholder);
    return view;
  }

  /**
   * Build a prefilled WhatsApp enquiry URL containing the product name and active purity.
   */
  function buildWhatsAppUrl(product, selectedPurity) {
    const purityLabel = selectedPurity ? getPurityLabel(product.metal, selectedPurity) : product.purity;
    const details = [purityLabel, product.weight]
      .filter(function (v) {
        return typeof v === 'string' && v.trim() !== '';
      })
      .join(', ');

    const message =
      'Hello Miley Jewellers, I would like to order / enquire about "' +
      product.name +
      '"' +
      (details ? ' (' + details + ')' : '') +
      ' with all-India delivery. Please confirm availability and final making charges.';

    return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
  }

  /**
   * Create a single detail entry inside <dl class="product-card__meta">.
   */
  function createMetaItem(label, value) {
    const wrap = document.createElement('div');
    wrap.className = 'product-card__meta-item';

    const dt = document.createElement('dt');
    dt.textContent = label;

    const dd = document.createElement('dd');
    dd.textContent = value || '—';

    wrap.appendChild(dt);
    wrap.appendChild(dd);
    return wrap;
  }

  /**
   * Build one featured product card element with purity selection and online buy CTA.
   */
  function createProductCard(product) {
    const card = document.createElement('article');
    card.className = 'product-card';

    const metalType = normalizeMetal(product.metal || product.category);
    const weightGrams = parseWeightGrams(product.weight);
    const basePurity = normalizePurity(metalType, product.purity);
    let selectedPurity = basePurity;
    const productFixedPrice = Number(product.fixedPrice) > 0 ? Math.round(Number(product.fixedPrice)) : null;
    const productMakingPct =
      product.makingChargePct !== null &&
      product.makingChargePct !== undefined &&
      Number.isFinite(Number(product.makingChargePct))
        ? Number(product.makingChargePct)
        : null;

    const productHref = 'product?id=' + encodeURIComponent(product.id || '');

    // Media slot with primary + hover second-image swap
    const media = document.createElement('div');
    media.className = 'product-card__media';
    const mediaLink = document.createElement('a');
    mediaLink.className = 'product-card__media-link';
    mediaLink.href = productHref;
    mediaLink.setAttribute('aria-label', 'Inspect ' + (product.name || 'jewellery piece') + ' details and price breakup');
    mediaLink.appendChild(createMediaView(product, false));
    mediaLink.appendChild(createMediaView(product, true));
    media.appendChild(mediaLink);

    const badges = document.createElement('div');
    badges.className = 'product-card__badges';

    if (product.category) {
      const catBadge = document.createElement('span');
      catBadge.className = 'product-badge';
      catBadge.textContent = product.category;
      badges.appendChild(catBadge);
    }

    if (product.sample === true) {
      const sampleBadge = document.createElement('span');
      sampleBadge.className = 'product-badge product-badge--sample';
      sampleBadge.textContent = 'Sample';
      badges.appendChild(sampleBadge);
    }

    media.appendChild(badges);
    card.appendChild(media);

    // Card body
    const body = document.createElement('div');
    body.className = 'product-card__body';

    const title = document.createElement('h3');
    title.className = 'product-card__title';
    const titleLink = document.createElement('a');
    titleLink.className = 'product-card__title-link';
    titleLink.href = productHref;
    titleLink.textContent = product.name || 'Jewellery Piece';
    title.appendChild(titleLink);
    body.appendChild(title);

    const meta = document.createElement('dl');
    meta.className = 'product-card__meta';
    meta.appendChild(createMetaItem('Metal', product.metal));
    meta.appendChild(createMetaItem('Category', product.category));
    meta.appendChild(createMetaItem('Weight', product.weight));
    const purityMeta = createMetaItem('Purity', getPurityLabel(metalType, selectedPurity));
    const purityMetaVal = purityMeta.querySelector('dd');
    meta.appendChild(purityMeta);
    body.appendChild(meta);

    // Inline purity / silver percentage selector
    const purityBox = document.createElement('div');
    purityBox.className = 'product-purity';

    const purityHeading = document.createElement('span');
    purityHeading.className = 'product-purity__label';
    purityHeading.textContent = metalType === 'silver' ? 'Select Silver Percentage' : 'Select Gold Purity';
    purityBox.appendChild(purityHeading);

    const purityGroup = document.createElement('div');
    purityGroup.className = 'product-purity__pills';
    purityGroup.setAttribute('role', 'group');
    purityGroup.setAttribute(
      'aria-label',
      (metalType === 'silver' ? 'Silver percentage for ' : 'Gold purity for ') + (product.name || 'piece')
    );

    let pillButtons = [];
    function rebuildPurityPills() {
      const purityOptions = getPurityOptions(metalType).slice();
      if (purityOptions.indexOf(selectedPurity) === -1) {
        purityOptions.unshift(selectedPurity);
      }
      purityGroup.textContent = '';
      pillButtons = [];
      purityOptions.forEach(function (opt) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'purity-pill' + (opt === selectedPurity ? ' is-selected' : '');
        btn.textContent = opt;
        btn.setAttribute('aria-pressed', opt === selectedPurity ? 'true' : 'false');
        btn.addEventListener('click', function () {
          selectedPurity = opt;
          updateCardPricing();
        });
        pillButtons.push({ value: opt, el: btn });
        purityGroup.appendChild(btn);
      });
    }
    rebuildPurityPills();

    purityBox.appendChild(purityGroup);
    body.appendChild(purityBox);

    const price = document.createElement('p');
    price.className = 'product-card__price';
    body.appendChild(price);

    const estimateNote = document.createElement('p');
    estimateNote.className = 'product-card__estimate';
    body.appendChild(estimateNote);

    const actions = document.createElement('div');
    actions.className = 'product-card__actions';

    // Primary Add to Cart button
    const buyBtn = document.createElement('button');
    buyBtn.type = 'button';
    buyBtn.className = 'btn btn--gold product-card__buy';
    buyBtn.textContent = 'Add to Cart';
    buyBtn.addEventListener('click', function () {
      if (window.MileyOrder && typeof window.MileyOrder.addItem === 'function') {
        window.MileyOrder.addItem(
          {
            id: product.id || product.name,
            name: product.name || 'Jewellery Piece',
            metal: metalType,
            category: product.category || '',
            purity: selectedPurity,
            weight: weightGrams,
            qty: 1,
            fixedPrice: productFixedPrice,
            makingPct: productMakingPct,
            basePurity: basePurity,
            baseWeight: weightGrams,
            image: product.image || '',
            hoverImage: product.hoverImage || '',
            note: product.category ? product.category + ' Collection' : ''
          },
          { notify: true }
        );
        buyBtn.textContent = 'Added to Cart \u2713';
        window.setTimeout(function () {
          buyBtn.textContent = 'Add to Cart';
        }, 1600);
      } else {
        window.open(buildWhatsAppUrl(product, selectedPurity), '_blank', 'noopener,noreferrer');
      }
    });
    actions.appendChild(buyBtn);

    const viewDetailsLink = document.createElement('a');
    viewDetailsLink.className = 'product-card__view-link';
    viewDetailsLink.href = productHref;
    viewDetailsLink.textContent = 'View Piece & Price Breakup \u2192';
    actions.appendChild(viewDetailsLink);

    // Enquire on WhatsApp button
    const cta = document.createElement('a');
    cta.className = 'btn btn--outline-dark product-card__cta';
    cta.target = '_blank';
    cta.rel = 'noopener noreferrer';
    cta.setAttribute(
      'aria-label',
      'Enquire about ' + (product.name || 'this jewellery piece') + ' on WhatsApp'
    );

    const waIcon = createSvgIcon(16, 16, [
      {
        tag: 'path',
        attrs: {
          d: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z'
        }
      }
    ]);

    const ctaText = document.createElement('span');
    ctaText.textContent = 'Enquire on WhatsApp';

    cta.appendChild(waIcon);
    cta.appendChild(ctaText);
    actions.appendChild(cta);
    body.appendChild(actions);

    function updateCardPricing() {
      rebuildPurityPills();
      pillButtons.forEach(function (item) {
        const active = item.value === selectedPurity;
        item.el.classList.toggle('is-selected', active);
        item.el.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      if (purityMetaVal) {
        purityMetaVal.textContent = getPurityLabel(metalType, selectedPurity);
      }

      const est = calculateEstimate(metalType, selectedPurity, weightGrams, 1, {
        fixedPrice: productFixedPrice,
        makingPct: productMakingPct,
        basePurity: basePurity,
        baseWeight: weightGrams
      });
      if (est.fixedPriceApplied) {
        price.textContent = formatInr(est.total) + ' (' + selectedPurity + ')';
        estimateNote.textContent =
          weightGrams +
          ' g \u00B7 Fixed Online Showroom price (incl. ' +
          est.makingChargePct +
          '% making & ' +
          est.gstPct +
          '% GST)';
      } else {
        price.textContent = 'Est. ' + formatInr(est.total) + ' (' + selectedPurity + ')';
        estimateNote.textContent =
          weightGrams +
          ' g at ' +
          formatInr(est.ratePerGram) +
          '/g + ' +
          est.makingChargePct +
          '% making & ' +
          est.gstPct +
          '% GST';
      }

      cta.href = buildWhatsAppUrl(product, selectedPurity);
    }

    updateCardPricing();
    cardUpdaters.push(updateCardPricing);

    card.appendChild(body);
    return card;
  }

  document.addEventListener('miley:ratesready', function () {
    cardUpdaters.forEach(function (fn) {
      fn();
    });
  });

  /**
   * Render a graceful fallback if products.json cannot be loaded.
   */
  function renderProductsFallback(container) {
    container.textContent = '';

    const box = document.createElement('div');
    box.className = 'products-fallback';

    const msg = document.createElement('p');
    msg.textContent =
      'Our featured catalogue preview could not be loaded right now. Message us on WhatsApp to browse current gold and silver designs.';
    box.appendChild(msg);

    const link = document.createElement('a');
    link.className = 'btn btn--outline-dark';
    link.href =
      'https://wa.me/' +
      WHATSAPP_NUMBER +
      '?text=' +
      encodeURIComponent(
        'Hello Miley Jewellers, please share photos and details of your featured gold and silver jewellery pieces.'
      );
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Request Catalogue on WhatsApp';

    box.appendChild(link);
    container.appendChild(box);
  }

  /**
   * Make horizontal product carousel keyboard-scrollable when overflow is active.
   */
  function syncCarouselKeyboardAccess(grid) {
    function updateTabIndex() {
      if (grid.scrollWidth > grid.clientWidth + 2) {
        grid.setAttribute('tabindex', '0');
      } else {
        grid.removeAttribute('tabindex');
      }
    }

    updateTabIndex();
    window.addEventListener('resize', updateTabIndex, { passive: true });

    grid.addEventListener('keydown', function (e) {
      if (e.target !== grid) return;
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        grid.scrollBy({ left: 280, behavior: behavior });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        grid.scrollBy({ left: -280, behavior: behavior });
      }
    });
  }

  /**
   * Render product cards into #featured-grid from the supplied catalog array.
   */
  function renderFeaturedGrid(rawItems) {
    const grid = document.getElementById('featured-grid');
    if (!grid) return;

    const categoryFilter = (grid.getAttribute('data-category') || '').trim().toLowerCase();
    const featuredOnly = grid.getAttribute('data-featured') === 'true';
    const limitAttr = parseInt(grid.getAttribute('data-limit') || '', 10);

    let items = Array.isArray(rawItems) ? rawItems.slice() : [];
    if (categoryFilter) {
      items = items.filter(function (item) {
        return String(item.category || '').trim().toLowerCase() === categoryFilter;
      });
    } else if (featuredOnly) {
      const featured = items.filter(function (item) {
        return item.featured === true;
      });
      if (featured.length) {
        items = featured;
      }
    }

    if (!Number.isNaN(limitAttr) && limitAttr > 0) {
      items = items.slice(0, limitAttr);
    }

    if (!items.length) {
      renderProductsFallback(grid);
      grid.setAttribute('aria-busy', 'false');
      return;
    }

    cardUpdaters.length = 0;
    const fragment = document.createDocumentFragment();
    items.forEach(function (item) {
      fragment.appendChild(createProductCard(item));
    });

    grid.textContent = '';
    grid.appendChild(fragment);
    grid.setAttribute('aria-busy', 'false');
    syncCarouselKeyboardAccess(grid);

    if (window.MileyAnimations && typeof window.MileyAnimations.revealProducts === 'function') {
      window.MileyAnimations.revealProducts(grid);
    }
  }

  /**
   * Replace catalog data from live Supabase feed and re-render grids.
   */
  function applyExternalCatalog(items) {
    if (!Array.isArray(items) || !items.length) return;
    activeCatalog = items.slice();
    catalogLoaded = true;
    renderFeaturedGrid(activeCatalog);
    document.dispatchEvent(new CustomEvent('miley:catalogready', { detail: activeCatalog }));
  }

  /**
   * Fetch products.json fallback and populate #featured-grid unless live Supabase already populated it.
   */
  async function loadFeaturedProducts() {
    const grid = document.getElementById('featured-grid');
    try {
      const response = await fetch(DATA_URL, { headers: { Accept: 'application/json' } });
      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }

      const payload = await response.json();
      const rawItems = Array.isArray(payload) ? payload : payload && Array.isArray(payload.products) ? payload.products : [];
      if (!catalogLoaded && rawItems.length) {
        activeCatalog = rawItems;
        if (grid) renderFeaturedGrid(activeCatalog);
        document.dispatchEvent(new CustomEvent('miley:catalogready', { detail: activeCatalog }));
      }
    } catch (_err) {
      if (grid && !catalogLoaded) {
        renderProductsFallback(grid);
        grid.setAttribute('aria-busy', 'false');
      }
    }
  }

  window.MileyProducts = {
    getCatalog: function () {
      return activeCatalog.slice();
    },
    isExternalCatalogActive: function () {
      return catalogLoaded;
    },
    applyExternalCatalog: applyExternalCatalog,
    renderFeaturedGrid: renderFeaturedGrid
  };

  document.addEventListener('DOMContentLoaded', loadFeaturedProducts);
})();
