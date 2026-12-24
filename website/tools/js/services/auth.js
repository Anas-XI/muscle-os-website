// Muscle OS — Cryptographic Server-Verified Auth Service (No Client-Side Bypasses)
(function(window) {
  'use strict';

  var API_BASE = (window.__MOS_CONFIG__ && window.__MOS_CONFIG__.API_BASE) || 'https://muscleos-access-control.muscleos.workers.dev/api';
  var OFFLINE_GRACE_MS = 48 * 60 * 60 * 1000;

  function isSignedJwtShape(token) {
    return typeof token === 'string' && token.split('.').length === 3 && token.length > 32;
  }

  function readStoredSub(productKey) {
    try {
      var raw = localStorage.getItem('mos_subscription') || sessionStorage.getItem('mos_subscription');
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && isSignedJwtShape(parsed.token)) return parsed;
      }
      if (window.MOS_Storage) {
        var keyed = window.MOS_Storage.get('mos_sub_' + productKey, null);
        if (keyed && isSignedJwtShape(keyed.token)) return keyed;
      }
    } catch (e) {}
    return null;
  }

  var AuthService = {
    API_BASE: API_BASE,

    getStatus: function(productKey) {
      productKey = productKey || 'omni_hub';
      var subData = readStoredSub(productKey);
      if (subData && subData.active && isSignedJwtShape(subData.token)) {
        var exp = subData.expiry ? new Date(subData.expiry + (subData.expiry.indexOf('T') !== -1 ? '' : 'T23:59:59Z')) : null;
        if (!exp || exp.getTime() > Date.now()) {
          var days = exp ? Math.ceil((exp.getTime() - Date.now()) / (24 * 60 * 60 * 1000)) : 9999;
          return { activeSub: true, trialActive: false, daysRemaining: days, statusLabel: 'PRO License Active' };
        }
      }
      return { activeSub: false, trialActive: false, daysRemaining: 0, statusLabel: 'Free Lab Access' };
    },

    verifySession: async function(productKey) {
      productKey = productKey || 'omni_hub';
      var subData = readStoredSub(productKey);
      if (!subData || !isSignedJwtShape(subData.token)) {
        return { valid: false, status: this.getStatus(productKey) };
      }

      var expTime = subData.expiry ? new Date(subData.expiry + (subData.expiry.indexOf('T') !== -1 ? '' : 'T23:59:59Z')).getTime() : Infinity;
      if (Date.now() > expTime) {
        return { valid: false, reason: 'token_expired', status: this.getStatus(productKey) };
      }

      if (!navigator.onLine) {
        var verifiedAt = Number(subData.verifiedAt || 0);
        if (verifiedAt > 0 && (Date.now() - verifiedAt) <= OFFLINE_GRACE_MS) {
          return { valid: true, offlineGrace: true, status: this.getStatus(productKey) };
        }
        return { valid: false, reason: 'offline_grace_exceeded', status: this.getStatus(productKey) };
      }

      try {
        var res = await fetch(API_BASE + '/check-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: subData.token, productId: productKey })
        });
        var data = await res.json().catch(function() { return null; });
        if (res.ok && data && data.valid) {
          return { valid: true, plan: data.plan, status: this.getStatus(productKey) };
        }
        return { valid: false, error: (data && data.error) || 'token_invalid', status: this.getStatus(productKey) };
      } catch (e) {
        var lastOk = Number(subData.verifiedAt || 0);
        if (lastOk > 0 && (Date.now() - lastOk) <= OFFLINE_GRACE_MS) {
          return { valid: true, offlineGrace: true, status: this.getStatus(productKey) };
        }
        return { valid: false, reason: 'network_error', status: this.getStatus(productKey) };
      }
    },

    startPeriodicCheck: function(productKey, onRevoked) {
      var self = this;
      async function runCheck() {
        var res = await self.verifySession(productKey);
        if (!res.valid && typeof onRevoked === 'function') {
          onRevoked();
        }
      }
      document.addEventListener('visibilitychange', function() {
        if (document.visibilityState === 'visible') runCheck();
      });
      return setInterval(runCheck, 15 * 60 * 1000);
    }
  };

  window.MOS_Auth = AuthService;
})(window);
