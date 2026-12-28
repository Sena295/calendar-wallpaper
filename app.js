(() => {
  'use strict';

  // Exact 12-month palette sampled from the uploaded reference video
  const DEFAULT_PALETTE = [
    { bg: '#8BADC2', ink: '#FFFFFF' }, // 01 January  — slate sky blue
    { bg: '#132539', ink: '#FFFFFF' }, // 02 February — midnight navy
    { bg: '#97BAA7', ink: '#0A0A0A' }, // 03 March    — sage mint
    { bg: '#517357', ink: '#FFFFFF' }, // 04 April    — forest sage
    { bg: '#2B3727', ink: '#FFFFFF' }, // 05 May      — deep pine
    { bg: '#F0C13A', ink: '#0A0A0A' }, // 06 June     — mustard gold
    { bg: '#F78438', ink: '#0A0A0A' }, // 07 July     — tangerine
    { bg: '#E85E3E', ink: '#0A0A0A' }, // 08 August   — vermilion coral
    { bg: '#D2C8B1', ink: '#0A0A0A' }, // 09 September — warm linen
    { bg: '#77624A', ink: '#FFFFFF' }, // 10 October  — umber taupe
    { bg: '#3A2C27', ink: '#FFFFFF' }, // 11 November — espresso
    { bg: '#D2E3F4', ink: '#0A0A0A' }, // 12 December — ice frost
  ];

  const LOCALES = {
    en: {
      months: [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
      ],
      weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      days: (n) => `${n} Days`,
      weekends: (n) => `${n} Weekend${n === 1 ? '' : 's'}`,
      begins: (d) => `Begins ${d}`,
      ends: (d) => `Ends ${d}`,
      issue: (m) => `Issue ${pad2(m + 1)}`,
      all12: 'All 12',
      style: 'Style',
      gallerySubtitle: '12-Month Collection',
      exportAll: 'Export all 12 (4K)',
      close: 'Close (Esc)',
      exportLabel: 'Export current month',
      bgLabel: 'Background',
      inkLabel: 'Typography',
      gridLabel: 'Grid hairlines',
      todayLabel: 'Highlight today',
      safeLabel: 'Taskbar / dock margin',
      pureLabel: 'Auto-hide toolbar',
      weekStartLabel: 'Week starts',
      monday: 'Monday',
      sunday: 'Sunday',
      resetPalette: 'Reset palette',
      hint: 'Keys: ← → G F',
      saved: (name) => `Saved ${name}`,
      savingBatch: (i, t) => `Exporting ${i}/${t}…`,
      langBtn: 'EN',
    },
    pt: {
      months: [
        'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
      ],
      weekdays: ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'],
      days: (n) => `${n} Dias`,
      weekends: (n) => `${n} Fim de semana`.replace('Fim', n === 1 ? 'Fim' : 'Fins'),
      begins: (d) => `Início ${d}`,
      ends: (d) => `Término ${d}`,
      issue: (m) => `Edição ${pad2(m + 1)}`,
      all12: '12 meses',
      style: 'Estilo',
      gallerySubtitle: 'Coleção 12 Meses',
      exportAll: 'Exportar todos (4K)',
      close: 'Fechar (Esc)',
      exportLabel: 'Exportar mês atual',
      bgLabel: 'Fundo',
      inkLabel: 'Tipografia',
      gridLabel: 'Linhas da grade',
      todayLabel: 'Destacar hoje',
      safeLabel: 'Margem barra/dock',
      pureLabel: 'Ocultar barra',
      weekStartLabel: 'Semana inicia',
      monday: 'Segunda',
      sunday: 'Domingo',
      resetPalette: 'Restaurar cores',
      hint: 'Teclas: ← → G F',
      saved: (name) => `Salvo ${name}`,
      savingBatch: (i, t) => `Exportando ${i}/${t}…`,
      langBtn: 'PT',
    },
  };

  // Fix Portuguese pluralization nicely
  LOCALES.pt.weekends = (n) => (n === 1 ? '1 Fim de semana' : `${n} Fins de semana`);

  const STORAGE_KEY = 'editorial-calendar-wallpaper-v1';

  const defaultState = {
    year: 2026,
    month: 1, // 0-indexed -> 1 = February (matches reference video hero!)
    lang: 'en',
    showGrid: true,
    highlightToday: false,
    safeMargin: false,
    autoHide: true,
    weekStart: 'monday', // reference video starts rows on Monday
    customPalette: {}, // { "0": { bg, ink }, ... }
  };

  let state = loadState();
  let hideTimer = null;
  let toastTimer = null;

  const $ = (id) => document.getElementById(id);

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return `rgba(255,255,255,${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function isValidHex(str) {
    return /^#[0-9a-fA-F]{6}$/.test(str);
  }

  function luminance(hex) {
    const c = hex.replace('#', '');
    const r = parseInt(c.slice(0, 2), 16);
    const g = parseInt(c.slice(2, 4), 16);
    const b = parseInt(c.slice(4, 6), 16);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function ruleAlphaForInk(inkHex) {
    return luminance(inkHex) > 128 ? 0.14 : 0.12;
  }

  function getPalette(monthIndex) {
    const custom = state.customPalette[String(monthIndex)];
    if (custom && isValidHex(custom.bg) && isValidHex(custom.ink)) {
      return custom;
    }
    return DEFAULT_PALETTE[monthIndex];
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState };
      const parsed = JSON.parse(raw);
      return {
        ...defaultState,
        ...parsed,
        month: Math.max(0, Math.min(11, Number(parsed.month ?? defaultState.month))),
        year: Math.max(1970, Math.min(2100, Number(parsed.year ?? defaultState.year))),
        lang: parsed.lang === 'pt' ? 'pt' : 'en',
        weekStart: parsed.weekStart === 'sunday' ? 'sunday' : 'monday',
        customPalette: parsed.customPalette && typeof parsed.customPalette === 'object' ? parsed.customPalette : {},
      };
    } catch {
      return { ...defaultState };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }

  function computeMonthData(year, month, lang, weekStart) {
    const loc = LOCALES[lang];
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDow = new Date(year, month, 1).getDay(); // 0=Sun..6=Sat
    const lastDow = new Date(year, month, daysInMonth).getDay();

    let satCount = 0;
    let sunCount = 0;
    const rows = [];
    let currentRow = [];
    const breakDow = weekStart === 'sunday' ? 6 : 0; // Sun breaks Mon-start row; Sat breaks Sun-start row

    for (let d = 1; d <= daysInMonth; d++) {
      const dow = new Date(year, month, d).getDay();
      if (dow === 6) satCount++;
      if (dow === 0) sunCount++;
      currentRow.push({
        day: d,
        label: `${pad2(d)}. ${loc.weekdays[dow]}/`,
        dow,
      });
      if (dow === breakDow || d === daysInMonth) {
        rows.push(currentRow);
        currentRow = [];
      }
    }

    // Matches reference counts for all 12 months of 2026 (e.g. Feb=4, Aug=5, Mar=5, Jan=5)
    const weekendsCount = Math.max(satCount, sunCount);

    return {
      year,
      month,
      monthName: loc.months[month],
      monthNum: pad2(month + 1),
      daysInMonth,
      weekendsCount,
      firstWeekday: loc.weekdays[firstDow],
      lastWeekday: loc.weekdays[lastDow],
      metaDays: loc.days(daysInMonth),
      metaWeekends: loc.weekends(weekendsCount),
      metaBegins: loc.begins(loc.weekdays[firstDow]),
      metaEnds: loc.ends(loc.weekdays[lastDow]),
      metaIssue: loc.issue(month),
      rows,
    };
  }

  function populateMonthSelect() {
    const select = $('select-month');
    const loc = LOCALES[state.lang];
    select.innerHTML = '';
    loc.months.forEach((name, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = `${pad2(idx + 1)}  ${name}`;
      if (idx === state.month) opt.selected = true;
      select.appendChild(opt);
    });
  }

  function applyTheme(palette) {
    const root = document.documentElement.style;
    root.setProperty('--bg', palette.bg);
    root.setProperty('--ink', palette.ink);
    root.setProperty('--rule', hexToRgba(palette.ink, ruleAlphaForInk(palette.ink)));
    $('input-bg').value = palette.bg;
    $('input-bg-hex').value = palette.bg.toUpperCase();
    $('input-ink').value = palette.ink;
    $('input-ink-hex').value = palette.ink.toUpperCase();
  }

  function fitHeroMonth() {
    const el = $('hero-month');
    const band = el.parentElement;
    if (!band) return;
    el.style.transform = '';
    const maxW = band.clientWidth * 0.96;
    const actualW = el.scrollWidth;
    if (actualW > maxW && actualW > 0) {
      el.style.transform = `scale(${(maxW / actualW).toFixed(4)})`;
    }
  }

  function renderUIStrings() {
    const loc = LOCALES[state.lang];
    $('btn-lang').textContent = loc.langBtn;
    $('btn-gallery').textContent = loc.all12;
    $('btn-settings').textContent = loc.style;
    $('gallery-subtitle').textContent = loc.gallerySubtitle;
    $('btn-export-all-gallery').textContent = loc.exportAll;
    $('btn-close-gallery').textContent = loc.close;
    $('lbl-export-res').textContent = loc.exportLabel;
    $('lbl-bg').textContent = loc.bgLabel;
    $('lbl-ink').textContent = loc.inkLabel;
    $('lbl-grid').textContent = loc.gridLabel;
    $('lbl-today').textContent = loc.todayLabel;
    $('lbl-safe').textContent = loc.safeLabel;
    $('lbl-pure').textContent = loc.pureLabel;
    $('lbl-weekstart').textContent = loc.weekStartLabel;
    $('btn-reset-colors').textContent = loc.resetPalette;
    $('style-hint').textContent = loc.hint;
    const ws = $('select-weekstart');
    ws.options[0].textContent = loc.monday;
    ws.options[1].textContent = loc.sunday;
    ws.value = state.weekStart;
  }

  function render(animate = false) {
    const data = computeMonthData(state.year, state.month, state.lang, state.weekStart);
    const palette = getPalette(state.month);
    const wp = $('wallpaper');

    if (animate) {
      wp.classList.add('is-changing');
    }

    const updateDOM = () => {
      applyTheme(palette);
      renderUIStrings();
      populateMonthSelect();

      $('meta-days').textContent = data.metaDays;
      $('meta-weekends').textContent = data.metaWeekends;
      $('meta-begins').textContent = data.metaBegins;
      $('meta-ends').textContent = data.metaEnds;
      $('meta-issue').textContent = data.metaIssue;
      $('meta-year').textContent = String(data.year);
      $('toolbar-year').textContent = String(data.year);
      $('gallery-year-label').textContent = String(data.year);

      $('hero-month').textContent = data.monthName;
      $('hero-number').textContent = data.monthNum;
      document.title = `${data.monthName} ${data.year} — Calendar Wallpaper`;

      const now = new Date();
      const isCurrentMonthYear = now.getFullYear() === data.year && now.getMonth() === data.month;
      const todayDate = now.getDate();

      const listEl = $('days-list');
      listEl.innerHTML = '';
      data.rows.forEach((row) => {
        const rowDiv = document.createElement('div');
        rowDiv.className = 'days-row';
        row.forEach((item, idx) => {
          const span = document.createElement('span');
          span.className = 'day-item';
          if (state.highlightToday && isCurrentMonthYear && item.day === todayDate) {
            span.classList.add('is-today');
          }
          span.textContent = item.label + (idx < row.length - 1 ? ' ' : '');
          rowDiv.appendChild(span);
        });
        listEl.appendChild(rowDiv);
      });

      document.body.classList.toggle('no-grid', !state.showGrid);
      document.body.classList.toggle('safe-margin', state.safeMargin);
      document.body.classList.toggle('toolbar-pinned', !state.autoHide);

      $('toggle-grid').checked = state.showGrid;
      $('toggle-today').checked = state.highlightToday;
      $('toggle-safe-margin').checked = state.safeMargin;
      $('toggle-pure').checked = state.autoHide;

      fitHeroMonth();
      wp.classList.remove('is-changing');

      if (!$('gallery-overlay').hidden) {
        renderGallery();
      }
    };

    if (animate) {
      setTimeout(updateDOM, 90);
    } else {
      updateDOM();
    }
  }

  function renderGallery() {
    const grid = $('gallery-grid');
    grid.innerHTML = '';
    for (let m = 0; m < 12; m++) {
      const data = computeMonthData(state.year, m, state.lang, state.weekStart);
      const pal = getPalette(m);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'g-card' + (m === state.month ? ' is-current' : '');
      card.style.background = pal.bg;
      card.style.color = pal.ink;
      card.style.setProperty('--c-rule', hexToRgba(pal.ink, ruleAlphaForInk(pal.ink)));
      card.setAttribute('aria-label', `${data.monthName} ${data.year}`);

      const daysHtml = data.rows
        .map((r) => `<div>${r.map((x) => x.label).join(' ')}</div>`)
        .join('');

      card.innerHTML = `
        <div class="g-band">
          <div class="g-meta">
            <div>${data.metaDays}<br>${data.metaWeekends}</div>
            <div>${data.metaBegins}<br>${data.metaEnds}</div>
            <div class="g-meta-r">${data.metaIssue}<br>${data.year}</div>
          </div>
        </div>
        <div class="g-band" style="display:flex;align-items:flex-end;">
          <div class="g-month">${data.monthName}</div>
        </div>
        <div class="g-band"></div>
        <div class="g-band" style="display:flex;align-items:flex-end;">
          <div class="g-days">${daysHtml}</div>
        </div>
        <div class="g-num">${data.monthNum}</div>
      `;

      card.addEventListener('click', () => {
        state.month = m;
        saveState();
        closeGallery();
        render(true);
      });

      grid.appendChild(card);
    }
  }

  function openGallery() {
    $('export-popover').hidden = true;
    $('style-panel').hidden = true;
    $('gallery-overlay').hidden = false;
    $('btn-gallery').classList.add('tb-active');
    renderGallery();
  }

  function closeGallery() {
    $('gallery-overlay').hidden = true;
    $('btn-gallery').classList.remove('tb-active');
  }

  function showToast(msg, duration = 2600) {
    const t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      t.hidden = true;
    }, duration);
  }

  function wakeToolbar() {
    document.body.classList.add('ui-visible');
    clearTimeout(hideTimer);
    if (!state.autoHide) return;
    hideTimer = setTimeout(() => {
      if ($('export-popover').hidden && $('style-panel').hidden && $('gallery-overlay').hidden) {
        document.body.classList.remove('ui-visible');
      }
    }, 2400);
  }

  // =========================================================
  // Crisp High-Resolution Canvas Exporter (Full HD / 2K / 4K / Ultrawide)
  // =========================================================
  async function exportMonthPNG(monthIndex, width, height) {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const data = computeMonthData(state.year, monthIndex, state.lang, state.weekStart);
    const pal = getPalette(monthIndex);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    const padTop = height * (state.safeMargin ? 0.054 : 0.048);
    const padBottom = height * (state.safeMargin ? 0.086 : 0.046);
    const padX = width * 0.027;
    const gap = height * 0.018;
    const innerW = width - padX * 2;
    const innerH = height - padTop - padBottom;
    const bandH = (innerH - gap * 3) / 4;

    const bandTop = (i) => padTop + i * (bandH + gap);
    const bandBot = (i) => bandTop(i) + bandH;

    // Background fill
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle 4-band Swiss editorial horizontal hairlines
    if (state.showGrid) {
      ctx.strokeStyle = hexToRgba(pal.ink, ruleAlphaForInk(pal.ink));
      ctx.lineWidth = Math.max(1, Math.round(height / 1080));
      for (let i = 0; i < 4; i++) {
        const yT = Math.round(bandTop(i)) + 0.5;
        const yB = Math.round(bandBot(i)) + 0.5;
        ctx.beginPath();
        ctx.moveTo(padX, yT);
        ctx.lineTo(width - padX, yT);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(padX, yB);
        ctx.lineTo(width - padX, yB);
        ctx.stroke();
      }
    }

    const fontStack = `'Helvetica Neue', 'Neue Haas Grotesk Display Pro', 'Inter', Arial, sans-serif`;
    ctx.fillStyle = pal.ink;

    // Band 1: Metadata
    const metaSize = Math.round(height * 0.0138);
    const metaLead = metaSize * 1.24;
    ctx.font = `400 ${metaSize}px ${fontStack}`;
    ctx.textBaseline = 'top';
    const metaY = bandTop(0) + height * 0.006;

    ctx.textAlign = 'left';
    ctx.fillText(data.metaDays, padX, metaY);
    ctx.fillText(data.metaWeekends, padX, metaY + metaLead);

    const midX = padX + innerW * 0.302;
    ctx.fillText(data.metaBegins, midX, metaY);
    ctx.fillText(data.metaEnds, midX, metaY + metaLead);

    ctx.textAlign = 'right';
    ctx.fillText(data.metaIssue, width - padX, metaY);
    ctx.fillText(String(data.year), width - padX, metaY + metaLead);

    // Band 2: Giant hero month name
    let heroSize = Math.min(width * 0.174, height * 0.262);
    ctx.font = `400 ${heroSize}px ${fontStack}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${-heroSize * 0.048}px`;
    const measuredW = ctx.measureText(data.monthName).width;
    if (measuredW > innerW * 0.96) {
      heroSize *= (innerW * 0.96) / measuredW;
      ctx.font = `400 ${heroSize}px ${fontStack}`;
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${-heroSize * 0.048}px`;
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const heroX = padX - heroSize * 0.03;
    ctx.fillText(data.monthName, heroX, bandBot(1) - height * 0.003);

    // Band 4: Editorial day list
    const listSize = Math.round(height * 0.012);
    const listLead = listSize * 1.38;
    ctx.font = `400 ${listSize}px ${fontStack}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${-listSize * 0.01}px`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = 0.94;
    const totalListH = (data.rows.length - 1) * listLead;
    const listStartY = bandBot(3) - height * 0.008 - totalListH;
    const now = new Date();
    const isCurrentMonthYear = now.getFullYear() === data.year && now.getMonth() === data.month;

    data.rows.forEach((row, rIdx) => {
      const y = listStartY + rIdx * listLead;
      if (!state.highlightToday || !isCurrentMonthYear) {
        ctx.fillText(row.map((item) => item.label).join(' '), padX, y);
      } else {
        let xCursor = padX;
        row.forEach((item, i) => {
          const text = item.label + (i < row.length - 1 ? ' ' : '');
          const isToday = item.day === now.getDate();
          ctx.font = `${isToday ? 600 : 400} ${listSize}px ${fontStack}`;
          ctx.fillText(text, xCursor, y);
          const w = ctx.measureText(item.label).width;
          if (isToday) {
            ctx.fillRect(xCursor, y + listSize * 0.18, w, Math.max(1, height / 1080));
          }
          xCursor += ctx.measureText(text).width;
        });
      }
    });
    ctx.globalAlpha = 1;

    // Monumental bottom-right month number
    const numSize = Math.min(width * 0.275, height * 0.485);
    ctx.font = `400 ${numSize}px ${fontStack}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${-numSize * 0.055}px`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(data.monthNum, width - padX + numSize * 0.02, bandBot(3) - height * 0.004);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

    const filename = `calendar-${data.year}-${data.monthNum}-${data.monthName.toLowerCase()}-${width}x${height}.png`;

    await new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (!blob) return resolve();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        resolve();
      }, 'image/png');
    });

    return filename;
  }

  async function handleExport(spec) {
    $('export-popover').hidden = true;
    const loc = LOCALES[state.lang];
    if (spec.startsWith('all-')) {
      const [w, h] = spec.replace('all-', '').split('x').map(Number);
      for (let m = 0; m < 12; m++) {
        showToast(loc.savingBatch(m + 1, 12), 4000);
        await exportMonthPNG(m, w, h);
        await new Promise((r) => setTimeout(r, 220));
      }
      showToast(loc.saved(`12 PNGs (${w}×${h})`));
    } else {
      const [w, h] = spec.split('x').map(Number);
      const name = await exportMonthPNG(state.month, w, h);
      showToast(loc.saved(name));
    }
  }

  // =========================================================
  // Event Wiring
  // =========================================================
  function stepMonth(delta) {
    let next = state.month + delta;
    if (next < 0) {
      state.month = 11;
      state.year -= 1;
    } else if (next > 11) {
      state.month = 0;
      state.year += 1;
    } else {
      state.month = next;
    }
    saveState();
    render(true);
  }

  function bindEvents() {
    $('btn-prev').addEventListener('click', () => stepMonth(-1));
    $('btn-next').addEventListener('click', () => stepMonth(1));
    $('select-month').addEventListener('change', (e) => {
      state.month = Number(e.target.value);
      saveState();
      render(true);
    });
    $('btn-year-prev').addEventListener('click', () => {
      state.year = Math.max(1970, state.year - 1);
      saveState();
      render(true);
    });
    $('btn-year-next').addEventListener('click', () => {
      state.year = Math.min(2100, state.year + 1);
      saveState();
      render(true);
    });
    $('btn-lang').addEventListener('click', () => {
      state.lang = state.lang === 'en' ? 'pt' : 'en';
      saveState();
      render(false);
    });
    $('btn-gallery').addEventListener('click', () => {
      if ($('gallery-overlay').hidden) openGallery();
      else closeGallery();
    });
    $('btn-close-gallery').addEventListener('click', closeGallery);
    $('btn-export-all-gallery').addEventListener('click', () => handleExport('all-3840x2160'));

    $('btn-settings').addEventListener('click', (e) => {
      e.stopPropagation();
      $('export-popover').hidden = true;
      const panel = $('style-panel');
      panel.hidden = !panel.hidden;
      $('btn-settings').classList.toggle('tb-active', !panel.hidden);
    });

    $('btn-export-menu').addEventListener('click', (e) => {
      e.stopPropagation();
      $('style-panel').hidden = true;
      $('btn-settings').classList.remove('tb-active');
      const pop = $('export-popover');
      pop.hidden = !pop.hidden;
    });

    document.querySelectorAll('[data-export]').forEach((btn) => {
      btn.addEventListener('click', () => handleExport(btn.dataset.export));
    });

    $('btn-fullscreen').addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    // Color pickers & hex inputs
    const updateCustomColor = (key, val) => {
      if (!isValidHex(val)) return;
      const current = { ...getPalette(state.month) };
      current[key] = val.toUpperCase();
      state.customPalette[String(state.month)] = current;
      saveState();
      applyTheme(current);
    };

    $('input-bg').addEventListener('input', (e) => updateCustomColor('bg', e.target.value));
    $('input-ink').addEventListener('input', (e) => updateCustomColor('ink', e.target.value));
    $('input-bg-hex').addEventListener('input', (e) => {
      let v = e.target.value.trim();
      if (!v.startsWith('#')) v = '#' + v;
      if (isValidHex(v)) updateCustomColor('bg', v);
    });
    $('input-ink-hex').addEventListener('input', (e) => {
      let v = e.target.value.trim();
      if (!v.startsWith('#')) v = '#' + v;
      if (isValidHex(v)) updateCustomColor('ink', v);
    });

    $('toggle-grid').addEventListener('change', (e) => {
      state.showGrid = e.target.checked;
      saveState();
      document.body.classList.toggle('no-grid', !state.showGrid);
    });
    $('toggle-today').addEventListener('change', (e) => {
      state.highlightToday = e.target.checked;
      saveState();
      render(false);
    });
    $('toggle-safe-margin').addEventListener('change', (e) => {
      state.safeMargin = e.target.checked;
      saveState();
      document.body.classList.toggle('safe-margin', state.safeMargin);
      setTimeout(fitHeroMonth, 270);
    });
    $('toggle-pure').addEventListener('change', (e) => {
      state.autoHide = e.target.checked;
      saveState();
      document.body.classList.toggle('toolbar-pinned', !state.autoHide);
      if (state.autoHide) wakeToolbar();
    });
    $('select-weekstart').addEventListener('change', (e) => {
      state.weekStart = e.target.value === 'sunday' ? 'sunday' : 'monday';
      saveState();
      render(false);
    });
    $('btn-reset-colors').addEventListener('click', () => {
      state.customPalette = {};
      saveState();
      render(false);
    });

    // Close popovers on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.dropdown-wrap')) {
        $('export-popover').hidden = true;
      }
      if (!e.target.closest('#style-panel') && !e.target.closest('#btn-settings')) {
        $('style-panel').hidden = true;
        $('btn-settings').classList.remove('tb-active');
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepMonth(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepMonth(-1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.year = Math.min(2100, state.year + 1);
        saveState();
        render(true);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.year = Math.max(1970, state.year - 1);
        saveState();
        render(true);
      } else if (e.key.toLowerCase() === 'g') {
        if ($('gallery-overlay').hidden) openGallery();
        else closeGallery();
      } else if (e.key.toLowerCase() === 'f') {
        $('btn-fullscreen').click();
      } else if (e.key === 'Escape') {
        closeGallery();
        $('export-popover').hidden = true;
        $('style-panel').hidden = true;
        $('btn-settings').classList.remove('tb-active');
      }
    });

    // Auto-hide toolbar on mouse idle
    window.addEventListener('mousemove', wakeToolbar, { passive: true });
    window.addEventListener('touchstart', wakeToolbar, { passive: true });
    window.addEventListener('resize', fitHeroMonth, { passive: true });
  }

  // Optional URL params: ?month=8&year=2026&lang=pt&pure=1
  function applyUrlParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.has('month')) {
      const m = Number(params.get('month'));
      if (m >= 1 && m <= 12) state.month = m - 1;
    }
    if (params.has('year')) {
      const y = Number(params.get('year'));
      if (y >= 1970 && y <= 2100) state.year = y;
    }
    if (params.has('lang')) {
      const l = params.get('lang');
      if (l === 'pt' || l === 'en') state.lang = l;
    }
    if (params.get('pure') === '1') {
      state.autoHide = true;
      document.body.classList.remove('ui-visible');
    }
  }

  applyUrlParams();
  bindEvents();
  render(false);
  // Enable smooth color transitions only after the first paint so URL-loaded months don't flash from default navy
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      $('wallpaper').classList.add('transitions-enabled');
    });
  });
  if (new URLSearchParams(window.location.search).get('pure') !== '1') {
    wakeToolbar();
  }
})();
