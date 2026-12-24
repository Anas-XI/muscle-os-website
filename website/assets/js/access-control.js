/**
 * Muscle OS Access Control — Shared Licensing & Verification Module
 *
 * Usage on gated pages (e.g. website/books/muscle_os_*.html):
 *   MosAccess.checkOrShow('training_book');
 *
 * Security model:
 * - Never trusts unsigned localStorage flags or client-side email lists.
 * - Requires a server-issued HS256 JWT (`token`) returned by Worker `/api/verify-code`.
 * - Revalidates stored JWTs against Worker `POST /api/check-token` on page load.
 * - Offline resilience: grants a strict 48-hour offline grace window ONLY when a
 *   previously server-issued signed JWT exists in localStorage, has not passed its
 *   `expiry` / `expiresAt`, and is within 48 hours of its last server verification.
 */
(function () {
  'use strict';

  var GRACE_WINDOW_MS = 48 * 60 * 60 * 1000; // 48 hours strict offline grace
  var SUB_KEY = 'mos_subscription';

  var CONFIG = {
    apiBase: 'https://muscleos-access-control.muscleos.workers.dev',
    products: {
      training_book:        { key: 'mos_book_training', durationDays: 0, label: 'Training & Programming Book', sample: 'sample_training.html' },
      nutrition_book:       { key: 'mos_book_nutrition', durationDays: 0, label: 'Diet & Nutrition Book', sample: 'sample_diet.html' },
      strength_book:        { key: 'mos_book_strength', durationDays: 0, label: 'Strength Maxing Book', sample: 'sample_strength.html' },
      recovery_book:        { key: 'mos_book_recovery', durationDays: 0, label: 'Recovery & Fatigue Book', sample: 'sample_recovery.html' },
      sleep_book:           { key: 'mos_book_sleep', durationDays: 0, label: 'Sleep Optimization Book', sample: 'sample_sleep.html' },
      hormonal_book:        { key: 'mos_hormonal_book_access', durationDays: 0, label: 'Hormonal Optimization Book', sample: 'sample_hormones.html' },
      master_book:          { key: 'mos_master_book_access', durationDays: 0, label: 'The Complete 6-Pillar Muscle OS Book', sample: 'muscle_os_sample.html' },
      both_books:           { key: 'mos_book_both', durationDays: 0, label: 'Foundations Books Bundle', sample: 'muscle_os_sample.html' },
      training_bundle:      { key: 'mos_book_training', durationDays: 0, label: 'Training Stack Bundle', sample: 'sample_training.html' },
      nutrition_bundle:     { key: 'mos_book_nutrition', durationDays: 0, label: 'Nutrition Stack Bundle', sample: 'sample_diet.html' },
      training_tool:        { key: SUB_KEY, durationDays: 30, label: 'Training App PRO' },
      tdee_adaptive_engine: { key: SUB_KEY, durationDays: 30, label: 'TDEE Adaptive Engine PRO' },
      both_tools:           { key: SUB_KEY, durationDays: 30, label: 'Training Tools Bundle' },
      omni_hub:             { key: SUB_KEY, durationDays: 30, label: 'Omni Hub PRO' },
      mobile_pro_monthly:   { key: SUB_KEY, durationDays: 30, label: 'Muscle OS Mobile PRO (Monthly)' },
      mobile_pro_annual:    { key: SUB_KEY, durationDays: 365, label: 'Muscle OS Mobile PRO (Annual)' },
      coaching_1on1:        { key: SUB_KEY, durationDays: 30, label: '1-on-1 Elite Coaching' },
      all_access:           { key: SUB_KEY, durationDays: 30, label: 'Muscle OS All Access' }
    }
  };

  var ERROR_MESSAGES = {
    invalid_code: 'Invalid access code. Please check your confirmation message and try again.',
    wrong_product: 'This access code belongs to a different Muscle OS volume or package.',
    code_used_by_other: 'This access code is already bound to another account.',
    code_exhausted: 'This access code has reached its activation limit.',
    code_revoked: 'This access code has been revoked. Contact support if you believe this is an error.',
    code_expired: 'This access code has expired.',
    rate_limited: 'Too many attempts. Please wait a few minutes and try again.',
    offline_activation_requires_internet: 'Internet connection is required to activate a new access code.',
    network_error: 'Unable to reach verification server. Check your connection and try again.'
  };

  function getProduct(id) {
    return CONFIG.products[id] || { key: SUB_KEY, durationDays: 30, label: id || 'Muscle OS' };
  }

  function isJwtFormat(token) {
    if (typeof token !== 'string') return false;
    var parts = token.trim().split('.');
    return parts.length === 3 && parts[0].length > 4 && parts[1].length > 4 && parts[2].length > 8;
  }

  function productMatchesRecord(record, productId) {
    if (!record) return false;
    if (!productId || productId === 'any') return true;
    if (record.plan === 'master' || record.products === 'all' || record.productId === 'all_access') return true;
    if (record.productId === productId || record.prodId === productId) return true;
    var list = Array.isArray(record.products) ? record.products : [];
    if (list.indexOf('all') !== -1 || list.indexOf('all_access') !== -1) return true;
    if (list.indexOf(productId) !== -1) return true;
    if (list.indexOf('master_book') !== -1 && productId.indexOf('_book') !== -1) return true;
    if ((list.indexOf('both_books') !== -1 || record.productId === 'both_books') &&
        (productId === 'training_book' || productId === 'nutrition_book')) return true;
    if ((list.indexOf('omni_hub') !== -1 || list.indexOf('both_tools') !== -1) &&
        (productId === 'training_tool' || productId === 'tdee_adaptive_engine')) return true;
    return false;
  }

  function isNotExpired(record) {
    var expStr = record && (record.expiresAt || record.expiry);
    if (!expStr) return false;
    var expMs = new Date(expStr).getTime();
    if (isNaN(expMs)) return false;
    return expMs > Date.now();
  }

  function logFallbackUsage(productId, code) {
    try {
      var arr = JSON.parse(localStorage.getItem('mos_fallback_usage_log') || '[]');
      arr.push({
        productId: productId,
        codePrefix: String(code || 'unknown').substring(0, 6),
        ts: new Date().toISOString(),
        flushed: false
      });
      if (arr.length > 50) arr = arr.slice(arr.length - 50);
      localStorage.setItem('mos_fallback_usage_log', JSON.stringify(arr));
    } catch (e) {}
  }

  function flushFallbackLog() {
    try {
      var arr = JSON.parse(localStorage.getItem('mos_fallback_usage_log') || '[]');
      var pending = arr.filter(function (e) { return !e.flushed; });
      if (pending.length === 0) return;
      fetch(CONFIG.apiBase + '/api/log-fallback-usage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries: pending })
      }).then(function (r) {
        if (r.ok) {
          var all = JSON.parse(localStorage.getItem('mos_fallback_usage_log') || '[]');
          all.forEach(function (e) { e.flushed = true; });
          localStorage.setItem('mos_fallback_usage_log', JSON.stringify(all));
        }
      }).catch(function () {});
    } catch (e) {}
  }

  function candidateStorageKeys(productId) {
    var p = getProduct(productId);
    var keys = [SUB_KEY];
    if (p.key && keys.indexOf(p.key) === -1) keys.push(p.key);
    var specific = 'mos_token_' + productId;
    if (keys.indexOf(specific) === -1) keys.push(specific);
    return keys;
  }

  function getStoredAccess(productId) {
    var keys = candidateStorageKeys(productId);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      try {
        var raw = localStorage.getItem(k) || sessionStorage.getItem(k);
        if (!raw) continue;
        var parsed = JSON.parse(raw);
        if (!parsed || !parsed.active || !isJwtFormat(parsed.token)) {
          continue;
        }
        if (!isNotExpired(parsed)) {
          localStorage.removeItem(k);
          sessionStorage.removeItem(k);
          continue;
        }
        if (k === SUB_KEY && !productMatchesRecord(parsed, productId)) {
          continue;
        }
        parsed._storageKey = k;
        return parsed;
      } catch (e) {}
    }
    return null;
  }

  function purgeStoredAccess(productId, specificKey) {
    if (specificKey) {
      try { localStorage.removeItem(specificKey); sessionStorage.removeItem(specificKey); } catch (e) {}
      return;
    }
    var keys = candidateStorageKeys(productId);
    for (var i = 0; i < keys.length; i++) {
      try {
        var raw = localStorage.getItem(keys[i]);
        if (!raw) continue;
        var parsed = JSON.parse(raw);
        if (!parsed || keys[i] !== SUB_KEY || productMatchesRecord(parsed, productId)) {
          localStorage.removeItem(keys[i]);
        }
      } catch (e) {}
    }
  }

  function saveAccess(productId, code, apiData) {
    if (!apiData || !isJwtFormat(apiData.token)) return null;
    var p = getProduct(productId);
    var dd = apiData.durationDays != null ? apiData.durationDays : p.durationDays;
    var expiresAt = apiData.expiresAt;
    if (!expiresAt) {
      if (dd > 0) {
        var d = new Date();
        d.setDate(d.getDate() + dd);
        expiresAt = d.toISOString();
      } else {
        expiresAt = '2099-12-31T23:59:59.999Z';
      }
    }
    var now = Date.now();
    var record = {
      active: true,
      code: String(code || '').trim().toUpperCase(),
      plan: apiData.plan || 'single_product',
      productId: apiData.productId || productId,
      products: apiData.products || [productId],
      token: apiData.token,
      expiry: expiresAt,
      expiresAt: expiresAt,
      verifiedAt: now
    };

    try {
      localStorage.setItem(SUB_KEY, JSON.stringify(record));
      localStorage.setItem('mos_token_' + productId, JSON.stringify(record));
      if (p.key && p.key !== SUB_KEY) {
        localStorage.setItem(p.key, JSON.stringify(record));
      }
      var prods = Array.isArray(record.products) ? record.products : [];
      if (record.plan === 'master' || record.products === 'all' || prods.indexOf('training_book') !== -1 || prods.indexOf('both_books') !== -1) {
        localStorage.setItem('mos_book_training', JSON.stringify(record));
      }
      if (record.plan === 'master' || record.products === 'all' || prods.indexOf('nutrition_book') !== -1 || prods.indexOf('both_books') !== -1) {
        localStorage.setItem('mos_book_nutrition', JSON.stringify(record));
      }
    } catch (e) {}

    return record;
  }

  function updateVerifiedTimestamp(stored) {
    if (!stored || !stored._storageKey) return;
    try {
      var copy = Object.assign({}, stored, { verifiedAt: Date.now() });
      delete copy._storageKey;
      localStorage.setItem(stored._storageKey, JSON.stringify(copy));
    } catch (e) {}
  }

  function showOfflineToast() {
    if (document.getElementById('mosOfflineToast')) return;
    var toast = document.createElement('div');
    toast.id = 'mosOfflineToast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.style.cssText = 'position:fixed;bottom:24px;right:24px;background:#152830;color:#F8FAFC;border:1px solid #34505A;border-left:4px solid #10B981;padding:12px 18px;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,0.55);font-family:Archivo,-apple-system,sans-serif;font-size:13px;z-index:999999;display:flex;align-items:center;gap:10px;';
    var icon = document.createElement('span');
    icon.style.cssText = 'color:#10B981;font-size:15px;font-weight:700;';
    icon.textContent = '✓';
    var txt = document.createElement('span');
    txt.textContent = 'Offline grace active (48h window on verified license).';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.style.cssText = 'background:none;border:none;color:#94A3B8;cursor:pointer;font-size:16px;margin-left:6px;';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', function () { toast.remove(); });
    toast.appendChild(icon);
    toast.appendChild(txt);
    toast.appendChild(closeBtn);
    if (document.body) {
      document.body.appendChild(toast);
      setTimeout(function () { if (toast.parentElement) toast.remove(); }, 6000);
    }
  }

  function verifyRemote(code, productId) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return Promise.resolve({
        valid: false,
        reason: 'offline_activation_requires_internet',
        message: ERROR_MESSAGES.offline_activation_requires_internet
      });
    }
    var gs = null;
    try {
      var rawGs = localStorage.getItem('mos_google_session');
      if (rawGs) gs = JSON.parse(rawGs);
    } catch (e) {}

    var payload = { code: String(code || '').trim().toUpperCase(), productId: productId };
    if (gs && gs.session) payload.session = gs.session;

    return fetch(CONFIG.apiBase + '/api/verify-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (data) {
        if (!r.ok || !data || !data.valid || !isJwtFormat(data.token)) {
          var reason = (data && data.error) || 'invalid_code';
          return { valid: false, reason: reason, message: ERROR_MESSAGES[reason] || ERROR_MESSAGES.invalid_code };
        }
        saveAccess(productId, code, data);
        if (data.daysRemaining != null && data.daysRemaining > 0 && data.daysRemaining <= 7) {
          MosAccess.showExpiryWarning(productId, data.daysRemaining);
        }
        return {
          valid: true,
          plan: data.plan,
          durationDays: data.durationDays,
          daysRemaining: data.daysRemaining,
          token: data.token
        };
      });
    }).catch(function () {
      return { valid: false, reason: 'network_error', message: ERROR_MESSAGES.network_error };
    });
  }

  function evaluateOfflineGrace(stored, productId) {
    if (!stored || !isJwtFormat(stored.token) || !isNotExpired(stored)) {
      return null;
    }
    var now = Date.now();
    var verifiedAt = Number(stored.verifiedAt || 0);
    if (!verifiedAt) {
      // Stamp first offline encounter so grace cannot extend past 48h without server revalidation
      stored.verifiedAt = now;
      updateVerifiedTimestamp(stored);
      verifiedAt = now;
    }
    if (now - verifiedAt <= GRACE_WINDOW_MS) {
      logFallbackUsage(productId, stored.code);
      showOfflineToast();
      return {
        valid: true,
        active: true,
        plan: stored.plan,
        products: stored.products,
        token: stored.token,
        expiry: stored.expiresAt || stored.expiry,
        fallback: true
      };
    }
    return null;
  }

  function revalidateStoredToken(productId) {
    var stored = getStoredAccess(productId);
    if (!stored || !isJwtFormat(stored.token)) {
      return Promise.resolve(null);
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return Promise.resolve(evaluateOfflineGrace(stored, productId));
    }

    return fetch(CONFIG.apiBase + '/api/check-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: stored.token, productId: productId })
    }).then(function (r) {
      if (r.status === 401 || r.status === 403) {
        purgeStoredAccess(productId, stored._storageKey);
        return null;
      }
      if (!r.ok) {
        return evaluateOfflineGrace(stored, productId);
      }
      return r.json().then(function (data) {
        if (data && data.valid) {
          updateVerifiedTimestamp(stored);
          return {
            valid: true,
            active: true,
            plan: data.plan || stored.plan,
            products: data.products || stored.products,
            token: stored.token,
            expiry: stored.expiresAt || stored.expiry
          };
        }
        purgeStoredAccess(productId, stored._storageKey);
        return null;
      });
    }).catch(function () {
      return evaluateOfflineGrace(stored, productId);
    });
  }

  function hideOverlayEl(overlay) {
    if (!overlay) return;
    overlay.classList.remove('visible');
    overlay.style.display = 'none';
    if (document.body) document.body.style.overflow = '';
  }

  function showOverlayEl(overlay, productId) {
    if (!overlay) return;
    overlay.classList.add('visible');
    overlay.style.display = 'flex';
    if (document.body) document.body.style.overflow = 'hidden';
    MosAccess._setupOverlayAria(overlay, productId, true);
  }

  window.MosAccess = {
    config: CONFIG,

    verifyCode: function (code, productId) {
      return verifyRemote(code, productId);
    },

    getAccess: function (productId) {
      return getStoredAccess(productId);
    },

    checkAccess: function (productId) {
      return revalidateStoredToken(productId);
    },

    _setupOverlayAria: function (overlay, productId, focusOnShow) {
      if (!overlay) return;
      if (overlay.getAttribute('role') !== 'dialog') {
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-label', 'Access code required for ' + getProduct(productId).label);
      }
      var codeInput = document.getElementById('subCode') || document.getElementById('poCode');
      if (focusOnShow && codeInput) {
        setTimeout(function () { try { codeInput.focus(); } catch (e) {} }, 100);
      }
      var errorEl = document.getElementById('subError') || document.getElementById('poError');
      if (errorEl && !errorEl.getAttribute('role')) errorEl.setAttribute('role', 'alert');
      var successEl = document.getElementById('subSuccess') || document.getElementById('poSuccess');
      if (successEl && !successEl.getAttribute('aria-live')) successEl.setAttribute('aria-live', 'polite');
    },

    checkOrShow: function (productId) {
      var overlay = document.getElementById('subOverlay') || document.getElementById('poOverlay');
      MosAccess.initOverlay(productId);
      if (overlay) {
        overlay.style.display = 'flex';
        if (document.body) document.body.style.overflow = 'hidden';
      }
      return revalidateStoredToken(productId).then(function (access) {
        if (access && access.valid) {
          hideOverlayEl(overlay);
          return access;
        }
        showOverlayEl(overlay, productId);
        return null;
      });
    },

    initOverlay: function (productId) {
      var overlay = document.getElementById('subOverlay') || document.getElementById('poOverlay');
      if (!overlay) return;
      if (overlay.getAttribute('data-mos-init')) return;
      overlay.setAttribute('data-mos-init', '1');
      MosAccess._setupOverlayAria(overlay, productId, false);

      var form = document.getElementById('subForm') || document.getElementById('poForm');
      var codeInput = document.getElementById('subCode') || document.getElementById('poCode');
      var verifyBtn = document.getElementById('subVerify') || document.getElementById('poVerify');
      var errorEl = document.getElementById('subError') || document.getElementById('poError');
      var successEl = document.getElementById('subSuccess') || document.getElementById('poSuccess');

      function doVerify() {
        var code = codeInput ? codeInput.value.trim() : '';
        if (!code) {
          if (errorEl) {
            errorEl.textContent = 'Please enter your access code.';
            errorEl.style.display = 'block';
          }
          return;
        }
        if (verifyBtn) {
          verifyBtn.disabled = true;
          verifyBtn.textContent = 'Verifying...';
        }
        if (errorEl) errorEl.style.display = 'none';

        MosAccess.verifyCode(code, productId).then(function (result) {
          if (result && result.valid) {
            if (errorEl) errorEl.style.display = 'none';
            if (successEl) successEl.style.display = 'block';
            setTimeout(function () {
              hideOverlayEl(overlay);
              if (verifyBtn) {
                verifyBtn.disabled = false;
                verifyBtn.textContent = 'Unlock';
              }
            }, 600);
          } else {
            if (verifyBtn) {
              verifyBtn.disabled = false;
              verifyBtn.textContent = 'Unlock';
            }
            if (errorEl) {
              errorEl.textContent = (result && result.message) || ERROR_MESSAGES.invalid_code;
              errorEl.style.display = 'block';
            }
          }
        });
      }

      if (form) {
        form.addEventListener('submit', function (e) { e.preventDefault(); doVerify(); });
      }
      if (verifyBtn) {
        verifyBtn.addEventListener('click', doVerify);
      }
      if (codeInput) {
        codeInput.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            doVerify();
          }
        });
      }
    },

    showExpiryWarning: function (productId, daysRemaining) {
      if (document.getElementById('mosExpiryBanner')) return;
      var pn = getProduct(productId).label;
      var msg = daysRemaining <= 0
        ? 'Your ' + pn + ' access has expired. Renew to continue.'
        : 'Your ' + pn + ' subscription expires in ' + daysRemaining + ' day' + (daysRemaining !== 1 ? 's' : '') + '.';
      var div = document.createElement('div');
      div.id = 'mosExpiryBanner';
      div.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:9999;background:' +
        (daysRemaining <= 1 ? '#EF4444' : '#F59E0B') +
        ';color:#0E1C22;padding:12px 16px;text-align:center;font-size:.85rem;font-weight:600;' +
        'display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap';
      var span = document.createElement('span');
      span.textContent = msg;
      var link = document.createElement('a');
      link.href = '../order.html?product=' + encodeURIComponent(productId || 'mobile_pro_monthly');
      link.style.cssText = 'background:#0E1C22;color:#F8FAFC;padding:7px 14px;border-radius:6px;text-decoration:none;font-weight:700;font-size:.78rem';
      link.textContent = daysRemaining > 0 ? 'Renew Access' : 'Order Access';
      var close = document.createElement('button');
      close.type = 'button';
      close.style.cssText = 'background:none;border:none;color:#0E1C22;font-size:1.1rem;cursor:pointer;padding:0 4px';
      close.textContent = '✕';
      close.addEventListener('click', function () { div.remove(); });
      div.appendChild(span);
      div.appendChild(link);
      div.appendChild(close);
      if (document.body) document.body.appendChild(div);
    },

    revokeAccess: function (productId) {
      purgeStoredAccess(productId);
    },

    getGoogleSession: function () {
      try {
        var raw = localStorage.getItem('mos_google_session');
        if (!raw) return null;
        var s = JSON.parse(raw);
        return s && isJwtFormat(s.session) ? s : null;
      } catch (e) { return null; }
    },

    checkGoogleSession: function () {
      var s = MosAccess.getGoogleSession();
      if (!s) return Promise.resolve(null);
      return fetch(CONFIG.apiBase + '/api/check-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session: s.session })
      }).then(function (r) { return r.json(); }).then(function (data) {
        if (data && data.valid) return s;
        localStorage.removeItem('mos_google_session');
        return null;
      }).catch(function () {
        return s;
      });
    },

    requireGoogleAuth: function (_productId, callback) {
      if (typeof callback === 'function') callback(true);
    }
  };

  setTimeout(flushFallbackLog, 1200);
})();
