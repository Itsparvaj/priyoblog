// PriyoBlog - menu, search and dark-mode toggles
(function () {
  'use strict';
  function onReady(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }
  function togglePanel(button, panel) {
    if (!button || !panel) return;
    button.addEventListener('click', function (event) {
      event.preventDefault();
      var isOpen = panel.classList.toggle('open');
      button.classList.toggle('active', isOpen);
      button.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen) {
        var input = panel.querySelector('input[type="search"], input[type="text"]');
        if (input) input.focus();
      }
    });
  }
  onReady(function () {
    togglePanel(document.querySelector('.menu-toggle, #menu-toggle, .nav-toggle, [data-menu-toggle]'), document.querySelector('.main-menu, #main-menu, .nav-menu, #nav, [data-menu]'));
    togglePanel(document.querySelector('.search-toggle, #search-toggle, [data-search-toggle]'), document.querySelector('.search-box, #search-box, .search-form, [data-search]'));
    var root = document.documentElement;
    var saved = null;
    try { saved = localStorage.getItem('priyoblog-theme'); } catch (e) {}
    if (saved === 'dark' || (!saved && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      root.classList.add('dark-mode');
      document.body.classList.add('dark-mode');
    }
    var darkToggle = document.querySelector('.dark-mode-toggle, #dark-mode-toggle, .theme-toggle, [data-dark-toggle]');
    if (darkToggle) {
      darkToggle.setAttribute('aria-pressed', root.classList.contains('dark-mode') ? 'true' : 'false');
      darkToggle.addEventListener('click', function (event) {
        event.preventDefault();
        var isDark = root.classList.toggle('dark-mode');
        document.body.classList.toggle('dark-mode', isDark);
        darkToggle.classList.toggle('active', isDark);
        darkToggle.setAttribute('aria-pressed', isDark ? 'true' : 'false');
        try { localStorage.setItem('priyoblog-theme', isDark ? 'dark' : 'light'); } catch (e) {}
      });
    }
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      document.querySelectorAll('.open').forEach(function (el) { el.classList.remove('open'); });
    });
  });
})();
