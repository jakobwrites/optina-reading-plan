/* Day / OLED Night theme toggle, shared across all pages. */
(function () {
  'use strict';

  var STORAGE_KEY = 'optina-theme';
  var LIGHT_META = '#7a1f2b';
  var DARK_META = '#000000';
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function readSaved() {
    try {
      var value = window.localStorage.getItem(STORAGE_KEY);
      if (value === 'light' || value === 'dark') return value;
    } catch (err) {
      /* Storage unavailable; fall back to system preference or in-memory state. */
    }
    return null;
  }

  function writeSaved(theme) {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch (err) {
      /* Ignore storage quota or private-mode restrictions. */
    }
  }

  function systemTheme() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function resolveInitial() {
    return readSaved() || systemTheme();
  }

  function updateMeta(theme) {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta && document.head) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? DARK_META : LIGHT_META);
    }
  }

  function syncButton(button, theme) {
    if (!button) return;
    var isDark = theme === 'dark';
    button.setAttribute('aria-checked', isDark ? 'true' : 'false');
    button.title = isDark ? 'Switch to day mode' : 'Switch to OLED night mode';
    var label = button.querySelector('.theme-toggle-text');
    if (label) label.textContent = isDark ? 'Night' : 'Day';
  }

  function applyTheme(theme) {
    var normalized = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', normalized);
    updateMeta(normalized);
    var buttons = document.querySelectorAll('.theme-toggle');
    for (var i = 0; i < buttons.length; i++) {
      syncButton(buttons[i], normalized);
    }
    return normalized;
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        el.setAttribute(k, attrs[k]);
      }
    }
    return el;
  }

  function buildToggle() {
    var wrap = document.createElement('div');
    wrap.className = 'sheet-tools';

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-toggle';
    button.setAttribute('role', 'switch');
    button.setAttribute('aria-label', 'OLED dark mode');

    var text = document.createElement('span');
    text.className = 'theme-toggle-text';
    text.setAttribute('aria-hidden', 'true');

    var track = document.createElement('span');
    track.className = 'theme-toggle-track';
    track.setAttribute('aria-hidden', 'true');

    var thumb = document.createElement('span');
    thumb.className = 'theme-toggle-thumb';

    var sun = svgEl('svg', {
      'class': 'theme-icon theme-icon-sun',
      viewBox: '0 0 24 24',
      width: '14',
      height: '14',
      focusable: 'false'
    });
    sun.appendChild(svgEl('circle', { cx: '12', cy: '12', r: '4.2' }));
    sun.appendChild(svgEl('path', {
      d: 'M12 2.5v2.3M12 19.2v2.3M4.93 4.93l1.63 1.63M17.44 17.44l1.63 1.63M2.5 12h2.3M19.2 12h2.3M4.93 19.07l1.63-1.63M17.44 6.56l1.63-1.63'
    }));

    var moon = svgEl('svg', {
      'class': 'theme-icon theme-icon-moon',
      viewBox: '0 0 24 24',
      width: '14',
      height: '14',
      focusable: 'false'
    });
    moon.appendChild(svgEl('path', {
      d: 'M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z'
    }));

    track.appendChild(thumb);
    track.appendChild(sun);
    track.appendChild(moon);

    button.appendChild(text);
    button.appendChild(track);
    wrap.appendChild(button);

    button.addEventListener('click', function () {
      var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      var next = current === 'dark' ? 'light' : 'dark';
      writeSaved(next);
      applyTheme(next);
    });

    syncButton(button, document.documentElement.getAttribute('data-theme'));
    return wrap;
  }

  function mountToggle() {
    if (document.querySelector('.theme-toggle')) {
      applyTheme(document.documentElement.getAttribute('data-theme') || resolveInitial());
      return;
    }
    var sheet = document.querySelector('.sheet') || document.body;
    if (!sheet) return;
    var anchor = sheet.firstElementChild;
    while (anchor && anchor.classList.contains('corner')) {
      anchor = anchor.nextElementSibling;
    }
    sheet.insertBefore(buildToggle(), anchor);
  }

  /* Apply immediately while in <head> to prevent any light-to-dark flash. */
  applyTheme(resolveInitial());

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountToggle);
  } else {
    mountToggle();
  }

  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystemChange = function (event) {
      if (!readSaved()) {
        applyTheme(event.matches ? 'dark' : 'light');
      }
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onSystemChange);
    } else if (typeof mq.addListener === 'function') {
      mq.addListener(onSystemChange);
    }
  }

  window.addEventListener('storage', function (event) {
    if (event.key !== STORAGE_KEY) return;
    if (event.newValue === 'light' || event.newValue === 'dark') {
      applyTheme(event.newValue);
    } else if (event.newValue === null) {
      applyTheme(systemTheme());
    }
  });

  window.OptinaTheme = {
    getTheme: function () {
      return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    },
    setTheme: function (theme) {
      var normalized = theme === 'dark' ? 'dark' : 'light';
      writeSaved(normalized);
      return applyTheme(normalized);
    },
    toggleTheme: function () {
      var next = this.getTheme() === 'dark' ? 'light' : 'dark';
      return this.setTheme(next);
    }
  };
})();
