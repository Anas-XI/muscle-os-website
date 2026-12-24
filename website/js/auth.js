/**
 * Muscle OS — Lightweight Public Page Helper (js/auth.js)
 *
 * Ensures free public pages (sample chapters, book catalog, free science calculators)
 * never display nagging sign-in walls, while delegating all paid book licensing
 * strictly to MosAccess (assets/js/access-control.js).
 */
(function () {
  'use strict';

  function clearLegacyCalculatorGates() {
    // Only clear legacy #googleGate on free calculator / sample pages, never #poOverlay on paid books
    var gGate = document.getElementById('googleGate');
    if (gGate) gGate.classList.add('gate-hidden');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', clearLegacyCalculatorGates);
  } else {
    clearLegacyCalculatorGates();
  }
})();
