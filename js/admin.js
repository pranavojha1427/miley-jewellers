/* ==========================================================================
   Miley Jewellers — Owner Studio Controller (/admin)
   ========================================================================== */

(function () {
  'use strict';

  const DEFAULT_HERO_SLIDES = [
    {
      key: 'gold',
      mood: 'gold',
      tabLabel: '01 · Gold',
      modelLabel: '01 · Classic Gold',
      caption: 'Certified 18K, 22K & 24K gold jewellery and fine silver jewellery at our Online Showroom—transparent pricing and insured all-India delivery.',
      imageUrl: 'assets/img/hero-gold.webp',
      imageAlt: 'Model wearing Miley Jewellers certified gold jhumkas, necklace, and bangles'
    },
    {
      key: 'diamond',
      mood: 'diamond',
      tabLabel: '02 · Bridal Highlights',
      modelLabel: '02 · Bridal Highlights',
      caption: 'Bridal temple chokers, heirloom haars, and bespoke wedding sets tailored to your preferred gold purity with nationwide insured dispatch.',
      imageUrl: 'assets/img/hero-bridal.webp',
      imageAlt: 'Bride wearing heirloom Miley Jewellers bridal temple gold choker, haar, maang tikka, and bangles'
    },
    {
      key: 'silver',
      mood: 'silver',
      tabLabel: '03 · Silver',
      modelLabel: '03 · Silver',
      caption: 'Pure silver ornaments, oxidized sets, Sindoor Danis, payals, and thoughtful gifting in custom silver percentages delivered across India.',
      imageUrl: 'assets/img/hero-silver.webp',
      imageAlt: 'Model wearing Miley Jewellers handcrafted oxidized silver necklace set and jhumkas'
    }
  ];

  const DEFAULT_GALLERY_ITEMS = [
    {
      title: '01 — Layered Gold Necklace',
      tag: 'Classic Gold',
      shape: 'landscape',
      note: 'Three-strand handcrafted classic gold necklace with filigree drop pendant presented on emerald velvet.',
      imageUrl: 'assets/img/gallery-01.webp',
      imageAlt: 'Three-tier classic gold necklace displayed on emerald velvet bust at Miley Jewellers'
    },
    {
      title: '02 — Hand-Carved Gold Bangles',
      tag: 'Gold Craft',
      shape: 'landscape',
      note: 'Floral engraved traditional gold bangles with beaded borders presented on emerald velvet cushion.',
      imageUrl: 'assets/img/gallery-02.webp',
      imageAlt: 'Pair of floral hand-carved traditional gold bangles on emerald velvet cushion'
    },
    {
      title: '03 — Fine Silver Necklace Set',
      tag: 'Pure Silver',
      shape: 'square',
      note: 'Oxidized floral silver statement necklace paired with handcrafted silver lotus diya and sindoor box.',
      imageUrl: 'assets/img/gallery-03.webp',
      imageAlt: 'Handcrafted silver floral filigree necklace with lotus bowl and sindoor box on emerald velvet'
    },
    {
      title: '04 — Minimalist Gold Solitaire Ring',
      tag: 'Daily Wear',
      shape: 'landscape',
      note: 'Sleek bezel-set gold solitaire ring designed for everyday comfort and quiet radiance.',
      imageUrl: 'assets/img/gallery-04.webp',
      imageAlt: 'Sleek everyday gold solitaire band on round emerald velvet cushion'
    },
    {
      title: '05 — Filigree Gold Kada Pair',
      tag: 'Heirloom Kadas',
      shape: 'square',
      note: 'Openwork botanical gold kadas finished with crimson stone centers and beaded edges.',
      imageUrl: 'assets/img/gallery-05.webp',
      imageAlt: 'Openwork botanical filigree gold kadas with crimson center stones on emerald velvet'
    },
    {
      title: '06 — Royal Bridal Gold Ensemble',
      tag: 'Bridal Edit',
      shape: 'tall',
      note: 'Complete bridal suite featuring layered choker, heirloom gold haram, jhumkas, bangles, and floral ring.',
      imageUrl: 'assets/img/gallery-06.webp',
      imageAlt: 'Full bridal layered gold necklace suite with matching jhumkas, kadas, and ring'
    },
    {
      title: '07 — Artisan Silver Payal Pair',
      tag: 'Sterling Silver',
      shape: 'landscape',
      note: 'Floral-carved silver payals finished with bell ghungroo drops presented on an emerald tray.',
      imageUrl: 'assets/img/gallery-07.webp',
      imageAlt: 'Floral carved silver payal anklets with tiny ghungroo drops on emerald tray'
    },
    {
      title: '08 — Miley Online Showroom Edit',
      tag: 'Online Showroom',
      shape: 'tall',
      note: 'Curated emerald-velvet gold and silver showcases photographed for our Durgapur-based Online Showroom.',
      imageUrl: 'assets/img/gallery-08.webp',
      imageAlt: 'Miley Jewellers curated emerald and gold Online Showroom showcase edit'
    }
  ];

  function createEmptySettings() {
    return {
      id: 1,
      gold_24k: 12704,
      gold_22k: 11645,
      gold_18k: 9528,
      silver: 175,
      making_charge_pct: 4,
      gst_pct: 3,
      gold_purities: ['18K', '22K', '24K'],
      silver_percentages: ['80%', '92.5%', '99.9%'],
      auto_sync_daily: true,
      rate_updated_label: '1 Dec 2026',
      rate_note: 'Indicative Durgapur rates per gram (18K, 22K, 24K Gold & Silver), excluding making charges and GST.',
      our_story_image: 'assets/img/our-story.webp',
      our_story_caption: 'Miley Jewellers · Durgapur, West Bengal',
      hero_slides: DEFAULT_HERO_SLIDES.slice(),
      gallery_items: DEFAULT_GALLERY_ITEMS.slice()
    };
  }

  document.addEventListener('DOMContentLoaded', function () {
    const supa = window.MileySupabase;
    const pricing = window.MileyPricing;
    if (!supa || !pricing) return;

    // Clean /admin URL in address bar without .html
    if (window.location.protocol !== 'file:' && window.history && typeof window.history.replaceState === 'function') {
      const cleanPath = window.location.pathname.replace(/\.html$/i, '');
      if (cleanPath !== window.location.pathname) {
        window.history.replaceState(null, '', cleanPath + window.location.search);
      }
    }

    const toastEl = document.getElementById('admin-toast');
    const loginView = document.getElementById('admin-login-view');
    const dashView = document.getElementById('admin-dashboard-view');
    const signOutBtn = document.getElementById('admin-signout-btn');
    const ownerEmailEl = document.getElementById('admin-owner-email');

    const loginForm = document.getElementById('admin-login-form');
    const emailInput = document.getElementById('admin-email');
    const passInput = document.getElementById('admin-password');
    const authErrorEl = document.getElementById('admin-auth-error');
    const loginSubmitBtn = document.getElementById('admin-login-submit');

    const schemaWarnEl = document.getElementById('admin-schema-warning');
    const seedBannerEl = document.getElementById('admin-seed-banner');
    const seedBtn = document.getElementById('admin-seed-btn');
    const refreshBtn = document.getElementById('admin-refresh-btn');

    const tabBtns = Array.prototype.slice.call(document.querySelectorAll('[data-admin-tab]'));
    const tabPanels = {
      products: document.getElementById('admin-panel-products'),
      hero: document.getElementById('admin-panel-hero'),
      rates: document.getElementById('admin-panel-rates'),
      gallery: document.getElementById('admin-panel-gallery'),
      story: document.getElementById('admin-panel-story')
    };

    // Products Tab Controls
    const catFilterBtns = Array.prototype.slice.call(document.querySelectorAll('[data-cat-filter]'));
    const addProductBtn = document.getElementById('admin-add-product-btn');
    const productEditorEl = document.getElementById('admin-product-editor');
    const productForm = document.getElementById('admin-product-form');
    const editorHeading = document.getElementById('admin-editor-heading');
    const productsListEl = document.getElementById('admin-products-list');
    const pCancelBtn = document.getElementById('admin-editor-cancel');
    const pCancelTopBtn = document.getElementById('admin-editor-cancel-top');

    const pId = document.getElementById('adm-p-id');
    const pName = document.getElementById('adm-p-name');
    const pCat = document.getElementById('adm-p-category');
    const pMetal = document.getElementById('adm-p-metal');
    const pFixedPrice = document.getElementById('adm-p-fixed-price');
    const pMaking = document.getElementById('adm-p-making');
    const pWeight = document.getElementById('adm-p-weight');
    const pPurity = document.getElementById('adm-p-purity');
    const pSort = document.getElementById('adm-p-sort');
    const pFeatured = document.getElementById('adm-p-featured');
    const pImageUrl = document.getElementById('adm-p-image');
    const pImagePrev = document.getElementById('adm-p-image-preview');
    const pImageFile = document.getElementById('adm-p-image-file');
    const pHoverUrl = document.getElementById('adm-p-hover');
    const pHoverPrev = document.getElementById('adm-p-hover-preview');
    const pHoverFile = document.getElementById('adm-p-hover-file');
    const pSaveBtn = document.getElementById('adm-p-save-btn');

    // Hero Tab Controls
    const heroListEl = document.getElementById('admin-hero-list');
    const addHeroBtn = document.getElementById('admin-add-hero-btn');
    const saveHeroBtn = document.getElementById('admin-save-hero-btn');

    // Rates & Percentages Tab Controls
    const ratesForm = document.getElementById('admin-rates-form');
    const r24 = document.getElementById('adm-r-24k');
    const r22 = document.getElementById('adm-r-22k');
    const r18 = document.getElementById('adm-r-18k');
    const rSilver = document.getElementById('adm-r-silver');
    const rMaking = document.getElementById('adm-r-making');
    const rGst = document.getElementById('adm-r-gst');
    const rGoldPurities = document.getElementById('adm-r-gold-purities');
    const rSilverPcts = document.getElementById('adm-r-silver-pcts');
    const rUpdated = document.getElementById('adm-r-updated');
    const rAutoSync = document.getElementById('adm-r-autosync');
    const rNote = document.getElementById('adm-r-note');

    // Gallery Tab Controls
    const galleryListEl = document.getElementById('admin-gallery-list');
    const addGalleryBtn = document.getElementById('admin-add-gallery-btn');
    const saveGalleryBtn = document.getElementById('admin-save-gallery-btn');

    // Story Showcase Tab Controls
    const storyForm = document.getElementById('admin-story-form');
    const storyPreview = document.getElementById('adm-story-preview');
    const storyFile = document.getElementById('adm-story-file');
    const storyImgInput = document.getElementById('adm-story-image');
    const storyCapInput = document.getElementById('adm-story-caption');

    const state = {
      activeTab: 'products',
      activeCatFilter: 'All',
      settings: createEmptySettings(),
      products: [],
      heroSlides: DEFAULT_HERO_SLIDES.slice(),
      galleryItems: DEFAULT_GALLERY_ITEMS.slice(),
      pendingDeleteId: null
    };

    let toastTimer = null;
    function showToast(msg, isError) {
      if (!toastEl) return;
      toastEl.hidden = false;
      toastEl.className = 'admin-toast ' + (isError ? 'admin-toast--error' : 'admin-toast--success');
      toastEl.textContent = msg;
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(function () {
        toastEl.hidden = true;
      }, 4200);
    }

    function slugify(text) {
      return (
        String(text || '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'piece-' + Date.now()
      );
    }

    function setPreviewSafe(imgEl, url) {
      if (!imgEl) return;
      imgEl.src = supa.isSafeMediaUrl(url) ? String(url).trim() : 'assets/logo.png';
    }

    function activateTab(tabName) {
      state.activeTab = tabName;
      tabBtns.forEach(function (btn) {
        const active = btn.getAttribute('data-admin-tab') === tabName;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      Object.keys(tabPanels).forEach(function (key) {
        if (tabPanels[key]) {
          tabPanels[key].hidden = key !== tabName;
        }
      });
    }

    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activateTab(btn.getAttribute('data-admin-tab') || 'products');
      });
    });

    function renderRatesForm() {
      const s = state.settings;
      if (r24) r24.value = String(s.gold_24k || 12704);
      if (r22) r22.value = String(s.gold_22k || 11645);
      if (r18) r18.value = String(s.gold_18k || 9528);
      if (rSilver) rSilver.value = String(s.silver || 175);
      if (rMaking) rMaking.value = String(s.making_charge_pct !== undefined ? s.making_charge_pct : 4);
      if (rGst) rGst.value = String(s.gst_pct !== undefined ? s.gst_pct : 3);
      if (rGoldPurities) {
        rGoldPurities.value = (Array.isArray(s.gold_purities) ? s.gold_purities : ['18K', '22K', '24K']).join(', ');
      }
      if (rSilverPcts) {
        rSilverPcts.value = (Array.isArray(s.silver_percentages) ? s.silver_percentages : ['80%', '92.5%', '99.9%']).join(', ');
      }
      if (rUpdated) rUpdated.value = s.rate_updated_label || '';
      if (rAutoSync) rAutoSync.checked = s.auto_sync_daily !== false;
      if (rNote) rNote.value = s.rate_note || '';
    }

    function renderStoryForm() {
      const s = state.settings;
      const imgUrl = s.our_story_image || 'assets/img/our-story.webp';
      if (storyImgInput) storyImgInput.value = imgUrl;
      if (storyCapInput) storyCapInput.value = s.our_story_caption || 'Miley Jewellers · Durgapur, West Bengal';
      setPreviewSafe(storyPreview, imgUrl);
    }

    function renderProductsGrid() {
      if (!productsListEl) return;
      productsListEl.textContent = '';

      catFilterBtns.forEach(function (btn) {
        const active = btn.getAttribute('data-cat-filter') === state.activeCatFilter;
        btn.classList.toggle('is-selected', active);
      });

      const filtered = state.products.filter(function (p) {
        if (state.activeCatFilter === 'All') return true;
        return String(p.category || '').toLowerCase() === state.activeCatFilter.toLowerCase();
      });

      if (!filtered.length) {
        const empty = document.createElement('p');
        empty.className = 'admin-empty-box';
        empty.textContent = 'No jewellery pieces in this category yet. Click "+ Add New Jewel" above to create one.';
        productsListEl.appendChild(empty);
        return;
      }

      filtered.forEach(function (item) {
        const card = document.createElement('article');
        card.className = 'admin-item-card';

        const thumb = document.createElement('div');
        thumb.className = 'admin-item-card__thumb';
        const img = document.createElement('img');
        setPreviewSafe(img, item.image || item.hoverImage);
        img.alt = item.name || 'Jewel preview';
        thumb.appendChild(img);
        card.appendChild(thumb);

        const body = document.createElement('div');
        body.className = 'admin-item-card__body';

        const badges = document.createElement('div');
        badges.className = 'admin-item-card__badges';
        const catPill = document.createElement('span');
        catPill.className = 'admin-pill';
        catPill.textContent = item.category || 'Gold';
        badges.appendChild(catPill);
        if (item.featured) {
          const featPill = document.createElement('span');
          featPill.className = 'admin-pill admin-pill--gold';
          featPill.textContent = 'Featured';
          badges.appendChild(featPill);
        }
        body.appendChild(badges);

        const title = document.createElement('h3');
        title.className = 'admin-item-card__title';
        title.textContent = item.name;
        body.appendChild(title);

        const meta = document.createElement('p');
        meta.className = 'admin-item-card__meta';
        meta.textContent = (item.purity || '') + ' · ' + (item.weight || '');
        body.appendChild(meta);

        const price = document.createElement('p');
        price.className = 'admin-item-card__price';
        if (item.fixedPrice && item.fixedPrice > 0) {
          price.textContent = pricing.formatInr(item.fixedPrice) + ' (Fixed Price)';
        } else {
          const est = pricing.calculateEstimate(item.metal, item.purity, pricing.parseWeightGrams(item.weight), 1);
          price.textContent = 'Auto Est. ' + pricing.formatInr(est.total);
        }
        body.appendChild(price);

        const actions = document.createElement('div');
        actions.className = 'admin-item-card__actions';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn btn--outline-dark admin-btn-sm';
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', function () {
          openProductEditor(item);
        });
        actions.appendChild(editBtn);

        if (state.pendingDeleteId === item.id) {
          const confirmDel = document.createElement('button');
          confirmDel.type = 'button';
          confirmDel.className = 'btn admin-btn-danger admin-btn-sm';
          confirmDel.textContent = 'Confirm Delete';
          confirmDel.addEventListener('click', async function () {
            try {
              confirmDel.disabled = true;
              await supa.deleteProduct(item.id);
              state.pendingDeleteId = null;
              state.products = state.products.filter(function (x) {
                return x.id !== item.id;
              });
              renderProductsGrid();
              showToast('Removed "' + item.name + '" from live store.', false);
            } catch (err) {
              showToast(err.message || 'Delete failed.', true);
              renderProductsGrid();
            }
          });
          const cancelDel = document.createElement('button');
          cancelDel.type = 'button';
          cancelDel.className = 'order-bag-item__remove';
          cancelDel.textContent = 'Cancel';
          cancelDel.addEventListener('click', function () {
            state.pendingDeleteId = null;
            renderProductsGrid();
          });
          actions.appendChild(confirmDel);
          actions.appendChild(cancelDel);
        } else {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'order-bag-item__remove';
          delBtn.textContent = 'Delete';
          delBtn.addEventListener('click', function () {
            state.pendingDeleteId = item.id;
            renderProductsGrid();
          });
          actions.appendChild(delBtn);
        }

        body.appendChild(actions);
        card.appendChild(body);
        productsListEl.appendChild(card);
      });
    }

    function openProductEditor(item) {
      if (!productEditorEl) return;
      productEditorEl.hidden = false;
      const isNew = !item;
      if (editorHeading) {
        editorHeading.textContent = isNew ? 'Add New Jewellery Piece' : 'Edit: ' + item.name;
      }

      if (isNew) {
        const defaultCat = state.activeCatFilter !== 'All' ? state.activeCatFilter : 'Bridal';
        const defaultMetal = defaultCat === 'Silver' ? 'Silver' : 'Gold';
        pId.value = '';
        pName.value = '';
        pCat.value = defaultCat;
        pMetal.value = defaultMetal;
        pFixedPrice.value = '';
        pMaking.value = '';
        pWeight.value = '10 g';
        pPurity.value = defaultMetal === 'Silver' ? '92.5% Sterling Silver' : '22K Gold';
        pSort.value = String((state.products.length + 1) * 10);
        pFeatured.checked = defaultCat === 'Bridal' || defaultCat === 'Gold';
        pImageUrl.value = '';
        pHoverUrl.value = '';
      } else {
        pId.value = item.id;
        pName.value = item.name || '';
        pCat.value = item.category || 'Gold';
        pMetal.value = item.metal || 'Gold';
        pFixedPrice.value = item.fixedPrice && item.fixedPrice > 0 ? String(item.fixedPrice) : '';
        pMaking.value =
          item.makingChargePct !== null && item.makingChargePct !== undefined ? String(item.makingChargePct) : '';
        pWeight.value = item.weight || '10 g';
        pPurity.value = item.purity || '22K Gold';
        pSort.value = String(item.sortOrder || 100);
        pFeatured.checked = Boolean(item.featured);
        pImageUrl.value = item.image || '';
        pHoverUrl.value = item.hoverImage || '';
      }
      setPreviewSafe(pImagePrev, pImageUrl.value);
      setPreviewSafe(pHoverPrev, pHoverUrl.value);
      productEditorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function closeProductEditor() {
      if (productEditorEl) productEditorEl.hidden = true;
    }

    function bindFileUploader(fileInput, urlInput, previewImg, folderName, onUploaded) {
      if (!fileInput) return;
      fileInput.addEventListener('change', async function () {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        try {
          showToast('Compressing & uploading photo...', false);
          const publicUrl = await supa.uploadMediaFile(file, folderName);
          if (urlInput) urlInput.value = publicUrl;
          setPreviewSafe(previewImg, publicUrl);
          if (typeof onUploaded === 'function') onUploaded(publicUrl);
          showToast('Photo uploaded! Remember to click Save to publish.', false);
        } catch (err) {
          showToast(err.message || 'Photo upload failed.', true);
        } finally {
          fileInput.value = '';
        }
      });
    }

    function renderHeroSlidesEditor() {
      if (!heroListEl) return;
      heroListEl.textContent = '';

      state.heroSlides.forEach(function (slide, idx) {
        const card = document.createElement('div');
        card.className = 'admin-editor-card admin-row-card';

        const uploadCol = document.createElement('div');
        uploadCol.className = 'admin-upload-box';
        const prevWrap = document.createElement('div');
        prevWrap.className = 'admin-upload-box__preview admin-upload-box__preview--portrait';
        const prevImg = document.createElement('img');
        setPreviewSafe(prevImg, slide.imageUrl);
        prevImg.alt = slide.tabLabel || 'Hero highlight slide';
        prevWrap.appendChild(prevImg);
        uploadCol.appendChild(prevWrap);

        const uploadLbl = document.createElement('label');
        uploadLbl.className = 'btn btn--outline-dark admin-upload-btn';
        const uploadSpan = document.createElement('span');
        uploadSpan.textContent = 'Upload Photo';
        const fileInp = document.createElement('input');
        fileInp.type = 'file';
        fileInp.accept = 'image/*';
        fileInp.hidden = true;
        uploadLbl.appendChild(uploadSpan);
        uploadLbl.appendChild(fileInp);
        uploadCol.appendChild(uploadLbl);
        card.appendChild(uploadCol);

        const fieldsCol = document.createElement('div');
        fieldsCol.className = 'admin-form-grid';

        function makeField(labelText, inputEl, fullWidth) {
          const wrap = document.createElement('div');
          wrap.className = 'form-field' + (fullWidth ? ' admin-form-grid__full' : '');
          const lbl = document.createElement('label');
          lbl.className = 'form-label';
          lbl.textContent = labelText;
          wrap.appendChild(lbl);
          wrap.appendChild(inputEl);
          return wrap;
        }

        const tabInp = document.createElement('input');
        tabInp.type = 'text';
        tabInp.className = 'form-control';
        tabInp.value = slide.tabLabel || '';
        tabInp.addEventListener('input', function () {
          state.heroSlides[idx].tabLabel = tabInp.value;
          if (!state.heroSlides[idx].modelLabel) state.heroSlides[idx].modelLabel = tabInp.value;
        });

        const moodSel = document.createElement('select');
        moodSel.className = 'form-control form-control--select';
        [
          { val: 'gold', text: 'Classic Gold Emerald' },
          { val: 'diamond', text: 'Bridal Highlights Maroon' },
          { val: 'silver', text: 'Silver Obsidian' }
        ].forEach(function (optDef) {
          const o = document.createElement('option');
          o.value = optDef.val;
          o.textContent = optDef.text;
          if ((slide.mood || 'gold') === optDef.val) o.selected = true;
          moodSel.appendChild(o);
        });
        moodSel.addEventListener('change', function () {
          state.heroSlides[idx].mood = moodSel.value;
        });

        const urlInp = document.createElement('input');
        urlInp.type = 'text';
        urlInp.className = 'form-control';
        urlInp.value = slide.imageUrl || '';
        urlInp.addEventListener('input', function () {
          state.heroSlides[idx].imageUrl = urlInp.value;
          setPreviewSafe(prevImg, urlInp.value);
        });

        bindFileUploader(fileInp, urlInp, prevImg, 'hero', function (newUrl) {
          state.heroSlides[idx].imageUrl = newUrl;
        });

        const capInp = document.createElement('textarea');
        capInp.className = 'form-control form-control--textarea';
        capInp.rows = 2;
        capInp.value = slide.caption || '';
        capInp.addEventListener('input', function () {
          state.heroSlides[idx].caption = capInp.value;
        });

        fieldsCol.appendChild(makeField('Highlight Tab Title', tabInp, false));
        fieldsCol.appendChild(makeField('Background Theme', moodSel, false));
        fieldsCol.appendChild(makeField('Photo URL or Path', urlInp, true));
        fieldsCol.appendChild(makeField('Highlight Description Text', capInp, true));

        if (state.heroSlides.length > 1) {
          const delRow = document.createElement('div');
          delRow.className = 'admin-form-grid__full';
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'order-bag-item__remove';
          delBtn.textContent = 'Delete Slide';
          delBtn.addEventListener('click', function () {
            state.heroSlides.splice(idx, 1);
            renderHeroSlidesEditor();
          });
          delRow.appendChild(delBtn);
          fieldsCol.appendChild(delRow);
        }

        card.appendChild(fieldsCol);
        heroListEl.appendChild(card);
      });
    }

    function renderGalleryEditor() {
      if (!galleryListEl) return;
      galleryListEl.textContent = '';

      state.galleryItems.forEach(function (item, idx) {
        const card = document.createElement('div');
        card.className = 'admin-editor-card admin-gallery-edit-card';

        const prevWrap = document.createElement('div');
        prevWrap.className = 'admin-upload-box__preview';
        const prevImg = document.createElement('img');
        setPreviewSafe(prevImg, item.imageUrl);
        prevImg.alt = item.title || 'Gallery tile';
        prevWrap.appendChild(prevImg);
        card.appendChild(prevWrap);

        const uploadLbl = document.createElement('label');
        uploadLbl.className = 'btn btn--outline-dark admin-upload-btn';
        const uploadSpan = document.createElement('span');
        uploadSpan.textContent = 'Upload Photo';
        const fileInp = document.createElement('input');
        fileInp.type = 'file';
        fileInp.accept = 'image/*';
        fileInp.hidden = true;
        uploadLbl.appendChild(uploadSpan);
        uploadLbl.appendChild(fileInp);
        card.appendChild(uploadLbl);

        function addInput(labelText, val, onChange, asSelect) {
          const wrap = document.createElement('div');
          wrap.className = 'form-field';
          const lbl = document.createElement('label');
          lbl.className = 'form-label';
          lbl.textContent = labelText;
          wrap.appendChild(lbl);
          if (asSelect) {
            const sel = document.createElement('select');
            sel.className = 'form-control form-control--select';
            ['landscape', 'square', 'tall'].forEach(function (sh) {
              const o = document.createElement('option');
              o.value = sh;
              o.textContent = sh.charAt(0).toUpperCase() + sh.slice(1);
              if (val === sh) o.selected = true;
              sel.appendChild(o);
            });
            sel.addEventListener('change', function () {
              onChange(sel.value);
            });
            wrap.appendChild(sel);
            card.appendChild(wrap);
            return sel;
          }
          const inp = document.createElement('input');
          inp.type = 'text';
          inp.className = 'form-control';
          inp.value = val || '';
          inp.addEventListener('input', function () {
            onChange(inp.value);
          });
          wrap.appendChild(inp);
          card.appendChild(wrap);
          return inp;
        }

        const urlInp = addInput('Photo URL / Path', item.imageUrl, function (v) {
          state.galleryItems[idx].imageUrl = v;
          setPreviewSafe(prevImg, v);
        });
        bindFileUploader(fileInp, urlInp, prevImg, 'gallery', function (newUrl) {
          state.galleryItems[idx].imageUrl = newUrl;
        });

        addInput('Title', item.title, function (v) {
          state.galleryItems[idx].title = v;
        });
        addInput('Tag', item.tag, function (v) {
          state.galleryItems[idx].tag = v;
        });
        addInput('Frame Shape', item.shape || 'square', function (v) {
          state.galleryItems[idx].shape = v;
        }, true);
        addInput('Description Note', item.note, function (v) {
          state.galleryItems[idx].note = v;
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'order-bag-item__remove';
        delBtn.textContent = 'Delete Gallery Item';
        delBtn.addEventListener('click', function () {
          state.galleryItems.splice(idx, 1);
          renderGalleryEditor();
        });
        card.appendChild(delBtn);

        galleryListEl.appendChild(card);
      });
    }

    async function loadDashboardData() {
      const res = await supa.fetchStoreData();
      if (schemaWarnEl) schemaWarnEl.hidden = res.configured || Boolean(res.error);
      if (res.error) {
        showToast(res.error, true);
      }

      const needsSeed = res.configured && (!res.settings || !res.products || !res.products.length);
      if (seedBannerEl) seedBannerEl.hidden = !needsSeed;

      if (res.settings) {
        state.settings = Object.assign(createEmptySettings(), res.settings);
        state.heroSlides =
          Array.isArray(res.settings.hero_slides) && res.settings.hero_slides.length
            ? res.settings.hero_slides
            : DEFAULT_HERO_SLIDES.slice();
        state.galleryItems =
          Array.isArray(res.settings.gallery_items) && res.settings.gallery_items.length
            ? res.settings.gallery_items
            : DEFAULT_GALLERY_ITEMS.slice();
      } else {
        state.settings = createEmptySettings();
        state.heroSlides = DEFAULT_HERO_SLIDES.slice();
        state.galleryItems = DEFAULT_GALLERY_ITEMS.slice();
      }

      if (Array.isArray(res.products) && res.products.length) {
        state.products = res.products.map(supa.normalizeProductRow).filter(Boolean);
      } else {
        state.products = [];
      }

      window.MileyRates = {
        gold24k: state.settings.gold_24k,
        gold22k: state.settings.gold_22k,
        gold18k: state.settings.gold_18k,
        silver: state.settings.silver,
        makingChargePct: state.settings.making_charge_pct,
        gstPct: state.settings.gst_pct,
        goldPurities: state.settings.gold_purities,
        silverPercentages: state.settings.silver_percentages
      };

      renderProductsGrid();
      renderHeroSlidesEditor();
      renderRatesForm();
      renderGalleryEditor();
      renderStoryForm();
    }

    async function enterStudio(session) {
      const check = await supa.checkIsOwner(session);
      if (!check.schemaReady) {
        if (loginView) loginView.hidden = true;
        if (dashView) dashView.hidden = false;
        if (signOutBtn) signOutBtn.hidden = false;
        if (ownerEmailEl) ownerEmailEl.textContent = check.email;
        if (schemaWarnEl) schemaWarnEl.hidden = false;
        return;
      }

      if (!check.isOwner) {
        await supa.signOut();
        throw new Error('Access denied: "' + check.email + '" is not in the shop_owners list.');
      }

      if (loginView) loginView.hidden = true;
      if (dashView) dashView.hidden = false;
      if (signOutBtn) signOutBtn.hidden = false;
      if (ownerEmailEl) ownerEmailEl.textContent = check.email;
      await loadDashboardData();
    }

    // Event bindings
    if (loginForm) {
      loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (authErrorEl) authErrorEl.hidden = true;
        loginSubmitBtn.disabled = true;
        loginSubmitBtn.textContent = 'Signing in...';
        try {
          const session = await supa.signIn(emailInput.value, passInput.value);
          await enterStudio(session);
        } catch (err) {
          if (authErrorEl) {
            authErrorEl.hidden = false;
            authErrorEl.textContent = err.message || 'Sign-in failed.';
          }
        } finally {
          loginSubmitBtn.disabled = false;
          loginSubmitBtn.textContent = 'Sign In to Studio';
        }
      });
    }

    if (signOutBtn) {
      signOutBtn.addEventListener('click', async function () {
        await supa.signOut();
        if (dashView) dashView.hidden = true;
        if (loginView) loginView.hidden = false;
        signOutBtn.hidden = true;
        if (passInput) passInput.value = '';
      });
    }

    if (refreshBtn) {
      refreshBtn.addEventListener('click', async function () {
        try {
          await loadDashboardData();
          showToast('Synced latest store data.', false);
        } catch (err) {
          showToast(err.message || 'Could not refresh.', true);
        }
      });
    }

    // One-click import from existing data/products.json & data/rates.json
    if (seedBtn) {
      seedBtn.addEventListener('click', async function () {
        seedBtn.disabled = true;
        seedBtn.textContent = 'Importing...';
        try {
          const [prodRes, rateRes] = await Promise.all([
            fetch('data/products.json', { cache: 'no-store' }),
            fetch('data/rates.json', { cache: 'no-store' })
          ]);
          const prodData = await prodRes.json();
          const rateData = await rateRes.json();
          const list = Array.isArray(prodData.products) ? prodData.products : [];

          const settingsRow = {
            gold_24k: Number(rateData.gold24k) || 12704,
            gold_22k: Number(rateData.gold22k) || 11645,
            gold_18k: Number(rateData.gold18k) || 9528,
            silver: Number(rateData.silver) || 175,
            making_charge_pct: 4,
            gst_pct: 3,
            gold_purities: ['18K', '22K', '24K'],
            silver_percentages: ['80%', '92.5%', '99.9%'],
            auto_sync_daily: true,
            rate_updated_label: rateData.lastUpdated || '1 Dec 2026',
            rate_note: rateData.note || createEmptySettings().rate_note,
            our_story_image: 'assets/img/our-story.webp',
            our_story_caption: 'Miley Jewellers · Durgapur, West Bengal',
            hero_slides: DEFAULT_HERO_SLIDES,
            gallery_items: DEFAULT_GALLERY_ITEMS
          };

          const seedRates = {
            gold24k: settingsRow.gold_24k,
            gold22k: settingsRow.gold_22k,
            gold18k: settingsRow.gold_18k,
            silver: settingsRow.silver
          };

          const productRows = list.map(function (p, i) {
            const est = pricing.calculateEstimate(p.metal, p.purity, pricing.parseWeightGrams(p.weight), 1, seedRates);
            return {
              id: p.id,
              name: p.name,
              metal: p.metal || 'Gold',
              category: p.category || 'Gold',
              weight: p.weight || '10 g',
              purity: p.purity || '22K Gold',
              fixed_price: est.total,
              making_charge_pct: null,
              featured: Boolean(p.featured),
              sample: Boolean(p.sample),
              image: p.image || '',
              hover_image: p.hoverImage || '',
              image_alt: p.imageAlt || p.name,
              sort_order: (i + 1) * 10
            };
          });

          await supa.upsertSettings(settingsRow);
          if (productRows.length) {
            await supa.upsertProducts(productRows);
          }

          await loadDashboardData();
          showToast('Imported all 16 pieces, rates, Bridal Highlights, gallery & showcase portrait!', false);
        } catch (err) {
          showToast(err.message || 'Import failed.', true);
        } finally {
          seedBtn.disabled = false;
          seedBtn.textContent = 'Import Website Data Now';
        }
      });
    }

    catFilterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activeCatFilter = btn.getAttribute('data-cat-filter') || 'All';
        renderProductsGrid();
      });
    });

    if (addProductBtn) {
      addProductBtn.addEventListener('click', function () {
        openProductEditor(null);
      });
    }
    if (pCancelBtn) pCancelBtn.addEventListener('click', closeProductEditor);
    if (pCancelTopBtn) pCancelTopBtn.addEventListener('click', closeProductEditor);

    if (pImageUrl) {
      pImageUrl.addEventListener('input', function () {
        setPreviewSafe(pImagePrev, pImageUrl.value);
      });
    }
    if (pHoverUrl) {
      pHoverUrl.addEventListener('input', function () {
        setPreviewSafe(pHoverPrev, pHoverUrl.value);
      });
    }
    bindFileUploader(pImageFile, pImageUrl, pImagePrev, 'products');
    bindFileUploader(pHoverFile, pHoverUrl, pHoverPrev, 'products');

    if (productForm) {
      productForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        pSaveBtn.disabled = true;
        pSaveBtn.textContent = 'Saving...';
        try {
          const cleanName = pName.value.trim();
          if (!cleanName) throw new Error('Please enter a jewel name.');
          const docId = pId.value.trim() || slugify(cleanName) + '-' + String(Date.now()).slice(-4);
          const fpRaw = pFixedPrice.value.trim();
          const mpRaw = pMaking.value.trim();
          const row = {
            id: docId,
            name: cleanName,
            category: pCat.value || 'Gold',
            metal: pMetal.value || 'Gold',
            fixed_price: fpRaw ? Math.round(Number(fpRaw)) : null,
            making_charge_pct: mpRaw !== '' ? Number(mpRaw) : null,
            weight: pWeight.value.trim() || '10 g',
            purity: pPurity.value.trim() || '22K Gold',
            sort_order: parseInt(pSort.value, 10) || 100,
            featured: Boolean(pFeatured.checked),
            sample: false,
            image: pImageUrl.value.trim(),
            hover_image: pHoverUrl.value.trim(),
            image_alt: cleanName
          };
          await supa.upsertProducts([row]);
          closeProductEditor();
          await loadDashboardData();
          showToast('Saved "' + cleanName + '" live to storefront!', false);
        } catch (err) {
          showToast(err.message || 'Could not save jewellery item.', true);
        } finally {
          pSaveBtn.disabled = false;
          pSaveBtn.textContent = 'Save Jewellery Piece Live';
        }
      });
    }

    if (addHeroBtn) {
      addHeroBtn.addEventListener('click', function () {
        state.heroSlides.push({
          key: 'slide-' + Date.now(),
          mood: 'diamond',
          tabLabel: '0' + (state.heroSlides.length + 1) + ' · Bridal Highlight',
          modelLabel: 'Bridal Highlight',
          caption: 'Handcrafted heirloom gold & bridal showcase available across India.',
          imageUrl: 'assets/img/hero-bridal.webp',
          imageAlt: 'Bridal jewellery highlight'
        });
        renderHeroSlidesEditor();
      });
    }

    if (saveHeroBtn) {
      saveHeroBtn.addEventListener('click', async function () {
        saveHeroBtn.disabled = true;
        saveHeroBtn.textContent = 'Saving...';
        try {
          await supa.upsertSettings({ hero_slides: state.heroSlides });
          showToast('Updated Hero & Bridal Highlights live!', false);
        } catch (err) {
          showToast(err.message || 'Could not save hero highlights.', true);
        } finally {
          saveHeroBtn.disabled = false;
          saveHeroBtn.textContent = 'Save Hero & Bridal Highlights Live';
        }
      });
    }

    if (ratesForm) {
      ratesForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const saveBtn = document.getElementById('admin-save-rates-btn');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Saving...';
        try {
          const goldPurities = rGoldPurities.value
            .split(',')
            .map(function (s) { return s.trim(); })
            .filter(Boolean);
          const silverPcts = rSilverPcts.value
            .split(',')
            .map(function (s) { return s.trim(); })
            .filter(Boolean);

          await supa.upsertSettings({
            gold_24k: Math.round(Number(r24.value) || 12704),
            gold_22k: Math.round(Number(r22.value) || 11645),
            gold_18k: Math.round(Number(r18.value) || 9528),
            silver: Math.round(Number(rSilver.value) || 175),
            making_charge_pct: Number(rMaking.value) >= 0 ? Number(rMaking.value) : 4,
            gst_pct: Number(rGst.value) >= 0 ? Number(rGst.value) : 3,
            gold_purities: goldPurities.length ? goldPurities : ['18K', '22K', '24K'],
            silver_percentages: silverPcts.length ? silverPcts : ['80%', '92.5%', '99.9%'],
            rate_updated_label: rUpdated.value.trim() || 'Updated Today',
            auto_sync_daily: Boolean(rAutoSync.checked),
            rate_note: rNote.value.trim()
          });
          await loadDashboardData();
          showToast('Saved daily rates, making charges & percentages live!', false);
        } catch (err) {
          showToast(err.message || 'Could not save rates & percentages.', true);
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Save Rates & Percentages Live';
        }
      });
    }

    if (addGalleryBtn) {
      addGalleryBtn.addEventListener('click', function () {
        state.galleryItems.push({
          title: '0' + (state.galleryItems.length + 1) + ' — New Miley Showcase',
          tag: 'Bridal Edit',
          shape: 'square',
          note: 'Curated craftsmanship from Miley Jewellers Durgapur.',
          imageUrl: 'assets/img/gallery-06.webp',
          imageAlt: 'Miley Jewellers gallery item'
        });
        renderGalleryEditor();
      });
    }

    if (saveGalleryBtn) {
      saveGalleryBtn.addEventListener('click', async function () {
        saveGalleryBtn.disabled = true;
        saveGalleryBtn.textContent = 'Saving...';
        try {
          await supa.upsertSettings({ gallery_items: state.galleryItems });
          showToast('Saved Miley Gallery live!', false);
        } catch (err) {
          showToast(err.message || 'Could not save gallery.', true);
        } finally {
          saveGalleryBtn.disabled = false;
          saveGalleryBtn.textContent = 'Save Gallery Live';
        }
      });
    }

    if (storyImgInput) {
      storyImgInput.addEventListener('input', function () {
        setPreviewSafe(storyPreview, storyImgInput.value);
      });
    }
    bindFileUploader(storyFile, storyImgInput, storyPreview, 'showcase');

    if (storyForm) {
      storyForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const btn = document.getElementById('admin-save-story-btn');
        btn.disabled = true;
        btn.textContent = 'Saving...';
        try {
          await supa.upsertSettings({
            our_story_image: storyImgInput.value.trim(),
            our_story_caption: storyCapInput.value.trim()
          });
          showToast('Updated Owner Showcase Portrait live!', false);
        } catch (err) {
          showToast(err.message || 'Could not update showcase portrait.', true);
        } finally {
          btn.disabled = false;
          btn.textContent = 'Save Showcase Photo Live';
        }
      });
    }

    // Resume signed-in session automatically on reload
    supa.getValidSession().then(function (session) {
      if (session) {
        enterStudio(session).catch(function (err) {
          if (authErrorEl) {
            authErrorEl.hidden = false;
            authErrorEl.textContent = err.message || 'Please sign in with an owner account.';
          }
        });
      }
    });
  });
})();
