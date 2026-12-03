/* ==========================================================================
   Miley Jewellers — Lightweight Supabase Client (Auth, Storefront Sync & Media)
   Zero-dependency browser wrapper over Supabase Auth, PostgREST, and Storage.
   ========================================================================== */

(function () {
  'use strict';

  const SUPABASE_URL = 'https://jdtoxltbsjxnyibllofk.supabase.co';
  const SUPABASE_ANON_KEY =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpkdG94bHRic2p4bnlpYmxsb2ZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxODI1NDYsImV4cCI6MjExMTc1ODU0Nn0._2kTHuP9deoq4Gvfoi_LCcPFxsGrFdzsd9Wyes82kis';
  const MEDIA_BUCKET = 'jewellery-media';
  const SESSION_KEY = 'miley_sb_session_v1';

  /**
   * Read persisted auth session safely from localStorage.
   */
  function getStoredSession() {
    try {
      const raw = window.localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.access_token ? parsed : null;
    } catch (_err) {
      return null;
    }
  }

  /**
   * Persist auth session safely in localStorage.
   */
  function setStoredSession(session) {
    try {
      if (!session) {
        window.localStorage.removeItem(SESSION_KEY);
      } else {
        window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      }
    } catch (_err) {
      // Ignore storage quota errors
    }
  }

  /**
   * Build standard Supabase API headers.
   */
  function buildHeaders(token, extra) {
    const headers = Object.assign(
      {
        apikey: SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + (token || SUPABASE_ANON_KEY)
      },
      extra || {}
    );
    return headers;
  }

  /**
   * Extract readable error message from a Supabase JSON response.
   */
  async function parseErrorMessage(response, fallback) {
    try {
      const text = await response.text();
      if (!text) return fallback || 'Request failed (' + response.status + ')';
      const data = JSON.parse(text);
      return data.error_description || data.msg || data.message || data.hint || fallback || text;
    } catch (_err) {
      return fallback || 'Request failed (' + response.status + ')';
    }
  }

  /**
   * Validate a stored or relative image URL against safe schemes.
   */
  function isSafeMediaUrl(url) {
    if (typeof url !== 'string') return false;
    const trimmed = url.trim();
    if (!trimmed) return false;
    if (/^https:\/\//i.test(trimmed) || /^http:\/\//i.test(trimmed)) return true;
    if (/^assets\/[a-z0-9/_\-.]+$/i.test(trimmed)) return true;
    return false;
  }

  /**
   * Sign in via Supabase password grant and cache session.
   */
  async function signIn(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const res = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: buildHeaders(null, { 'Content-Type': 'application/json' }),
      body: JSON.stringify({ email: cleanEmail, password: String(password || '') })
    });

    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Invalid email or password.'));
    }

    const data = await res.json();
    const session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + (Number(data.expires_in) || 3600),
      user: data.user || null
    };
    setStoredSession(session);
    return session;
  }

  /**
   * Refresh access token when nearing expiry.
   */
  async function getValidSession() {
    const session = getStoredSession();
    if (!session) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (session.expires_at && session.expires_at - 60 > nowSec) {
      return session;
    }

    if (!session.refresh_token) {
      setStoredSession(null);
      return null;
    }

    try {
      const res = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: buildHeaders(null, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({ refresh_token: session.refresh_token })
      });
      if (!res.ok) {
        setStoredSession(null);
        return null;
      }
      const data = await res.json();
      const refreshed = {
        access_token: data.access_token,
        refresh_token: data.refresh_token || session.refresh_token,
        expires_at: Math.floor(Date.now() / 1000) + (Number(data.expires_in) || 3600),
        user: data.user || session.user
      };
      setStoredSession(refreshed);
      return refreshed;
    } catch (_err) {
      return session;
    }
  }

  /**
   * Verify whether the signed-in user is listed in public.shop_owners.
   */
  async function checkIsOwner(sessionInput) {
    const session = sessionInput || (await getValidSession());
    if (!session || !session.access_token || !session.user || !session.user.email) {
      return { isOwner: false, schemaReady: true, email: '' };
    }

    const email = String(session.user.email).trim().toLowerCase();
    const url = SUPABASE_URL + '/rest/v1/shop_owners?select=email';

    const res = await fetch(url, {
      headers: buildHeaders(session.access_token, { Accept: 'application/json' })
    });

    if (res.status === 404) {
      return { isOwner: false, schemaReady: false, email: email };
    }
    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Could not verify owner permissions.'));
    }

    const rows = await res.json();
    const matched =
      Array.isArray(rows) &&
      rows.some(function (row) {
        return String((row && row.email) || '').trim().toLowerCase() === email;
      });
    return { isOwner: matched, schemaReady: true, email: email };
  }

  /**
   * Sign out locally and revoke current token on Supabase Auth.
   */
  async function signOut() {
    const session = getStoredSession();
    setStoredSession(null);
    if (session && session.access_token) {
      try {
        await fetch(SUPABASE_URL + '/auth/v1/logout', {
          method: 'POST',
          headers: buildHeaders(session.access_token, { 'Content-Type': 'application/json' })
        });
      } catch (_err) {
        // Local sign-out already cleared storage
      }
    }
  }

  /**
   * Public read: load store_settings and products from Supabase REST API.
   * Gracefully returns null fields if tables are not created yet.
   */
  async function fetchStoreData() {
    const settingsUrl = SUPABASE_URL + '/rest/v1/store_settings?id=eq.1&select=*';
    const productsUrl = SUPABASE_URL + '/rest/v1/products?select=*&order=sort_order.asc,name.asc';

    try {
      const results = await Promise.all([
        fetch(settingsUrl, { cache: 'no-store', headers: buildHeaders(null, { Accept: 'application/json' }) }),
        fetch(productsUrl, { cache: 'no-store', headers: buildHeaders(null, { Accept: 'application/json' }) })
      ]);

      const settingsRes = results[0];
      const productsRes = results[1];

      if (settingsRes.status === 404 || productsRes.status === 404) {
        return { configured: false, settings: null, products: null };
      }

      if (!settingsRes.ok || !productsRes.ok) {
        return {
          configured: false,
          error: await parseErrorMessage(!settingsRes.ok ? settingsRes : productsRes, 'Could not load store data.'),
          settings: null,
          products: null
        };
      }

      const settingsRows = await settingsRes.json();
      const productRows = await productsRes.json();

      return {
        configured: true,
        settings: Array.isArray(settingsRows) && settingsRows.length ? settingsRows[0] : null,
        products: Array.isArray(productRows) && productRows.length ? productRows : null
      };
    } catch (_err) {
      return { configured: false, settings: null, products: null };
    }
  }

  /**
   * Map a Supabase products table row into storefront product object format.
   */
  function normalizeProductRow(row) {
    if (!row || typeof row !== 'object') return null;
    const fp = Number(row.fixed_price);
    const mp = Number(row.making_charge_pct);
    return {
      id: String(row.id || ''),
      name: String(row.name || 'Jewellery Piece'),
      metal: String(row.metal || 'Gold'),
      category: String(row.category || 'Gold'),
      weight: String(row.weight || '10 g'),
      purity: String(row.purity || '22K Gold'),
      fixedPrice: Number.isFinite(fp) && fp > 0 ? Math.round(fp) : null,
      makingChargePct: Number.isFinite(mp) && mp >= 0 ? mp : null,
      featured: Boolean(row.featured),
      sample: Boolean(row.sample),
      image: isSafeMediaUrl(row.image) ? String(row.image).trim() : '',
      hoverImage: isSafeMediaUrl(row.hover_image) ? String(row.hover_image).trim() : '',
      imageAlt: String(row.image_alt || row.name || ''),
      sortOrder: Number.isFinite(Number(row.sort_order)) ? Number(row.sort_order) : 100
    };
  }

  /**
   * Require a valid authenticated owner token before writing.
   */
  async function requireOwnerToken() {
    const session = await getValidSession();
    if (!session || !session.access_token) {
      throw new Error('Your owner session has expired. Please sign in again.');
    }
    return session.access_token;
  }

  /**
   * Save or update singleton store_settings row (id = 1).
   */
  async function upsertSettings(payload) {
    const token = await requireOwnerToken();
    const row = Object.assign({ id: 1, updated_at: new Date().toISOString() }, payload);

    const res = await fetch(SUPABASE_URL + '/rest/v1/store_settings?on_conflict=id', {
      method: 'POST',
      headers: buildHeaders(token, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation'
      }),
      body: JSON.stringify(row)
    });

    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Could not save store settings.'));
    }

    const rows = await res.json();
    return Array.isArray(rows) && rows[0] ? rows[0] : row;
  }

  /**
   * Insert or update one or many products in public.products.
   */
  async function upsertProducts(items) {
    const token = await requireOwnerToken();
    const list = Array.isArray(items) ? items : [items];
    const stamped = list.map(function (item) {
      return Object.assign({ updated_at: new Date().toISOString() }, item);
    });

    const res = await fetch(SUPABASE_URL + '/rest/v1/products?on_conflict=id', {
      method: 'POST',
      headers: buildHeaders(token, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation'
      }),
      body: JSON.stringify(stamped)
    });

    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Could not save product item.'));
    }

    return await res.json();
  }

  /**
   * Delete a product item by ID from public.products.
   */
  async function deleteProduct(productId) {
    const token = await requireOwnerToken();
    const res = await fetch(
      SUPABASE_URL + '/rest/v1/products?id=eq.' + encodeURIComponent(String(productId || '')),
      {
        method: 'DELETE',
        headers: buildHeaders(token, { Prefer: 'return=minimal' })
      }
    );

    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Could not delete jewellery item.'));
    }
  }

  /**
   * Downscale & compress browser image File/Blob cleanly to WebP before uploading.
   */
  function compressImageToWebp(file, maxDimension) {
    const maxPx = maxDimension || 1400;
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = function () {
        reject(new Error('Could not read selected image file.'));
      };
      reader.onload = function () {
        const img = new Image();
        img.onerror = function () {
          reject(new Error('Selected file is not a valid image.'));
        };
        img.onload = function () {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxPx || h > maxPx) {
            if (w >= h) {
              h = Math.round((h * maxPx) / w);
              w = maxPx;
            } else {
              w = Math.round((w * maxPx) / h);
              h = maxPx;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);

          canvas.toBlob(
            function (webpBlob) {
              if (webpBlob) {
                resolve({ blob: webpBlob, ext: 'webp', contentType: 'image/webp' });
              } else {
                canvas.toBlob(
                  function (jpgBlob) {
                    if (!jpgBlob) {
                      reject(new Error('Could not compress image in browser.'));
                      return;
                    }
                    resolve({ blob: jpgBlob, ext: 'jpg', contentType: 'image/jpeg' });
                  },
                  'image/jpeg',
                  0.88
                );
              }
            },
            'image/webp',
            0.88
          );
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  /**
   * Upload an image file to Supabase Storage bucket 'jewellery-media' and return its public URL.
   */
  async function uploadMediaFile(file, folder) {
    if (!file) throw new Error('No file chosen.');
    const token = await requireOwnerToken();
    const optimized = await compressImageToWebp(file, 1400);

    const safeFolder = String(folder || 'uploads').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'uploads';
    const baseName = String(file.name || 'image')
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-z0-9_-]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase() || 'photo';
    const objectPath = safeFolder + '/' + Date.now() + '-' + baseName + '.' + optimized.ext;

    const uploadUrl = SUPABASE_URL + '/storage/v1/object/' + MEDIA_BUCKET + '/' + objectPath;
    const res = await fetch(uploadUrl, {
      method: 'POST',
      headers: buildHeaders(token, {
        'Content-Type': optimized.contentType,
        'x-upsert': 'true'
      }),
      body: optimized.blob
    });

    if (!res.ok) {
      throw new Error(await parseErrorMessage(res, 'Image upload failed.'));
    }

    return SUPABASE_URL + '/storage/v1/object/public/' + MEDIA_BUCKET + '/' + objectPath;
  }

  window.MileySupabase = {
    url: SUPABASE_URL,
    bucket: MEDIA_BUCKET,
    signIn: signIn,
    signOut: signOut,
    getValidSession: getValidSession,
    checkIsOwner: checkIsOwner,
    fetchStoreData: fetchStoreData,
    normalizeProductRow: normalizeProductRow,
    upsertSettings: upsertSettings,
    upsertProducts: upsertProducts,
    deleteProduct: deleteProduct,
    uploadMediaFile: uploadMediaFile,
    isSafeMediaUrl: isSafeMediaUrl
  };
})();
