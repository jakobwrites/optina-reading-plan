/* Optina Rule reader: decoupled 89-day NT & 20-day Psalter cycles, progress, notes, offline cache. */
(function () {
  'use strict';

  var PLAN_KEY = 'optina-plan';
  var LAST_DAY_KEY = 'optina-last-day';
  var LAST_K_KEY = 'optina-last-kathisma';
  var DONE_KEY = 'optina-done-days';

  function storageGet(key) {
    try { return window.localStorage.getItem(key); } catch (err) { return null; }
  }

  function storageSet(key, value) {
    try { window.localStorage.setItem(key, value); return true; } catch (err) { return false; }
  }

  function storageRemove(key) {
    try { window.localStorage.removeItem(key); } catch (err) {}
  }

  function isValidISO(iso) {
    if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
    var y = Number(iso.slice(0, 4));
    var m = Number(iso.slice(5, 7));
    var d = Number(iso.slice(8, 10));
    var dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function todayISO() {
    var now = new Date();
    var m = String(now.getMonth() + 1).padStart(2, '0');
    var d = String(now.getDate()).padStart(2, '0');
    return now.getFullYear() + '-' + m + '-' + d;
  }

  function daysBetweenISO(startISO, endISO) {
    var a = Date.UTC(Number(startISO.slice(0, 4)), Number(startISO.slice(5, 7)) - 1, Number(startISO.slice(8, 10)));
    var b = Date.UTC(Number(endISO.slice(0, 4)), Number(endISO.slice(5, 7)) - 1, Number(endISO.slice(8, 10)));
    return Math.round((b - a) / 86400000);
  }

  function formatDisplayDate(iso) {
    if (!isValidISO(iso)) return iso;
    var dt = new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(dt);
  }

  function clampInt(raw, min, max, fallback) {
    var n = parseInt(raw, 10);
    return (Number.isInteger(n) && n >= min && n <= max) ? n : fallback;
  }

  function loadPlan() {
    var raw = storageGet(PLAN_KEY);
    if (!raw) return null;
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      if (!isValidISO(parsed.startDate)) return null;
      var k = clampInt(parsed.startKathisma, 1, 20, 0);
      if (!k) return null;
      return { startDate: parsed.startDate, startKathisma: k };
    } catch (err) {
      return null;
    }
  }

  function savePlan(startDate, startKathisma) {
    if (!isValidISO(startDate)) return false;
    var k = clampInt(startKathisma, 1, 20, 0);
    if (!k) return false;
    return storageSet(PLAN_KEY, JSON.stringify({ startDate: startDate, startKathisma: k }));
  }

  function computeToday(plan) {
    if (!plan) return null;
    var elapsed = daysBetweenISO(plan.startDate, todayISO());
    if (elapsed < 0) {
      return {
        future: true,
        daysUntil: -elapsed,
        day: 1,
        kathisma: plan.startKathisma,
        cycle: 1,
        startDate: plan.startDate
      };
    }
    return {
      future: false,
      elapsed: elapsed,
      day: (elapsed % 89) + 1,
      kathisma: ((plan.startKathisma - 1 + elapsed) % 20) + 1,
      cycle: Math.floor(elapsed / 89) + 1,
      startDate: plan.startDate
    };
  }

  function loadDoneMap() {
    var raw = storageGet(DONE_KEY);
    if (!raw) return {};
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
      var clean = {};
      for (var key in parsed) {
        if (Object.prototype.hasOwnProperty.call(parsed, key)) {
          var n = clampInt(key, 1, 89, 0);
          if (n && typeof parsed[key] === 'string') {
            clean[String(n)] = parsed[key];
          }
        }
      }
      return clean;
    } catch (err) {
      return {};
    }
  }

  function saveDoneMap(map) {
    storageSet(DONE_KEY, JSON.stringify(map));
  }

  function noteKey(day) {
    return 'optina-day-' + day + '-notes';
  }

  function legacyNoteKey(day) {
    return 'optina-test-day-' + day + '-notes';
  }

  function readNote(day) {
    var primary = storageGet(noteKey(day));
    if (primary !== null) return primary;
    var legacy = storageGet(legacyNoteKey(day));
    return legacy !== null ? legacy : '';
  }

  function writeNote(day, text) {
    var ok = storageSet(noteKey(day), text);
    if (ok && storageGet(legacyNoteKey(day)) !== null) {
      storageRemove(legacyNoteKey(day));
    }
    return ok;
  }

  function dayUrl(day, kathisma, prefix) {
    var base = (prefix || '') + 'day-' + day + '.html';
    var defaultK = ((day - 1) % 20) + 1;
    if (kathisma && kathisma !== defaultK) {
      return base + '?k=' + kathisma;
    }
    return base;
  }

  function getMeta() {
    return window.OPTINA_META || { days: {}, kathismata: {} };
  }

  function formatPericope(day, kathisma) {
    var meta = getMeta();
    var d = meta.days[String(day)];
    if (!d) return 'Day ' + day + ' · Kathisma ' + kathisma;
    return d.g + ' · ' + d.a + ' · Kathisma ' + kathisma;
  }

  function formatKathismaDesc(kathisma) {
    var meta = getMeta();
    var km = meta.kathismata[String(kathisma)];
    if (!km) return 'Kathisma ' + kathisma;
    if (km.lxx === km.bsb) return 'Kathisma ' + kathisma + ' (' + km.lxx + ')';
    return 'Kathisma ' + kathisma + ' (' + km.lxx + ' LXX · ' + km.bsb + ' BSB)';
  }

  /* ---- HOME PAGE ---- */
  function initHome() {
    var link = document.getElementById('continue-link');
    var navToday = document.getElementById('nav-today');
    var kickerEl = document.getElementById('hero-kicker');
    var headlineEl = document.getElementById('hero-headline');
    var deckEl = document.getElementById('continue-meta');
    var progressEl = document.getElementById('progress-line');
    var daySelect = document.getElementById('day-jump');
    var kSelect = document.getElementById('kathisma-jump');
    var planDetails = document.getElementById('plan-details');
    var planSummary = document.getElementById('plan-summary');
    var startInput = document.getElementById('plan-start-date');
    var startKSelect = document.getElementById('plan-start-kathisma');
    var planForm = document.getElementById('plan-form');
    var clearBtn = document.getElementById('plan-clear');
    var planStatus = document.getElementById('plan-status');
    var meta = getMeta();

    function syncHome() {
      var plan = loadPlan();
      var done = loadDoneMap();
      var doneCount = Object.keys(done).length;
      var activeDay;
      var activeK;

      if (plan) {
        var today = computeToday(plan);
        activeDay = today.day;
        activeK = today.kathisma;
        var targetUrl = dayUrl(activeDay, activeK, 'days/');
        link.href = targetUrl;
        if (navToday) navToday.href = targetUrl;
        if (today.future) {
          if (kickerEl) kickerEl.textContent = 'Begins ' + formatDisplayDate(today.startDate) + ' · Day 1 · Kathisma ' + activeK;
          link.textContent = 'Open Day 1 →';
        } else {
          var cycleTag = today.cycle > 1 ? ('Cycle ' + today.cycle + ' · ') : '';
          if (kickerEl) kickerEl.textContent = 'Today’s Reading · ' + cycleTag + 'Day ' + activeDay + ' · Kathisma ' + activeK;
          link.textContent = 'Open Today’s Reading →';
        }
        if (planSummary) {
          planSummary.textContent = 'Start date: ' + formatDisplayDate(plan.startDate) + ' (K' + plan.startKathisma + ')';
        }
        if (startInput) startInput.value = plan.startDate;
        if (startKSelect) startKSelect.value = String(plan.startKathisma);
        if (clearBtn) clearBtn.hidden = false;
      } else {
        activeDay = clampInt(storageGet(LAST_DAY_KEY), 1, 89, 1);
        var defaultK = ((activeDay - 1) % 20) + 1;
        activeK = clampInt(storageGet(LAST_K_KEY), 1, 20, defaultK);
        var url = dayUrl(activeDay, activeK, 'days/');
        link.href = url;
        if (navToday) navToday.href = url;
        var isResuming = activeDay > 1 || activeK !== 1;
        if (kickerEl) {
          kickerEl.textContent = (isResuming ? 'Continue Reading' : 'Daily Reading') + ' · Day ' + activeDay + ' · Kathisma ' + activeK;
        }
        link.textContent = isResuming ? ('Continue Day ' + activeDay + ' →') : 'Open Day 1 →';
        if (planSummary) planSummary.textContent = 'Set a start date (syncs 89-day & 20-day cycles)';
        if (startInput && !startInput.value) startInput.value = todayISO();
        if (startKSelect) startKSelect.value = '1';
        if (clearBtn) clearBtn.hidden = true;
      }

      var dayInfo = meta.days[String(activeDay)];
      if (headlineEl && dayInfo) {
        headlineEl.textContent = dayInfo.a === 'Apostol complete'
          ? dayInfo.g
          : (dayInfo.g + ' & ' + dayInfo.a);
      }
      if (deckEl) {
        var apostolNote = dayInfo && dayInfo.a === 'Apostol complete' ? 'Apostol complete · ' : '';
        deckEl.textContent = apostolNote + 'Paired with ' + formatKathismaDesc(activeK) + '.';
      }

      if (daySelect) daySelect.value = String(activeDay);
      if (kSelect) kSelect.value = String(activeK);

      if (progressEl) {
        var todayDone = done[String(activeDay)] === todayISO();
        var parts = [];
        if (todayDone) parts.push('✓ Day ' + activeDay + ' read today');
        if (doneCount > 0) parts.push(doneCount + ' of 89 days marked read');
        progressEl.textContent = parts.join(' · ');
      }
    }

    if (daySelect) {
      daySelect.addEventListener('change', function () {
        var n = clampInt(daySelect.value, 1, 89, 0);
        if (n) {
          var plan = loadPlan();
          var k = null;
          if (plan) {
            var today = computeToday(plan);
            if (today && today.day === n) k = today.kathisma;
          }
          window.location.href = dayUrl(n, k, 'days/');
        }
      });
    }

    if (kSelect) {
      kSelect.addEventListener('change', function () {
        var k = clampInt(kSelect.value, 1, 20, 0);
        if (k) window.location.href = 'kathismata/kathisma-' + k + '.html';
      });
    }

    if (planForm) {
      planForm.addEventListener('submit', function (event) {
        event.preventDefault();
        if (savePlan(startInput.value, startKSelect.value)) {
          if (planStatus) planStatus.textContent = 'Start date saved on this device.';
          if (planDetails) planDetails.open = false;
          syncHome();
        } else if (planStatus) {
          planStatus.textContent = 'Choose a valid start date and kathisma.';
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        storageRemove(PLAN_KEY);
        if (planStatus) planStatus.textContent = 'Start date cleared.';
        syncHome();
      });
    }

    syncHome();
    window.addEventListener('pageshow', syncHome);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) syncHome();
    });
    initOfflineWeb();
  }

  /* ---- DAY READING PAGE ---- */
  function initDay() {
    var body = document.body;
    var day = clampInt(body.getAttribute('data-day'), 1, 89, 1);
    var defaultK = clampInt(body.getAttribute('data-default-kathisma'), 1, 20, ((day - 1) % 20) + 1);
    var meta = getMeta();

    var params = new URLSearchParams(window.location.search);
    var paramK = clampInt(params.get('k'), 1, 20, 0);
    var activeK = defaultK;
    if (paramK) {
      activeK = paramK;
    } else {
      var plan = loadPlan();
      var today = plan ? computeToday(plan) : null;
      if (today && !today.future && today.day === day) {
        activeK = today.kathisma;
      }
    }

    storageSet(LAST_DAY_KEY, String(day));
    storageSet(LAST_K_KEY, String(activeK));

    var prevDay = day === 1 ? 89 : day - 1;
    var nextDay = day === 89 ? 1 : day + 1;
    var prevLinks = document.querySelectorAll('.nav-prev');
    var nextLinks = document.querySelectorAll('.nav-next');
    var titleRest = document.getElementById('day-subtitle');
    var kSelect = document.getElementById('kathisma-select');
    var psalterBody = document.getElementById('psalter-body');
    var psalterHeading = document.getElementById('psalter-heading');

    function updateNavLinks(k) {
      var kPrev = ((k - 2 + 20) % 20) + 1;
      var kNext = (k % 20) + 1;
      for (var i = 0; i < prevLinks.length; i++) {
        prevLinks[i].href = dayUrl(prevDay, kPrev, '');
      }
      for (var j = 0; j < nextLinks.length; j++) {
        nextLinks[j].href = dayUrl(nextDay, kNext, '');
      }
    }

    function updateHeader(k) {
      if (titleRest) titleRest.textContent = formatPericope(day, k);
      if (kSelect) kSelect.value = String(k);
      storageSet(LAST_K_KEY, String(k));
      updateNavLinks(k);
    }

    function loadKathisma(k) {
      if (!psalterBody || !psalterHeading) return;
      var km = meta.kathismata[String(k)];
      var targetUrl = '../kathismata/kathisma-' + k + '.html';
      if (km) {
        psalterHeading.textContent = '';
        var span = document.createElement('span');
        span.className = 'kind';
        span.textContent = 'Psalter';
        psalterHeading.appendChild(span);
        var label = km.lxx === km.bsb
          ? (' Kathisma ' + k + ' · ' + km.lxx)
          : (' Kathisma ' + k + ' · ' + km.lxx + ' LXX (' + km.bsb + ' BSB)');
        psalterHeading.appendChild(document.createTextNode(label));
      }
      updateHeader(k);

      window.fetch(targetUrl).then(function (resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.text();
      }).then(function (htmlText) {
        var doc = new DOMParser().parseFromString(htmlText, 'text/html');
        var source = doc.getElementById('psalter-body');
        if (!source) throw new Error('Missing psalter body');
        psalterBody.replaceChildren();
        var children = source.childNodes;
        for (var i = 0; i < children.length; i++) {
          psalterBody.appendChild(document.importNode(children[i], true));
        }
      }).catch(function () {
        psalterBody.replaceChildren();
        var p = document.createElement('p');
        p.className = 'error';
        p.textContent = 'Could not load Kathisma ' + k + ' inline. ';
        var a = document.createElement('a');
        a.href = targetUrl;
        a.textContent = 'Open Kathisma ' + k;
        p.appendChild(a);
        psalterBody.appendChild(p);
      });
    }

    updateHeader(activeK);
    if (activeK !== defaultK) {
      loadKathisma(activeK);
    }

    if (kSelect) {
      kSelect.addEventListener('change', function () {
        var chosen = clampInt(kSelect.value, 1, 20, defaultK);
        activeK = chosen;
        var nextUrl = dayUrl(day, chosen, '');
        if (window.history && typeof window.history.replaceState === 'function') {
          window.history.replaceState(null, '', nextUrl);
        }
        loadKathisma(chosen);
      });
    }

    /* Mark Day Read button */
    var doneBtn = document.getElementById('done-btn');
    function syncDone() {
      if (!doneBtn) return;
      var done = loadDoneMap();
      var stamp = done[String(day)];
      var isDone = Boolean(stamp);
      doneBtn.setAttribute('aria-pressed', isDone ? 'true' : 'false');
      doneBtn.textContent = isDone
        ? ('✓ Day ' + day + ' marked read (' + formatDisplayDate(stamp) + ')')
        : ('Mark Day ' + day + ' read');
    }

    if (doneBtn) {
      doneBtn.addEventListener('click', function () {
        var done = loadDoneMap();
        if (done[String(day)]) {
          delete done[String(day)];
        } else {
          done[String(day)] = todayISO();
        }
        saveDoneMap(done);
        syncDone();
      });
      syncDone();
    }

    /* Auto-saving Notes (with legacy key migration) */
    var box = document.getElementById('notes');
    var status = document.getElementById('notes-status');
    var form = document.getElementById('notes-form');
    if (box && status && form) {
      var timer = null;
      var dirty = false;

      function persistNote(explicit) {
        if (timer) {
          window.clearTimeout(timer);
          timer = null;
        }
        if (writeNote(day, box.value)) {
          dirty = false;
          status.textContent = box.value.trim()
            ? 'Saved on this device.'
            : (explicit ? 'Note cleared.' : '');
        } else {
          status.textContent = 'Could not save the note in this browser.';
        }
      }

      box.value = readNote(day);

      box.addEventListener('input', function () {
        dirty = true;
        status.textContent = 'Saving…';
        if (timer) window.clearTimeout(timer);
        timer = window.setTimeout(function () { persistNote(false); }, 450);
      });

      box.addEventListener('blur', function () {
        if (dirty) persistNote(false);
      });

      window.addEventListener('pagehide', function () {
        if (dirty) persistNote(false);
      });

      form.addEventListener('submit', function (event) {
        event.preventDefault();
        persistNote(true);
      });
    }

    document.addEventListener('keydown', function (event) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      var tag = event.target && event.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.key === '[' || event.key === 'ArrowLeft') {
        if (prevLinks.length) window.location.href = prevLinks[0].href;
      } else if (event.key === ']' || event.key === 'ArrowRight') {
        if (nextLinks.length) window.location.href = nextLinks[0].href;
      }
    });

    window.addEventListener('pageshow', syncDone);
  }

  /* ---- ALL DAYS INDEX PAGE ---- */
  function initDaysIndex() {
    var list = document.getElementById('day-list');
    var filter = document.getElementById('day-filter');
    var summary = document.getElementById('days-progress');

    function syncList() {
      if (!list) return;
      var done = loadDoneMap();
      var doneCount = Object.keys(done).length;
      if (summary) {
        summary.textContent = doneCount > 0 ? (doneCount + ' of 89 days marked read') : '';
      }
      var items = list.querySelectorAll('li[data-day]');
      for (var i = 0; i < items.length; i++) {
        var li = items[i];
        var d = li.getAttribute('data-day');
        var badge = li.querySelector('.done-mark');
        var isDone = Boolean(done[d]);
        if (isDone && !badge) {
          badge = document.createElement('span');
          badge.className = 'done-mark';
          badge.textContent = '✓ Read';
          var when = li.querySelector('.when');
          if (when) when.appendChild(badge);
        } else if (!isDone && badge) {
          badge.remove();
        }
      }
    }

    if (filter && list) {
      filter.addEventListener('input', function () {
        var q = filter.value.trim().toLowerCase();
        var items = list.querySelectorAll('li[data-day]');
        for (var i = 0; i < items.length; i++) {
          var text = items[i].textContent.toLowerCase();
          items[i].hidden = Boolean(q) && text.indexOf(q) === -1;
        }
      });
    }

    syncList();
    window.addEventListener('pageshow', syncList);
  }

  /* ---- STANDALONE KATHISMA PAGE ---- */
  function initKathisma() {
    var prevLink = document.querySelector('.nav-prev');
    var nextLink = document.querySelector('.nav-next');
    document.addEventListener('keydown', function (event) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      var tag = event.target && event.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((event.key === '[' || event.key === 'ArrowLeft') && prevLink) {
        window.location.href = prevLink.href;
      } else if ((event.key === ']' || event.key === 'ArrowRight') && nextLink) {
        window.location.href = nextLink.href;
      }
    });
  }

  /* ---- MY NOTES PAGE ---- */
  function initNotesPage() {
    var listEl = document.getElementById('notes-list');
    var emptyEl = document.getElementById('notes-empty');
    var statusEl = document.getElementById('notes-io-status');
    var mdBtn = document.getElementById('export-md');
    var jsonBtn = document.getElementById('export-json');
    var copyBtn = document.getElementById('copy-notes');
    var shareBtn = document.getElementById('share-notes');
    var importInput = document.getElementById('import-json');
    var meta = getMeta();

    function collectNotes() {
      var entries = [];
      for (var d = 1; d <= 89; d++) {
        var text = readNote(d);
        if (text && text.trim()) {
          var info = meta.days[String(d)];
          entries.push({
            day: d,
            pericope: info ? (info.g + ' · ' + info.a) : ('Day ' + d),
            text: text
          });
        }
      }
      return entries;
    }

    function buildMarkdown(entries) {
      var lines = ['# Optina Rule Reading Notes', ''];
      for (var i = 0; i < entries.length; i++) {
        lines.push('## Day ' + entries[i].day + ' — ' + entries[i].pericope);
        lines.push('');
        lines.push(entries[i].text.trim());
        lines.push('');
      }
      return lines.join('\n');
    }

    function downloadText(filename, text, mime) {
      var blob = new Blob([text], { type: mime });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }

    function renderNotes() {
      var entries = collectNotes();
      listEl.replaceChildren();
      var hasAny = entries.length > 0;
      if (emptyEl) emptyEl.hidden = hasAny;
      if (mdBtn) mdBtn.disabled = !hasAny;
      if (jsonBtn) jsonBtn.disabled = !hasAny;
      if (copyBtn) copyBtn.disabled = !hasAny;
      if (shareBtn) shareBtn.disabled = !hasAny;

      for (var i = 0; i < entries.length; i++) {
        var item = entries[i];
        var li = document.createElement('li');
        li.className = 'notes-item';

        var head = document.createElement('div');
        head.className = 'notes-item-head';
        var a = document.createElement('a');
        a.href = 'days/day-' + item.day + '.html#notes-section';
        a.textContent = 'Day ' + item.day;
        var span = document.createElement('span');
        span.className = 'notes-item-pericope';
        span.textContent = item.pericope;
        head.appendChild(a);
        head.appendChild(span);

        var body = document.createElement('p');
        body.className = 'notes-item-body';
        body.textContent = item.text;

        li.appendChild(head);
        li.appendChild(body);
        listEl.appendChild(li);
      }
    }

    if (mdBtn) {
      mdBtn.addEventListener('click', function () {
        var entries = collectNotes();
        if (!entries.length) return;
        downloadText('optina-notes-' + todayISO() + '.md', buildMarkdown(entries), 'text/markdown;charset=utf-8');
        statusEl.textContent = 'Exported ' + entries.length + ' note(s) as Markdown.';
      });
    }

    if (jsonBtn) {
      jsonBtn.addEventListener('click', function () {
        var entries = collectNotes();
        if (!entries.length) return;
        var payload = { version: 1, exportedAt: todayISO(), notes: {} };
        for (var i = 0; i < entries.length; i++) {
          payload.notes[String(entries[i].day)] = entries[i].text;
        }
        downloadText('optina-notes-' + todayISO() + '.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
        statusEl.textContent = 'Exported JSON backup (' + entries.length + ' note(s)).';
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var entries = collectNotes();
        if (!entries.length) return;
        var md = buildMarkdown(entries);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(md).then(function () {
            statusEl.textContent = 'Copied all notes to clipboard.';
          }, function () {
            statusEl.textContent = 'Clipboard unavailable on this device.';
          });
        } else {
          statusEl.textContent = 'Clipboard unavailable on this device.';
        }
      });
    }

    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        var entries = collectNotes();
        if (!entries.length) return;
        if (window.OptinaAndroid && typeof window.OptinaAndroid.shareText === 'function') {
          window.OptinaAndroid.shareText('Optina Rule Notes', buildMarkdown(entries));
          statusEl.textContent = 'Opened share sheet.';
        }
      });
    }

    if (importInput) {
      importInput.addEventListener('change', function () {
        var file = importInput.files && importInput.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var parsed = JSON.parse(String(reader.result || ''));
            var map = parsed && typeof parsed === 'object' && parsed.notes && typeof parsed.notes === 'object'
              ? parsed.notes
              : parsed;
            if (!map || typeof map !== 'object' || Array.isArray(map)) {
              throw new Error('Invalid backup format.');
            }
            var count = 0;
            for (var key in map) {
              if (Object.prototype.hasOwnProperty.call(map, key)) {
                var dayNum = clampInt(key, 1, 89, 0);
                if (dayNum && typeof map[key] === 'string' && map[key].trim()) {
                  if (writeNote(dayNum, map[key])) count += 1;
                }
              }
            }
            renderNotes();
            statusEl.textContent = 'Imported ' + count + ' note(s).';
          } catch (err) {
            statusEl.textContent = 'Could not read that backup file.';
          }
          importInput.value = '';
        };
        reader.readAsText(file);
      });
    }

    renderNotes();
    window.addEventListener('pageshow', renderNotes);
  }

  /* ---- WEB PWA OFFLINE CACHE ---- */
  function initOfflineWeb() {
    if (window.OptinaAndroid) return;
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('sw.js').catch(function () {});

    var btn = document.getElementById('offline-cache-btn');
    var status = document.getElementById('offline-status');
    if (!btn || !status) return;

    btn.addEventListener('click', function () {
      if (!('caches' in window)) {
        status.textContent = 'Offline storage is not supported in this browser.';
        return;
      }
      btn.disabled = true;
      status.textContent = 'Saving all 89 days and 20 kathismata…';
      var urls = [
        './',
        'index.html',
        'notes.html',
        'styles.css?v=6',
        'theme.js?v=6',
        'reader.js?v=6',
        'share.js?v=6',
        'data/plan-meta.js?v=6',
        'favicon.svg',
        'days/index.html',
        'kathismata/index.html'
      ];
      for (var d = 1; d <= 89; d++) urls.push('days/day-' + d + '.html');
      for (var k = 1; k <= 20; k++) urls.push('kathismata/kathisma-' + k + '.html');

      caches.open('optina-reader-v6').then(function (cache) {
        var done = 0;
        var failed = 0;
        function next(idx) {
          if (idx >= urls.length) {
            btn.disabled = false;
            status.textContent = failed === 0
              ? 'All 89 days and 20 kathismata saved offline.'
              : ('Saved ' + done + ' of ' + urls.length + ' files (' + failed + ' failed).');
            return;
          }
          var batch = urls.slice(idx, idx + 8);
          Promise.all(batch.map(function (u) {
            return cache.add(u).then(function () { done += 1; }, function () { failed += 1; });
          })).then(function () {
            status.textContent = 'Saving offline… ' + done + ' / ' + urls.length;
            next(idx + 8);
          });
        }
        next(0);
      }).catch(function () {
        btn.disabled = false;
        status.textContent = 'Could not save files for offline reading.';
      });
    });
  }

  function boot() {
    var page = document.body && document.body.getAttribute('data-page');
    if (page === 'home') initHome();
    else if (page === 'day') initDay();
    else if (page === 'days-index') initDaysIndex();
    else if (page === 'kathisma') initKathisma();
    else if (page === 'notes') initNotesPage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
