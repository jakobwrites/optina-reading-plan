/* Readwise-style verse selection & quote share card composer (100% offline canvas PNG). */
(function () {
  'use strict';

  var PREFS_KEY = 'optina-share-prefs';

  var RATIOS = [
    { id: 'landscape', label: 'Landscape', w: 1200, h: 675, iconW: 22, iconH: 14 },
    { id: 'square', label: 'Square', w: 1080, h: 1080, iconW: 16, iconH: 16 },
    { id: 'portrait', label: 'Portrait', w: 1080, h: 1350, iconW: 14, iconH: 18 },
    { id: 'story', label: 'Story', w: 1080, h: 1920, iconW: 11, iconH: 20 }
  ];

  var STYLES = ['pretty', 'clean', 'classic'];

  var PRETTY_PALETTES = [
    { id: 'slate', name: 'Slate', bg1: 'rgb(52, 60, 69)', bg2: 'rgb(96, 108, 120)', text: 'rgb(248, 246, 242)', muted: 'rgba(248, 246, 242, 0.72)', bar: 'rgb(248, 246, 242)', dot: 'rgb(74, 84, 96)' },
    { id: 'burgundy', name: 'Burgundy', bg1: 'rgb(88, 20, 30)', bg2: 'rgb(138, 42, 52)', text: 'rgb(252, 246, 236)', muted: 'rgba(252, 246, 236, 0.75)', bar: 'rgb(224, 188, 108)', dot: 'rgb(122, 31, 43)' },
    { id: 'navy', name: 'Midnight', bg1: 'rgb(22, 33, 54)', bg2: 'rgb(49, 68, 102)', text: 'rgb(244, 247, 252)', muted: 'rgba(244, 247, 252, 0.72)', bar: 'rgb(220, 188, 118)', dot: 'rgb(36, 52, 82)' },
    { id: 'forest', name: 'Forest', bg1: 'rgb(26, 48, 38)', bg2: 'rgb(56, 86, 70)', text: 'rgb(245, 248, 242)', muted: 'rgba(245, 248, 242, 0.72)', bar: 'rgb(222, 190, 116)', dot: 'rgb(42, 72, 56)' },
    { id: 'espresso', name: 'Espresso', bg1: 'rgb(46, 34, 28)', bg2: 'rgb(92, 70, 56)', text: 'rgb(250, 244, 234)', muted: 'rgba(250, 244, 234, 0.74)', bar: 'rgb(224, 188, 114)', dot: 'rgb(72, 54, 43)' },
    { id: 'cream', name: 'Parchment', bg1: 'rgb(246, 241, 231)', bg2: 'rgb(230, 220, 200)', text: 'rgb(28, 25, 23)', muted: 'rgb(92, 82, 72)', bar: 'rgb(140, 58, 43)', dot: 'rgb(238, 230, 212)' }
  ];

  var CLEAN_PALETTES = [
    { id: 'cream', name: 'Editorial Cream', bg: 'rgb(246, 241, 231)', text: 'rgb(28, 25, 23)', muted: 'rgb(92, 82, 72)', accent: 'rgb(140, 58, 43)', rule: 'rgba(28, 25, 23, 0.24)', dot: 'rgb(246, 241, 231)' },
    { id: 'white', name: 'Paper White', bg: 'rgb(255, 254, 252)', text: 'rgb(24, 22, 20)', muted: 'rgb(96, 90, 84)', accent: 'rgb(140, 58, 43)', rule: 'rgba(24, 22, 20, 0.2)', dot: 'rgb(255, 255, 255)' },
    { id: 'burgundy', name: 'Burgundy', bg: 'rgb(98, 23, 34)', text: 'rgb(252, 246, 236)', muted: 'rgba(252, 246, 236, 0.76)', accent: 'rgb(226, 192, 112)', rule: 'rgba(226, 192, 112, 0.42)', dot: 'rgb(112, 28, 40)' },
    { id: 'charcoal', name: 'Charcoal', bg: 'rgb(30, 28, 26)', text: 'rgb(242, 236, 226)', muted: 'rgb(172, 162, 148)', accent: 'rgb(224, 122, 98)', rule: 'rgba(242, 236, 226, 0.22)', dot: 'rgb(44, 41, 38)' },
    { id: 'navy', name: 'Navy', bg: 'rgb(20, 30, 48)', text: 'rgb(242, 245, 250)', muted: 'rgba(242, 245, 250, 0.72)', accent: 'rgb(224, 190, 118)', rule: 'rgba(242, 245, 250, 0.22)', dot: 'rgb(30, 44, 70)' },
    { id: 'oled', name: 'OLED Black', bg: 'rgb(0, 0, 0)', text: 'rgb(238, 231, 220)', muted: 'rgb(168, 158, 144)', accent: 'rgb(224, 118, 96)', rule: 'rgba(238, 231, 220, 0.26)', dot: 'rgb(14, 14, 14)' }
  ];

  var CLASSIC_PALETTES = [
    { id: 'yellow', name: 'Yellow', mark: 'rgba(252, 234, 142, 0.85)', dot: 'rgb(252, 234, 142)' },
    { id: 'gold', name: 'Antique Gold', mark: 'rgba(236, 210, 150, 0.78)', dot: 'rgb(232, 200, 130)' },
    { id: 'rose', name: 'Rose', mark: 'rgba(244, 196, 190, 0.78)', dot: 'rgb(238, 182, 176)' },
    { id: 'sage', name: 'Sage', mark: 'rgba(202, 232, 198, 0.8)', dot: 'rgb(188, 222, 184)' },
    { id: 'sky', name: 'Sky', mark: 'rgba(198, 220, 246, 0.8)', dot: 'rgb(182, 210, 242)' },
    { id: 'lavender', name: 'Lavender', mark: 'rgba(222, 204, 244, 0.8)', dot: 'rgb(212, 190, 238)' }
  ];

  var state = {
    selectedEls: [],
    chapterKey: null,
    chapterTitle: '',
    ratio: 'landscape',
    style: 'pretty',
    swatchIdx: 0,
    showNumbers: false,
    modalOpen: false,
    lastFocused: null
  };

  var barEl = null;
  var barRefEl = null;
  var modalEl = null;
  var canvasEl = null;
  var statusEl = null;
  var ratioBtns = [];
  var styleBtns = [];
  var swatchRowEl = null;
  var numToggleBtn = null;

  function loadPrefs() {
    try {
      var raw = window.localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      if (RATIOS.some(function (r) { return r.id === parsed.ratio; })) state.ratio = parsed.ratio;
      if (STYLES.indexOf(parsed.style) !== -1) state.style = parsed.style;
      if (Number.isInteger(parsed.swatchIdx) && parsed.swatchIdx >= 0 && parsed.swatchIdx < 6) {
        state.swatchIdx = parsed.swatchIdx;
      }
      if (typeof parsed.showNumbers === 'boolean') state.showNumbers = parsed.showNumbers;
    } catch (err) {
      /* Ignore corrupt or unavailable storage. */
    }
  }

  function savePrefs() {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify({
        ratio: state.ratio,
        style: state.style,
        swatchIdx: state.swatchIdx,
        showNumbers: state.showNumbers
      }));
    } catch (err) {
      /* Ignore storage quota errors. */
    }
  }

  function chapterInfoForVerse(p) {
    var sec = p.closest('section.reading');
    if (!sec) return { key: 'reading', title: 'Scripture' };

    var prev = p.previousElementSibling;
    while (prev) {
      if (prev.tagName === 'H3') {
        var h3Title = prev.textContent.trim();
        return { key: sec.id + '::' + h3Title, title: h3Title };
      }
      prev = prev.previousElementSibling;
    }

    var h2 = sec.querySelector('h2');
    var heading = '';
    if (h2) {
      var clone = h2.cloneNode(true);
      var kind = clone.querySelector('.kind');
      if (kind) kind.remove();
      heading = clone.textContent.trim();
    }
    return { key: sec.id + '::' + heading, title: heading || 'Scripture' };
  }

  function extractVerse(p) {
    var sup = p.querySelector('sup');
    var num = sup ? sup.textContent.trim() : '';
    var clone = p.cloneNode(true);
    var cSup = clone.querySelector('sup');
    if (cSup) cSup.remove();
    var text = clone.textContent.replace(/\s+/g, ' ').trim();
    return { num: num, numInt: parseInt(num, 10) || 0, text: text };
  }

  function formatVerseRange(verses) {
    if (!verses.length) return '';
    var nums = verses.map(function (v) { return v.numInt; }).filter(function (n) { return n > 0; });
    if (!nums.length) return '';
    var parts = [];
    var start = nums[0];
    var end = nums[0];
    for (var i = 1; i < nums.length; i++) {
      if (nums[i] === end + 1) {
        end = nums[i];
      } else {
        parts.push(start === end ? String(start) : (start + '–' + end));
        start = nums[i];
        end = nums[i];
      }
    }
    parts.push(start === end ? String(start) : (start + '–' + end));
    return parts.join(', ');
  }

  function formatCitation(chapterTitle, verses) {
    var range = formatVerseRange(verses);
    if (!range) return chapterTitle;
    var m = chapterTitle.match(/^(.+?)\s+(\((?:LXX[^)]*)\))$/);
    if (m) {
      return m[1] + ':' + range + ' ' + m[2];
    }
    return chapterTitle + ':' + range;
  }

  function getSelectedPayload() {
    var all = Array.prototype.slice.call(document.querySelectorAll('p.verse.verse-selected'));
    state.selectedEls = all;
    if (!all.length) return null;
    var info = chapterInfoForVerse(all[0]);
    var verses = all.map(extractVerse);
    var citation = formatCitation(info.title, verses);
    var plainText = verses.map(function (v) {
      return (state.showNumbers && v.num) ? (v.num + ' ' + v.text) : v.text;
    }).join(' ');
    return {
      chapterTitle: info.title,
      verses: verses,
      citation: citation,
      quoteText: plainText,
      copyString: '“' + plainText + '”\n— ' + citation + ' (BSB)'
    };
  }

  function clearSelection() {
    var prev = document.querySelectorAll('p.verse.verse-selected');
    for (var i = 0; i < prev.length; i++) {
      prev[i].classList.remove('verse-selected');
    }
    state.selectedEls = [];
    state.chapterKey = null;
    state.chapterTitle = '';
    syncBar();
  }

  function syncBar() {
    if (!barEl) return;
    var payload = getSelectedPayload();
    if (!payload) {
      barEl.hidden = true;
      return;
    }
    barRefEl.textContent = payload.citation;
    barEl.hidden = false;
  }

  function buildSelectionBar() {
    barEl = document.createElement('div');
    barEl.className = 'verse-bar';
    barEl.setAttribute('role', 'region');
    barEl.setAttribute('aria-label', 'Selected verses');
    barEl.hidden = true;

    barRefEl = document.createElement('span');
    barRefEl.className = 'verse-bar-ref';

    var actions = document.createElement('div');
    actions.className = 'verse-bar-actions';

    var shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'verse-bar-btn verse-bar-primary';
    shareBtn.textContent = 'Share card';
    shareBtn.addEventListener('click', function () { openModal(); });

    var copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'verse-bar-btn';
    copyBtn.textContent = 'Copy';
    copyBtn.addEventListener('click', function () {
      var payload = getSelectedPayload();
      if (!payload) return;
      copyPlainText(payload.copyString, function (ok) {
        copyBtn.textContent = ok ? 'Copied' : 'Failed';
        window.setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1400);
      });
    });

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'verse-bar-btn verse-bar-close';
    closeBtn.setAttribute('aria-label', 'Clear verse selection');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', clearSelection);

    actions.appendChild(shareBtn);
    actions.appendChild(copyBtn);
    actions.appendChild(closeBtn);
    barEl.appendChild(barRefEl);
    barEl.appendChild(actions);
    document.body.appendChild(barEl);
  }

  function copyPlainText(text, cb) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { cb(true); }, function () { cb(false); });
    } else {
      cb(false);
    }
  }

  /* ---- CANVAS QUOTE CARD RENDERER ---- */
  function wrapLines(ctx, text, maxWidth) {
    var words = text.split(/\s+/);
    var lines = [];
    var current = '';
    for (var i = 0; i < words.length; i++) {
      var word = words[i];
      if (!word) continue;
      var test = current ? (current + ' ' + word) : word;
      if (ctx.measureText(test).width <= maxWidth || !current) {
        current = test;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function fitQuote(ctx, text, maxWidth, maxHeight, startSize, minSize, lineHeightRatio) {
    var size = startSize;
    var lines = [];
    var lineH = 0;
    while (size >= minSize) {
      ctx.font = '400 ' + size + 'px "Newsreader", Georgia, serif';
      lines = wrapLines(ctx, text, maxWidth);
      lineH = Math.round(size * lineHeightRatio);
      if (lines.length * lineH <= maxHeight) {
        break;
      }
      size -= 2;
    }
    return { size: size, lines: lines, lineH: lineH };
  }

  function drawOrthodoxCross(ctx, cx, topY, height, color, strokeW) {
    var s = height / 100;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = strokeW;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx, topY + 100 * s);
    ctx.moveTo(cx - 14 * s, topY + 14 * s);
    ctx.lineTo(cx + 14 * s, topY + 14 * s);
    ctx.moveTo(cx - 29 * s, topY + 32 * s);
    ctx.lineTo(cx + 29 * s, topY + 32 * s);
    ctx.moveTo(cx - 16 * s, topY + 70 * s);
    ctx.lineTo(cx + 16 * s, topY + 78 * s);
    ctx.stroke();
    ctx.restore();
  }

  function drawMiniBookCover(ctx, x, y, w, h, angleRad) {
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(angleRad);

    /* Elevation shadow */
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetX = -8;
    ctx.shadowOffsetY = 14;

    var rx = -w / 2;
    var ry = -h / 2;
    var grad = ctx.createLinearGradient(rx, ry, rx + w, ry + h);
    grad.addColorStop(0, 'rgb(126, 32, 46)');
    grad.addColorStop(0.55, 'rgb(92, 20, 32)');
    grad.addColorStop(1, 'rgb(62, 12, 20)');
    ctx.fillStyle = grad;
    ctx.fillRect(rx, ry, w, h);

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

    /* Subtle spine crease */
    var spine = ctx.createLinearGradient(rx, 0, rx + w * 0.08, 0);
    spine.addColorStop(0, 'rgba(0, 0, 0, 0.45)');
    spine.addColorStop(0.6, 'rgba(0, 0, 0, 0.22)');
    spine.addColorStop(0.82, 'rgba(255, 236, 196, 0.16)');
    spine.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spine;
    ctx.fillRect(rx, ry, w * 0.08, h);

    /* Gold double border */
    var m1 = w * 0.075;
    var m2 = w * 0.1;
    ctx.strokeStyle = 'rgb(220, 184, 104)';
    ctx.lineWidth = Math.max(1.5, w * 0.006);
    ctx.strokeRect(rx + m1, ry + m1, w - m1 * 2, h - m1 * 2);
    ctx.strokeStyle = 'rgba(220, 184, 104, 0.55)';
    ctx.lineWidth = Math.max(1, w * 0.003);
    ctx.strokeRect(rx + m2, ry + m2, w - m2 * 2, h - m2 * 2);

    /* Eyebrow */
    ctx.fillStyle = 'rgb(222, 186, 106)';
    ctx.font = '600 ' + Math.round(w * 0.036) + 'px "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OPTINA MONASTERY', 0, ry + h * 0.16);

    /* Orthodox cross */
    drawOrthodoxCross(ctx, 0, ry + h * 0.24, h * 0.25, 'rgb(236, 206, 134)', Math.max(2, w * 0.015));

    /* Title */
    ctx.fillStyle = 'rgb(251, 244, 230)';
    ctx.font = '600 ' + Math.round(w * 0.115) + 'px "Cormorant Garamond", Georgia, serif';
    ctx.fillText('THE OPTINA', 0, ry + h * 0.62);
    ctx.fillText('RULE', 0, ry + h * 0.72);

    /* Subtitle */
    ctx.fillStyle = 'rgba(246, 234, 212, 0.82)';
    ctx.font = 'italic 400 ' + Math.round(w * 0.058) + 'px "Newsreader", Georgia, serif';
    ctx.fillText('for Reading Scripture', 0, ry + h * 0.82);

    ctx.restore();
  }

  function renderPrettyCard(ctx, w, h, payload) {
    var pal = PRETTY_PALETTES[state.swatchIdx] || PRETTY_PALETTES[0];
    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, pal.bg1);
    grad.addColorStop(1, pal.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    var isWide = w > h;
    var isSquare = w === h;
    var padX = Math.round(w * 0.078);
    var padY = Math.round(h * 0.1);
    var barW = Math.max(4, Math.round(w * 0.0055));
    var barGap = Math.round(w * 0.028);

    var textX = padX + barW + barGap;
    var maxTextW;
    if (isWide) {
      maxTextW = Math.round(w * 0.56);
    } else if (isSquare) {
      maxTextW = Math.round(w * 0.62);
    } else {
      maxTextW = w - textX - padX;
    }

    var citeBlockH = Math.round(Math.min(w, h) * 0.12);
    var availH = (isWide || isSquare)
      ? (h - padY * 2 - citeBlockH)
      : Math.round(h * 0.52);

    var startSize = isWide ? 44 : (isSquare ? 50 : 52);
    var fit = fitQuote(ctx, payload.quoteText, maxTextW, availH, startSize, 22, 1.46);

    var quoteH = fit.lines.length * fit.lineH;
    var totalH = quoteH + Math.round(fit.size * 0.9) + citeBlockH;
    var startY;
    if (isWide || isSquare) {
      startY = Math.round((h - totalH) / 2);
    } else {
      startY = Math.round(h * 0.12 + (availH - quoteH) / 2);
    }

    /* Vertical quote accent bar */
    ctx.fillStyle = pal.bar;
    ctx.fillRect(padX, startY + Math.round(fit.size * 0.14), barW, Math.max(fit.lineH, quoteH - Math.round(fit.size * 0.18)));

    /* Quote lines */
    ctx.fillStyle = pal.text;
    ctx.font = '400 ' + fit.size + 'px "Newsreader", Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (var i = 0; i < fit.lines.length; i++) {
      ctx.fillText(fit.lines[i], textX, startY + i * fit.lineH);
    }

    /* Citation */
    var citeY = startY + quoteH + Math.round(fit.size * 0.85);
    var citeSize = Math.max(22, Math.round(Math.min(w, h) * 0.032));
    var subSize = Math.max(18, Math.round(citeSize * 0.82));

    ctx.fillStyle = pal.text;
    ctx.font = '600 ' + citeSize + 'px "Inter", sans-serif';
    ctx.fillText(payload.citation, textX, citeY);

    ctx.fillStyle = pal.muted;
    ctx.font = '400 ' + subSize + 'px "Inter", sans-serif';
    ctx.fillText('The Optina Rule · Berean Standard Bible', textX, citeY + Math.round(citeSize * 1.45));

    /* Angled mini Optina book cover */
    if (isWide) {
      var cw = Math.round(w * 0.27);
      var ch = Math.round(cw * 1.48);
      drawMiniBookCover(ctx, w - cw * 0.84, Math.round((h - ch) / 2) + 8, cw, ch, 0.09);
    } else if (isSquare) {
      var sw = Math.round(w * 0.26);
      var sh = Math.round(sw * 1.48);
      drawMiniBookCover(ctx, w - sw * 0.78, h - sh * 0.86, sw, sh, 0.11);
    } else {
      var pw = Math.round(w * 0.34);
      var ph = Math.round(pw * 1.48);
      drawMiniBookCover(ctx, Math.round(w * 0.56), h - Math.round(ph * 0.8), pw, ph, -0.09);
    }
  }

  function renderCleanCard(ctx, w, h, payload) {
    var pal = CLEAN_PALETTES[state.swatchIdx] || CLEAN_PALETTES[0];
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    var padX = Math.round(w * 0.1);
    var padY = Math.round(h * 0.11);

    /* Subtle editorial top & bottom rules */
    ctx.fillStyle = pal.accent;
    ctx.fillRect(padX, padY, w - padX * 2, 3);
    ctx.fillStyle = pal.rule;
    ctx.fillRect(padX, h - padY, w - padX * 2, 1.5);

    /* Top kicker */
    var kickerSize = Math.max(18, Math.round(Math.min(w, h) * 0.024));
    ctx.fillStyle = pal.accent;
    ctx.font = '600 ' + kickerSize + 'px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('THE OPTINA RULE', padX, padY + Math.round(kickerSize * 0.95));

    /* Small Orthodox cross on top right */
    drawOrthodoxCross(ctx, w - padX - 16, padY + Math.round(kickerSize * 0.65), Math.round(kickerSize * 2.1), pal.accent, 2.6);

    var topClear = padY + Math.round(kickerSize * 3.6);
    var botClear = padY + Math.round(kickerSize * 4.5);
    var maxW = w - padX * 2;
    var availH = h - topClear - botClear;
    var startSize = w > h ? 46 : 54;
    var fit = fitQuote(ctx, payload.quoteText, maxW, availH, startSize, 22, 1.5);

    var quoteH = fit.lines.length * fit.lineH;
    var startY = topClear + Math.round((availH - quoteH) / 2);

    ctx.fillStyle = pal.text;
    ctx.font = '400 ' + fit.size + 'px "Newsreader", Georgia, serif';
    for (var i = 0; i < fit.lines.length; i++) {
      ctx.fillText(fit.lines[i], padX, startY + i * fit.lineH);
    }

    /* Footer citation */
    var citeSize = Math.max(22, Math.round(Math.min(w, h) * 0.03));
    var subSize = Math.max(17, Math.round(citeSize * 0.8));
    var footY = h - padY - Math.round(citeSize * 2.95);

    ctx.fillStyle = pal.text;
    ctx.font = '600 ' + citeSize + 'px "Inter", sans-serif';
    ctx.fillText(payload.citation, padX, footY);

    ctx.fillStyle = pal.muted;
    ctx.font = '400 ' + subSize + 'px "Inter", sans-serif';
    ctx.fillText('Berean Standard Bible', padX, footY + Math.round(citeSize * 1.38));
  }

  function renderClassicCard(ctx, w, h, payload) {
    var pal = CLASSIC_PALETTES[state.swatchIdx] || CLASSIC_PALETTES[0];
    ctx.fillStyle = 'rgb(255, 254, 250)';
    ctx.fillRect(0, 0, w, h);

    var padX = Math.round(w * 0.1);
    var padY = Math.round(h * 0.12);
    var maxW = w - padX * 2;
    var citeBlockH = Math.round(Math.min(w, h) * 0.13);
    var availH = h - padY * 2 - citeBlockH;
    var startSize = w > h ? 46 : 54;
    var fit = fitQuote(ctx, payload.quoteText, maxW, availH, startSize, 22, 1.54);

    var quoteH = fit.lines.length * fit.lineH;
    var totalH = quoteH + Math.round(fit.size * 0.95) + citeBlockH;
    var startY = Math.round((h - totalH) / 2);

    ctx.font = '400 ' + fit.size + 'px "Newsreader", Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    /* Highlighted lines (Readwise Classic style) */
    var markPadX = Math.round(fit.size * 0.18);
    var markH = Math.round(fit.size * 1.24);
    var markOffY = Math.round(fit.size * 0.04);

    for (var i = 0; i < fit.lines.length; i++) {
      var line = fit.lines[i];
      var ly = startY + i * fit.lineH;
      var lw = ctx.measureText(line).width;
      ctx.fillStyle = pal.mark;
      ctx.fillRect(padX - markPadX, ly - markOffY, lw + markPadX * 2, markH);
      ctx.fillStyle = 'rgb(28, 25, 23)';
      ctx.fillText(line, padX, ly);
    }

    /* Citation underneath */
    var citeY = startY + quoteH + Math.round(fit.size * 0.9);
    var citeSize = Math.max(22, Math.round(Math.min(w, h) * 0.032));
    var subSize = Math.max(18, Math.round(citeSize * 0.8));

    ctx.fillStyle = 'rgb(42, 38, 34)';
    ctx.font = '600 ' + citeSize + 'px "Inter", sans-serif';
    ctx.fillText(payload.citation, padX, citeY);

    ctx.fillStyle = 'rgb(112, 104, 96)';
    ctx.font = '400 ' + subSize + 'px "Inter", sans-serif';
    ctx.fillText('The Optina Rule · Berean Standard Bible', padX, citeY + Math.round(citeSize * 1.4));
  }

  function currentRatio() {
    for (var i = 0; i < RATIOS.length; i++) {
      if (RATIOS[i].id === state.ratio) return RATIOS[i];
    }
    return RATIOS[0];
  }

  function currentPalettes() {
    if (state.style === 'pretty') return PRETTY_PALETTES;
    if (state.style === 'clean') return CLEAN_PALETTES;
    return CLASSIC_PALETTES;
  }

  function drawCard() {
    if (!canvasEl) return;
    var payload = getSelectedPayload();
    if (!payload) return;
    var ratio = currentRatio();
    canvasEl.width = ratio.w;
    canvasEl.height = ratio.h;
    var ctx = canvasEl.getContext('2d');
    if (!ctx) return;

    if (state.style === 'pretty') renderPrettyCard(ctx, ratio.w, ratio.h, payload);
    else if (state.style === 'clean') renderCleanCard(ctx, ratio.w, ratio.h, payload);
    else renderClassicCard(ctx, ratio.w, ratio.h, payload);
  }

  function safeFilename(citation) {
    var slug = citation.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return 'optina-' + (slug || 'verse') + '.png';
  }

  function exportCard(forceDownload) {
    var payload = getSelectedPayload();
    if (!payload || !canvasEl) return;
    drawCard();
    var filename = safeFilename(payload.citation);

    /* Android APK native image share sheet */
    if (!forceDownload && window.OptinaAndroid && typeof window.OptinaAndroid.shareImage === 'function') {
      try {
        var dataUrl = canvasEl.toDataURL('image/png');
        var b64 = dataUrl.split(',')[1] || '';
        window.OptinaAndroid.shareImage(b64, filename, payload.citation + ' (BSB)');
        setStatus('Opened share sheet.');
        return;
      } catch (err) {
        setStatus('Could not open Android share sheet.');
        return;
      }
    }

    canvasEl.toBlob(function (blob) {
      if (!blob) {
        setStatus('Could not create image.');
        return;
      }

      if (!forceDownload && typeof File === 'function' && navigator.canShare && navigator.share) {
        try {
          var file = new File([blob], filename, { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            navigator.share({
              title: payload.citation,
              text: payload.citation + ' (BSB)',
              files: [file]
            }).then(function () {
              setStatus('Shared.');
            }, function (err) {
              if (!err || err.name !== 'AbortError') triggerDownload(blob, filename);
            });
            return;
          }
        } catch (err) {
          /* Fall back to PNG download. */
        }
      }

      triggerDownload(blob, filename);
    }, 'image/png');
  }

  function triggerDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    setStatus('Saved ' + filename);
  }

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg || '';
  }

  /* ---- SHARE SHEET MODAL ---- */
  function syncModalControls() {
    for (var i = 0; i < ratioBtns.length; i++) {
      var rb = ratioBtns[i];
      rb.setAttribute('aria-pressed', rb.getAttribute('data-ratio') === state.ratio ? 'true' : 'false');
    }
    for (var j = 0; j < styleBtns.length; j++) {
      var sb = styleBtns[j];
      sb.setAttribute('aria-pressed', sb.getAttribute('data-style') === state.style ? 'true' : 'false');
    }
    if (numToggleBtn) {
      numToggleBtn.setAttribute('aria-pressed', state.showNumbers ? 'true' : 'false');
    }
    renderSwatches();
    drawCard();
  }

  function renderSwatches() {
    if (!swatchRowEl) return;
    var list = currentPalettes();
    swatchRowEl.replaceChildren();
    for (var i = 0; i < list.length; i++) {
      (function (idx, item) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'share-swatch';
        btn.setAttribute('aria-label', item.name);
        btn.setAttribute('aria-pressed', idx === state.swatchIdx ? 'true' : 'false');
        btn.title = item.name;
        var dot = document.createElement('span');
        dot.className = 'share-swatch-dot';
        dot.style.background = item.dot;
        btn.appendChild(dot);
        btn.addEventListener('click', function () {
          state.swatchIdx = idx;
          savePrefs();
          syncModalControls();
        });
        swatchRowEl.appendChild(btn);
      })(i, list[i]);
    }
  }

  function buildModal() {
    modalEl = document.createElement('div');
    modalEl.className = 'share-modal';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.setAttribute('aria-labelledby', 'share-modal-title');
    modalEl.hidden = true;

    var sheet = document.createElement('div');
    sheet.className = 'share-sheet';

    /* Top bar */
    var top = document.createElement('div');
    top.className = 'share-top';

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'share-icon-btn';
    closeBtn.setAttribute('aria-label', 'Close share card');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', closeModal);

    var title = document.createElement('h2');
    title.id = 'share-modal-title';
    title.className = 'share-title';
    title.textContent = 'Share verse';

    var confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'share-confirm-btn';
    confirmBtn.setAttribute('aria-label', 'Share or save card');
    confirmBtn.title = 'Share or save PNG';
    confirmBtn.textContent = '✓';
    confirmBtn.addEventListener('click', function () { exportCard(false); });

    top.appendChild(closeBtn);
    top.appendChild(title);
    top.appendChild(confirmBtn);

    /* Preview stage */
    var stage = document.createElement('div');
    stage.className = 'share-stage';
    canvasEl = document.createElement('canvas');
    canvasEl.className = 'share-canvas';
    stage.appendChild(canvasEl);

    /* Controls */
    var controls = document.createElement('div');
    controls.className = 'share-controls';

    /* Row 1: Aspect ratios */
    var ratioRow = document.createElement('div');
    ratioRow.className = 'share-ratio-row';
    ratioRow.setAttribute('role', 'group');
    ratioRow.setAttribute('aria-label', 'Card aspect ratio');

    ratioBtns = RATIOS.map(function (r) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'share-ratio-btn';
      btn.setAttribute('data-ratio', r.id);
      btn.setAttribute('aria-label', r.label);
      btn.title = r.label;
      var box = document.createElement('span');
      box.className = 'share-ratio-glyph';
      box.style.width = r.iconW + 'px';
      box.style.height = r.iconH + 'px';
      btn.appendChild(box);
      btn.addEventListener('click', function () {
        state.ratio = r.id;
        savePrefs();
        syncModalControls();
      });
      ratioRow.appendChild(btn);
      return btn;
    });

    /* Row 2: Style pills (Pretty | Clean | Classic) */
    var styleRow = document.createElement('div');
    styleRow.className = 'share-style-row';
    styleRow.setAttribute('role', 'group');
    styleRow.setAttribute('aria-label', 'Card style');

    var styleLabels = { pretty: 'Pretty', clean: 'Clean', classic: 'Classic' };
    styleBtns = STYLES.map(function (st) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'share-pill';
      btn.setAttribute('data-style', st);
      btn.textContent = styleLabels[st];
      btn.addEventListener('click', function () {
        state.style = st;
        savePrefs();
        syncModalControls();
      });
      styleRow.appendChild(btn);
      return btn;
    });

    /* Row 3: Color swatches */
    swatchRowEl = document.createElement('div');
    swatchRowEl.className = 'share-swatch-row';
    swatchRowEl.setAttribute('role', 'group');
    swatchRowEl.setAttribute('aria-label', 'Card color');

    /* Row 4: Extras (Verse #, Copy text, Download PNG) */
    var extraRow = document.createElement('div');
    extraRow.className = 'share-extra-row';

    numToggleBtn = document.createElement('button');
    numToggleBtn.type = 'button';
    numToggleBtn.className = 'share-extra-btn';
    numToggleBtn.textContent = 'Verse #';
    numToggleBtn.addEventListener('click', function () {
      state.showNumbers = !state.showNumbers;
      savePrefs();
      syncModalControls();
    });

    var copyTextBtn = document.createElement('button');
    copyTextBtn.type = 'button';
    copyTextBtn.className = 'share-extra-btn';
    copyTextBtn.textContent = 'Copy text';
    copyTextBtn.addEventListener('click', function () {
      var payload = getSelectedPayload();
      if (!payload) return;
      copyPlainText(payload.copyString, function (ok) {
        setStatus(ok ? 'Copied verse text.' : 'Clipboard unavailable.');
      });
    });

    var downloadBtn = document.createElement('button');
    downloadBtn.type = 'button';
    downloadBtn.className = 'share-extra-btn web-only';
    downloadBtn.textContent = 'Save PNG';
    downloadBtn.addEventListener('click', function () { exportCard(true); });

    extraRow.appendChild(numToggleBtn);
    extraRow.appendChild(copyTextBtn);
    extraRow.appendChild(downloadBtn);

    statusEl = document.createElement('p');
    statusEl.className = 'share-status';
    statusEl.setAttribute('role', 'status');

    controls.appendChild(ratioRow);
    controls.appendChild(styleRow);
    controls.appendChild(swatchRowEl);
    controls.appendChild(extraRow);
    controls.appendChild(statusEl);

    sheet.appendChild(top);
    sheet.appendChild(stage);
    sheet.appendChild(controls);
    modalEl.appendChild(sheet);

    modalEl.addEventListener('click', function (event) {
      if (event.target === modalEl) closeModal();
    });

    document.body.appendChild(modalEl);
  }

  function openModal() {
    var payload = getSelectedPayload();
    if (!payload) return;
    if (!modalEl) buildModal();
    state.lastFocused = document.activeElement;
    state.modalOpen = true;
    modalEl.hidden = false;
    document.documentElement.classList.add('share-open');
    setStatus('');
    syncModalControls();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(drawCard);
    }
    var closeBtn = modalEl.querySelector('.share-icon-btn');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (!modalEl || !state.modalOpen) return;
    state.modalOpen = false;
    modalEl.hidden = true;
    document.documentElement.classList.remove('share-open');
    if (state.lastFocused && typeof state.lastFocused.focus === 'function') {
      state.lastFocused.focus();
    }
  }

  function init() {
    var page = document.body && document.body.getAttribute('data-page');
    if (page !== 'day' && page !== 'kathisma') return;

    loadPrefs();
    buildSelectionBar();

    var main = document.querySelector('main');
    if (!main) return;

    main.addEventListener('click', function (event) {
      var p = event.target && event.target.closest ? event.target.closest('p.verse') : null;
      if (!p || !main.contains(p)) return;

      /* Let normal text drag-selection work without toggling. */
      var sel = window.getSelection ? window.getSelection() : null;
      if (sel && String(sel).trim().length > 0) return;

      var info = chapterInfoForVerse(p);
      if (state.chapterKey && state.chapterKey !== info.key) {
        var old = document.querySelectorAll('p.verse.verse-selected');
        for (var i = 0; i < old.length; i++) old[i].classList.remove('verse-selected');
      }

      p.classList.toggle('verse-selected');
      var remaining = document.querySelectorAll('p.verse.verse-selected');
      state.chapterKey = remaining.length ? info.key : null;
      state.chapterTitle = remaining.length ? info.title : '';
      syncBar();
    });

    /* Clear selection if Kathisma switcher reloads psalter text */
    var kSelect = document.getElementById('kathisma-select');
    if (kSelect) {
      kSelect.addEventListener('change', clearSelection);
    }

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        if (state.modalOpen) closeModal();
        else if (state.selectedEls.length) clearSelection();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
