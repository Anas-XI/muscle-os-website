/**
 * Muscle OS — Local Storage Encoding & Encapsulation Helper (mos-crypto.js)
 *
 * IMPORTANT SECURITY DISCLOSURE:
 * This module performs synchronous client-side XOR + Base64 encoding to encapsulate
 * local UI preferences and non-secret draft inputs stored in browser localStorage.
 * It is NOT cryptographic encryption (such as AES-GCM) and must NEVER be used to
 * protect secrets, passwords, or licensing state.
 *
 * All sensitive authentication, access-code verification, and license tokens are
 * enforced server-side via HTTPS/TLS 1.3 and HS256-signed JWTs on Cloudflare Workers.
 */

(function () {
  'use strict';

  var PREFIX = 'mos_enc_v1:';
  var MASK_KEY = 'MOS-LOCAL-STORAGE-ENCAPSULATION-V1';

  function xorMask(text, key) {
    var result = '';
    for (var i = 0; i < text.length; i++) {
      result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return result;
  }

  function encodeSync(plainText) {
    try {
      var masked = xorMask(plainText, MASK_KEY);
      return PREFIX + btoa(encodeURIComponent(masked));
    } catch (e) {
      return plainText;
    }
  }

  function decodeSync(encodedText) {
    if (typeof encodedText !== 'string' || encodedText.indexOf(PREFIX) !== 0) {
      return encodedText;
    }
    try {
      var raw = atob(encodedText.substring(PREFIX.length));
      var decoded = decodeURIComponent(raw);
      return xorMask(decoded, MASK_KEY);
    } catch (e) {
      return encodedText;
    }
  }

  var mosCrypto = {
    setSecureItem: function (key, value) {
      try {
        var str = (typeof value === 'object' && value !== null) ? JSON.stringify(value) : String(value);
        localStorage.setItem(key, encodeSync(str));
        return true;
      } catch (e) {
        return false;
      }
    },

    getSecureItem: function (key, isJson) {
      try {
        var raw = localStorage.getItem(key);
        if (raw === null) return null;
        var dec = decodeSync(raw);
        if (isJson) {
          try {
            return JSON.parse(dec);
          } catch (pe) {
            return dec;
          }
        }
        return dec;
      } catch (e) {
        return null;
      }
    },

    removeSecureItem: function (key) {
      try {
        localStorage.removeItem(key);
      } catch (e) {}
    },

    encode: function (text) {
      return encodeSync(text);
    },

    decode: function (encoded) {
      return decodeSync(encoded);
    },

    // Backward-compatible method aliases
    encrypt: function (text) {
      return encodeSync(text);
    },

    decrypt: function (encoded) {
      return decodeSync(encoded);
    }
  };

  window.mosCrypto = mosCrypto;
})();
