/* Day / OLED Night theme toggle + reading text-size controls, shared across all pages. */
(function () {
  'use strict';

  var THEME_KEY = 'optina-theme';
  var FONT_KEY = 'optina-font-size';
  var FONT_STEPS = ['xs', 'sm', 'md', 'lg', 'xl'];
  var DEFAULT_FONT = 'sm';
  var LIGHT_META = '#7a1f2b';
  var DARK_META = '#000000';
  var SVG_NS = 'http://www.w3.org/2000/svg';

  if (window.OptinaAndroid) {
    document.documentElement.classList.add('is-apk');
  }

  function readStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (err) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (err) {
      /* Ignore storage quota or private-mode restrictions. */
    }
  }

  function readSavedTheme() {
    var value = readStorage(THEME_KEY);
    return (value === 'light' || value === 'dark') ? value : null;
  }

  function readSavedFont() {
    var value = readStorage(FONT_KEY);
    return FONT_STEPS.indexOf(value) !== -1 ? value : DEFAULT_FONT;
  }

  function systemTheme() {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function resolveInitialTheme() {
    return readSavedTheme() || systemTheme();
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

  function syncAndroidBars(theme, persist) {
    var bridge = window.OptinaAndroid;
    if (!bridge) return;
    try {
      if (persist && typeof bridge.saveTheme === 'function') {
        bridge.saveTheme(theme);
      } else if (typeof bridge.syncBars === 'function') {
        bridge.syncBars(theme);
      } else if (persist && typeof bridge.setTheme === 'function') {
        bridge.setTheme(theme);
      }
    } catch (err) {
      /* Ignore bridge errors. */
    }
  }

  function syncThemeButton(button, theme) {
    if (!button) return;
    var isDark = theme === 'dark';
    button.setAttribute('aria-checked', isDark ? 'true' : 'false');
    button.title = isDark ? 'Switch to day mode' : 'Switch to OLED night mode';
    var label = button.querySelector('.theme-toggle-text');
    if (label) label.textContent = isDark ? 'Night' : 'Day';
  }

  function applyTheme(theme, persist) {
    var normalized = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', normalized);
    updateMeta(normalized);
    var buttons = document.querySelectorAll('.theme-toggle');
    for (var i = 0; i < buttons.length; i++) {
      syncThemeButton(buttons[i], normalized);
    }
    syncAndroidBars(normalized, !!persist);
    return normalized;
  }

  function syncFontButtons(step) {
    var idx = FONT_STEPS.indexOf(step);
    var dec = document.querySelectorAll('.font-btn-dec');
    var inc = document.querySelectorAll('.font-btn-inc');
    for (var i = 0; i < dec.length; i++) dec[i].disabled = idx <= 0;
    for (var j = 0; j < inc.length; j++) inc[j].disabled = idx >= FONT_STEPS.length - 1;
  }

  function applyFont(step) {
    var normalized = FONT_STEPS.indexOf(step) !== -1 ? step : DEFAULT_FONT;
    document.documentElement.setAttribute('data-font-size', normalized);
    syncFontButtons(normalized);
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

  function buildToolbar() {
    var wrap = document.createElement('div');
    wrap.className = 'sheet-tools';

    /* Font size controls */
    var fontGroup = document.createElement('div');
    fontGroup.className = 'font-controls';
    fontGroup.setAttribute('role', 'group');
    fontGroup.setAttribute('aria-label', 'Text size');

    var decBtn = document.createElement('button');
    decBtn.type = 'button';
    decBtn.className = 'font-btn font-btn-dec';
    decBtn.setAttribute('aria-label', 'Smaller text');
    decBtn.title = 'Smaller text';
    decBtn.textContent = 'A−';

    var incBtn = document.createElement('button');
    incBtn.type = 'button';
    incBtn.className = 'font-btn font-btn-inc';
    incBtn.setAttribute('aria-label', 'Larger text');
    incBtn.title = 'Larger text';
    incBtn.textContent = 'A+';

    decBtn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-font-size') || DEFAULT_FONT;
      var idx = FONT_STEPS.indexOf(cur);
      if (idx > 0) {
        var next = FONT_STEPS[idx - 1];
        writeStorage(FONT_KEY, next);
        applyFont(next);
      }
    });

    incBtn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-font-size') || DEFAULT_FONT;
      var idx = FONT_STEPS.indexOf(cur);
      if (idx >= 0 && idx < FONT_STEPS.length - 1) {
        var next = FONT_STEPS[idx + 1];
        writeStorage(FONT_KEY, next);
        applyFont(next);
      }
    });

    fontGroup.appendChild(decBtn);
    fontGroup.appendChild(incBtn);

    /* Day / Night toggle */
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

    button.addEventListener('click', function () {
      var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      var next = current === 'dark' ? 'light' : 'dark';
      writeStorage(THEME_KEY, next);
      applyTheme(next, true);
    });

    wrap.appendChild(fontGroup);
    wrap.appendChild(button);

    syncThemeButton(button, document.documentElement.getAttribute('data-theme'));
    return wrap;
  }

  function mountToolbar() {
    if (document.querySelector('.sheet-tools')) {
      applyTheme(document.documentElement.getAttribute('data-theme') || resolveInitialTheme(), false);
      applyFont(document.documentElement.getAttribute('data-font-size') || readSavedFont());
      return;
    }
    var sheet = document.querySelector('.sheet') || document.body;
    if (!sheet) return;
    var anchor = sheet.firstElementChild;
    while (anchor && anchor.classList.contains('corner')) {
      anchor = anchor.nextElementSibling;
    }
    sheet.insertBefore(buildToolbar(), anchor);
    syncFontButtons(document.documentElement.getAttribute('data-font-size') || DEFAULT_FONT);
  }

  /* Apply immediately while in <head> to prevent any flash. */
  applyTheme(resolveInitialTheme(), false);
  applyFont(readSavedFont());

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountToolbar);
  } else {
    mountToolbar();
  }

  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystemChange = function (event) {
      if (!readSavedTheme()) {
        applyTheme(event.matches ? 'dark' : 'light', false);
      }
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onSystemChange);
    } else if (typeof mq.addListener === 'function') {
      mq.addListener(onSystemChange);
    }
  }

  window.addEventListener('storage', function (event) {
    if (event.key === THEME_KEY) {
      if (event.newValue === 'light' || event.newValue === 'dark') {
        applyTheme(event.newValue, false);
      } else if (event.newValue === null) {
        applyTheme(systemTheme(), false);
      }
    } else if (event.key === FONT_KEY) {
      applyFont(event.newValue || DEFAULT_FONT);
    }
  });

  window.OptinaTheme = {
    getTheme: function () {
      return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    },
    setTheme: function (theme) {
      var normalized = theme === 'dark' ? 'dark' : 'light';
      writeStorage(THEME_KEY, normalized);
      return applyTheme(normalized, true);
    },
    toggleTheme: function () {
      return this.setTheme(this.getTheme() === 'dark' ? 'light' : 'dark');
    },
    getFontSize: function () {
      return document.documentElement.getAttribute('data-font-size') || DEFAULT_FONT;
    },
    setFontSize: function (step) {
      var normalized = applyFont(step);
      writeStorage(FONT_KEY, normalized);
      return normalized;
    }
  };
})();
