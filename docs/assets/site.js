/* Lingua: la pagina italiana (radice) porta alla versione inglese chi ha il browser
   non italiano alla prima visita, o chi aveva scelto l'inglese; un indirizzo aperto
   esplicitamente (es. /en/) non viene mai cambiato. Il sito funziona anche senza JS. */
(function () {
  var cur = document.currentScript.getAttribute('data-lang');
  var KEY = 'geco-site-lang';
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-set-lang]');
    if (a) set(a.getAttribute('data-set-lang'));
  });
  if (cur === 'it') {
    var saved = get();
    var browserIt = (navigator.language || 'it').toLowerCase().indexOf('it') === 0;
    if (saved === 'en' || (!saved && !browserIt)) { location.replace('en/'); return; }
  }
  set(cur);
})();
