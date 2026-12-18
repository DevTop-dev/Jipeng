/*
 * HELP – renderer
 * Teljesen szimulált macOS desktop. Semmihez nem nyúl a valódi rendszerben.
 */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ config */
  const CONFIG = {
    WAVES: [1, 3, 6, 10, 16],      // ennyi HELP ablak jelenik meg hullámonként
    FIRST_WINDOW_DELAY: 5200,      // ms: ennyi idő után nyílik az első ablak
    SHOW_EXIT_HINT: true,          // rövid "Press esc to exit" jelzés indításkor
    VOLUME_STEPS: 16,
    DEFAULT_VOLUME: 10,            // 0..16
    RAMP_SECONDS: 10               // a hacker eső ennyi idő alatt éri el a teljes sűrűséget
  };

  const $ = (id) => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const quit = () => { try { window.HELP.quit(); } catch (_) { window.close(); } };

  /* --------------------------------------------------------------- wallpaper */
  function ribbon(x, W, H, o, dpr) {
    const pts = [];
    for (let px = -24; px <= W + 24; px += 14) {
      const t = px / W, k = Math.PI * 2;
      const y = H * o.base + o.amp * H * (
        Math.sin(t * o.f * k + o.ph) * 0.6 +
        Math.sin(t * o.f * 2.1 * k + o.ph * 1.7) * 0.26 +
        Math.sin(t * o.f * 0.5 * k + o.ph * 0.6) * 0.5);
      pts.push([px, y]);
    }
    const body = new Path2D();
    body.moveTo(-24, H + 24);
    pts.forEach(([px, y]) => body.lineTo(px, y));
    body.lineTo(W + 24, H + 24); body.closePath();
    const g = x.createLinearGradient(0, H * (o.base - o.amp), W, H * (o.base + o.amp + 0.3));
    g.addColorStop(0, o.c1); g.addColorStop(1, o.c2);
    x.fillStyle = g; x.fill(body);
    const crest = new Path2D();
    pts.forEach(([px, y], i) => (i ? crest.lineTo(px, y) : crest.moveTo(px, y)));
    x.lineWidth = 1.6; x.strokeStyle = o.hl; x.stroke(crest);
  }

  function paintWallpaper() {
    const c = $('wall');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = innerWidth, H = innerHeight;
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    c.style.width = W + 'px'; c.style.height = H + 'px';
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);

    const P = dark.matches ? {
      base: ['#04061c', '#0e0b40', '#1c1058'],
      glows: [[.86, .12, .75, 'rgba(112,84,255,.48)'], [.08, .92, .85, 'rgba(255,92,112,.30)'], [.55, 1.05, .6, 'rgba(255,150,70,.32)']],
      hl: 'rgba(255,255,255,.14)',
      ribbons: [
        { base: .40, amp: .10, f: 1.1, ph: .6, c1: 'rgba(96,64,235,.60)', c2: 'rgba(170,70,225,.55)' },
        { base: .55, amp: .09, f: 1.3, ph: 2.1, c1: 'rgba(190,64,200,.66)', c2: 'rgba(255,100,120,.56)' },
        { base: .70, amp: .08, f: 1.6, ph: 4.0, c1: 'rgba(255,110,100,.72)', c2: 'rgba(255,170,80,.66)' },
        { base: .87, amp: .06, f: 1.2, ph: 5.2, c1: 'rgba(60,30,150,.78)', c2: 'rgba(20,12,80,.88)' }]
    } : {
      base: ['#4f7cff', '#8b6cff', '#d48cf5'],
      glows: [[.80, .08, .75, 'rgba(255,255,255,.50)'], [.14, .95, .85, 'rgba(255,140,170,.42)']],
      hl: 'rgba(255,255,255,.35)',
      ribbons: [
        { base: .40, amp: .10, f: 1.1, ph: .6, c1: 'rgba(120,90,255,.66)', c2: 'rgba(200,110,240,.60)' },
        { base: .55, amp: .09, f: 1.3, ph: 2.1, c1: 'rgba(235,120,215,.72)', c2: 'rgba(255,150,140,.62)' },
        { base: .70, amp: .08, f: 1.6, ph: 4.0, c1: 'rgba(255,160,120,.78)', c2: 'rgba(255,205,130,.72)' },
        { base: .87, amp: .06, f: 1.2, ph: 5.2, c1: 'rgba(100,70,220,.72)', c2: 'rgba(60,40,170,.82)' }]
    };

    const bg = x.createLinearGradient(0, 0, W * .8, H);
    P.base.forEach((s, i) => bg.addColorStop(i / (P.base.length - 1), s));
    x.fillStyle = bg; x.fillRect(0, 0, W, H);

    P.glows.forEach(([cx, cy, r, col]) => {
      const rg = x.createRadialGradient(cx * W, cy * H, 0, cx * W, cy * H, r * Math.max(W, H));
      rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = rg; x.fillRect(0, 0, W, H);
    });

    try { x.filter = 'blur(1.4px)'; } catch (_) {}
    P.ribbons.forEach((o) => ribbon(x, W, H, { ...o, hl: P.hl }, dpr));
    try { x.filter = 'none'; } catch (_) {}

    // finom filmszem, mint a valódi háttérképeken
    const n = document.createElement('canvas'); n.width = n.height = 192;
    const nx = n.getContext('2d'); const id = nx.createImageData(192, 192);
    for (let i = 0; i < id.data.length; i += 4) {
      const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 20;
    }
    nx.putImageData(id, 0, 0);
    x.globalAlpha = .55; x.fillStyle = x.createPattern(n, 'repeat'); x.fillRect(0, 0, W, H); x.globalAlpha = 1;
  }

  /* ------------------------------------------------------------ desktop icons */
  const ICONS = {
    drive: `<svg viewBox="0 0 64 64"><defs>
      <linearGradient id="dt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fcfcfd"/><stop offset="1" stop-color="#c3c6ce"/></linearGradient>
      <linearGradient id="db" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a3a8b2"/><stop offset="1" stop-color="#6f7480"/></linearGradient></defs>
      <path d="M9 14h46q4 0 4.2 4l1.6 22q.3 5-4 5H7.2q-4.300 0-4-5l1.6-22Q5 14 9 14z" fill="url(#dt)" stroke="rgba(0,0,0,.2)" stroke-width=".6"/>
      <path d="M3.4 38h57.2l.2 2q.3 5-4 5H7.2q-4.300 0-4-5z" fill="url(#db)"/>
      <rect x="9" y="40" width="18" height="2.4" rx="1.2" fill="rgba(255,255,255,.38)"/>
      <circle cx="52" cy="41.2" r="1.7" fill="#5ce07f"/>
      <path d="M9.500 15.500h45" stroke="rgba(255,255,255,.9)" stroke-width="1" stroke-linecap="round"/></svg>`,
    folder: `<svg viewBox="0 0 64 64"><defs>
      <linearGradient id="fb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5db8ff"/><stop offset="1" stop-color="#2a82ee"/></linearGradient>
      <linearGradient id="ff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#94d6ff"/><stop offset="1" stop-color="#43a2fb"/></linearGradient></defs>
      <path d="M5 14q0-4 4-4h15.500l5 5H55q4 0 4 4v31q0 4-4 4H9q-4 0-4-4z" fill="url(#fb)"/>
      <rect x="5" y="21" width="54" height="33" rx="4" fill="url(#ff)"/>
      <path d="M8 21.500h48" stroke="rgba(255,255,255,.65)" stroke-width="1" stroke-linecap="round"/></svg>`,
    shot: `<svg viewBox="0 0 64 64"><defs>
      <linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d2a8a"/><stop offset=".55" stop-color="#a33fc4"/><stop offset="1" stop-color="#ff8a5c"/></linearGradient></defs>
      <rect x="5" y="11" width="54" height="40" rx="3" fill="#fff" stroke="rgba(0,0,0,.2)" stroke-width=".6"/>
      <rect x="7" y="13" width="50" height="36" rx="1.600" fill="url(#sg)"/>
      <path d="M7 39q10-7 20-2t30-4v16H7z" fill="rgba(255,255,255,.18)"/>
      <rect x="40" y="15" width="15" height="3" rx="1.500" fill="rgba(255,255,255,.35)"/></svg>`
  };

  function buildIcons() {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    const shotName = `Screenshot ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} at ${p(d.getHours())}.${p(d.getMinutes())}.${p(d.getSeconds())}`;
    const defs = [['drive', 'Macintosh HD'], ['folder', 'Documents'], ['folder', 'Downloads'], ['shot', shotName]];
    const host = $('icons');
    defs.forEach(([k, label]) => {
      const el = document.createElement('div');
      el.className = 'ic';
      el.innerHTML = `<div class="ico">${ICONS[k]}</div><div class="lb"></div>`;
      el.querySelector('.lb').textContent = label;
      el.addEventListener('pointerdown', (e) => { e.stopPropagation(); selectIcon(el); });
      host.appendChild(el);
    });
    $('stage').addEventListener('pointerdown', () => selectIcon(null));
  }
  function selectIcon(el) {
    document.querySelectorAll('.ic.sel').forEach((n) => n.classList.remove('sel'));
    if (el) el.classList.add('sel');
  }

  /* ------------------------------------------------------ menu bar + Dock (szimulált) */
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const p2 = (n) => String(n).padStart(2, '0');
  const clockText = (d = new Date()) => `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}  ${p2(d.getHours())}:${p2(d.getMinutes())}`;

  const MB = {
    mark: '<svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><rect x="1.500" y="1.500" width="5.600" height="5.600" rx="1.600"/><rect x="8.900" y="1.500" width="5.600" height="5.600" rx="1.600"/><rect x="1.500" y="8.900" width="5.600" height="5.600" rx="1.600"/><rect x="8.900" y="8.900" width="5.600" height="5.600" rx="1.600"/></svg>',
    moon: '<svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><path d="M13.200 9.600A6 6 0 1 1 6.400 2.800a5 5 0 0 0 6.800 6.800z"/></svg>',
    play: '<svg width="16" height="16" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.400" fill="none" stroke="currentColor" stroke-width="1.300"/><path d="M6.600 5.200l4.600 2.800-4.600 2.800z" fill="currentColor"/></svg>',
    wifi: '<svg width="17" height="16" viewBox="0 0 16 16"><path d="M1.400 6a9.200 9.200 0 0 1 13.200 0M3.700 8.600a5.800 5.800 0 0 1 8.600 0M6 11a2.600 2.600 0 0 1 4 0" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round"/><circle cx="8" cy="13.100" r="1.150" fill="currentColor"/></svg>',
    search: '<svg width="15" height="15" viewBox="0 0 16 16"><circle cx="6.800" cy="6.800" r="4.800" fill="none" stroke="currentColor" stroke-width="1.600"/><path d="M10.400 10.400L14.400 14.400" stroke="currentColor" stroke-width="1.700" stroke-linecap="round"/></svg>',
    cc: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="2.600" width="14" height="4.600" rx="2.300" opacity=".9"/><circle cx="4.200" cy="4.900" r="1.500" fill="#222" opacity=".85"/><rect x="1" y="8.800" width="14" height="4.600" rx="2.300" opacity=".9"/><circle cx="11.800" cy="11.100" r="1.500" fill="#222" opacity=".85"/></svg>'
  };

  function buildMenubar() {
    const bar = document.createElement('div');
    bar.id = 'menubar';
    bar.innerHTML = `<div class="mb-l"><span class="mb-i mb-mark">${MB.mark}</span><span class="mb-i b">Finder</span>` +
      ['File', 'Edit', 'View', 'Go', 'Window', 'Help'].map((t) => `<span class="mb-i">${t}</span>`).join('') +
      `</div><div class="mb-r"><span class="mb-i">${MB.moon}</span><span class="mb-i">${MB.play}</span>` +
      `<span class="mb-i" id="mb-bat"><svg width="25" height="13" viewBox="0 0 25 13"><rect x=".6" y=".6" width="21" height="11.800" rx="3.200" fill="none" stroke="currentColor" stroke-opacity=".55" stroke-width="1.100"/><rect id="mb-lvl" x="2.200" y="2.200" width="17.800" height="8.600" rx="1.800" fill="currentColor"/><path d="M23 4.300v4.400c1-.4 1.600-1.200 1.600-2.200S24 4.700 23 4.300z" fill="currentColor" fill-opacity=".55"/></svg></span>` +
      `<span class="mb-i">${MB.wifi}</span><span class="mb-i">${MB.search}</span><span class="mb-i">${MB.cc}</span>` +
      `<span class="mb-i mb-clock" id="mb-clock">${clockText()}</span></div>`;
    $('stage').appendChild(bar);
    const tick = () => { const t = clockText(); const el = $('mb-clock'); if (el && el.textContent !== t) el.textContent = t; };
    setInterval(tick, 1000);
    try {
      navigator.getBattery && navigator.getBattery().then((b) => {
        const upd = () => { const l = $('mb-lvl'); if (l) l.setAttribute('width', String(Math.max(1.5, 17.8 * b.level))); };
        upd(); b.addEventListener('levelchange', upd);
      });
    } catch (_) {}
  }

  const sq = (a, b, g, o = {}) => ({ bg: [a, b], g: `<svg viewBox="0 0 64 64">${g}</svg>`, ...o });
  function dockItems() {
    const d = new Date();
    const cal = `<rect width="64" height="64" fill="#fff"/><text x="32" y="19" text-anchor="middle" font-family="-apple-system,Helvetica,Arial" font-size="11" font-weight="700" fill="#ff3b30" letter-spacing=".6">${MO[d.getMonth()].toUpperCase()}</text><text x="32" y="49" text-anchor="middle" font-family="-apple-system,Helvetica,Arial" font-size="31" font-weight="300" fill="#1c1c1e">${d.getDate()}</text>`;
    const grid = [['#ff5f57', '#ffbd2e', '#28c840'], ['#4aa8ff', '#af52de', '#ff6482'], ['#30d5c8', '#ff9f0a', '#8e8e93']]
      .map((row, r) => row.map((c, i) => `<rect x="${12 + i * 14}" y="${12 + r * 14}" width="11" height="11" rx="3" fill="${c}"/>`).join('')).join('');
    return [
      sq('#5ab8ff', '#1f78f0', '<path d="M11 23q0-3 3-3h12l4 4h20q3 0 3 3v18q0 3-3 3H14q-3 0-3-3z" fill="#fff"/>', { n: 'Files', run: 1 }),
      sq('#f3f3f6', '#c9ccd4', grid, { n: 'Launcher' }),
      sq('#ffffff', '#dce8f8', '<circle cx="32" cy="32" r="21" fill="none" stroke="#3a8ef6" stroke-width="3.200"/><g transform="rotate(45 32 32)"><path d="M32 13l6 19H26z" fill="#ff4d4d"/><path d="M32 51l6-19H26z" fill="#b9bfcc"/></g>', { n: 'Browser' }),
      sq('#6ce07c', '#1fbf3a', '<path d="M32 14c-10.500 0-19 6.600-19 14.800 0 4.700 2.800 8.800 7.200 11.500-.6 3.200-2.500 5.800-4.700 7.800 4.400-.2 8.400-2 11.100-4.300 1.100.2 2.200.3 3.400.3 10.500 0 19-6.600 19-14.800S42.500 14 32 14z" fill="#fff"/>', { n: 'Chat', run: 1 }),
      sq('#56b6ff', '#1a6df0', '<rect x="11" y="18" width="42" height="28" rx="4.500" fill="#fff"/><path d="M12.500 21.500L32 36l19.500-14.500" fill="none" stroke="#2a7df0" stroke-width="3" stroke-linejoin="round"/>', { n: 'Mail', run: 1, badge: '27' }),
      sq('#9be6a8', '#4fbf6a', '<path d="M6 46L58 20" stroke="#fff" stroke-width="7" opacity=".85"/><path d="M32 11c-7.500 0-12.500 5.300-12.500 11.600 0 8.600 12.500 23.400 12.500 23.400s12.500-14.800 12.500-23.400C44.500 16.300 39.500 11 32 11z" fill="#ff4a45"/><circle cx="32" cy="22.600" r="4.800" fill="#fff"/>', { n: 'Maps' }),
      sq('#ffffff', '#eceef2', '<rect x="9" y="12" width="46" height="40" rx="7" fill="#9ad2ff"/><circle cx="22" cy="25" r="6" fill="#ffc400"/><path d="M9 46l15-16 10 11 8-8 13 13v2a7 7 0 0 1-7 7H16a7 7 0 0 1-7-7z" fill="#34c759"/>', { n: 'Gallery' }),
      sq('#62e581', '#22b845', '<rect x="10" y="20" width="29" height="24" rx="6.500" fill="#fff"/><path d="M42 29.500l12-7.500v20l-12-7.500z" fill="#fff"/>', { n: 'Video' }),
      sq('#ffffff', '#ffffff', cal, { n: 'Calendar' }),
      sq('#dcb88e', '#b88a5a', '<circle cx="32" cy="25" r="9.500" fill="#fff"/><path d="M13 52c1.500-11.500 9.500-17 19-17s17.500 5.500 19 17z" fill="#fff"/>', { n: 'Contacts' }),
      sq('#ffffff', '#f1f1f4', '<circle cx="17" cy="20" r="4.200" fill="none" stroke="#ff9500" stroke-width="2.600"/><rect x="27" y="18" width="24" height="4.200" rx="2.100" fill="#d6d8de"/><circle cx="17" cy="32" r="4.200" fill="none" stroke="#34c759" stroke-width="2.600"/><rect x="27" y="30" width="24" height="4.200" rx="2.100" fill="#d6d8de"/><circle cx="17" cy="44" r="4.200" fill="none" stroke="#0a84ff" stroke-width="2.600"/><rect x="27" y="42" width="24" height="4.200" rx="2.100" fill="#d6d8de"/>', { n: 'Reminders' }),
      sq('#ffffff', '#f3f3f3', '<rect width="64" height="17" fill="#ffd60a"/><path d="M12 31h40M12 40h40M12 49h26" stroke="#d8d2b0" stroke-width="2.200" stroke-linecap="round"/>', { n: 'Notes', run: 1 }),
      sq('#ffffff', '#f2f3f6', '<path d="M10 42c5-20 11-22 14-10s8 9 12-4 11-1 15-6" fill="none" stroke="#ff9f0a" stroke-width="4.200" stroke-linecap="round"/><path d="M12 50c8-8 14-4 20-8s12-2 20-10" fill="none" stroke="#0a84ff" stroke-width="3.600" stroke-linecap="round" opacity=".9"/>', { n: 'Board' }),
      sq('#34343a', '#000000', '<rect x="11" y="16" width="42" height="28" rx="4.500" fill="none" stroke="#fff" stroke-width="3"/><path d="M28 24l11 6-11 6z" fill="#fff"/><path d="M24 50h16" stroke="#fff" stroke-width="3" stroke-linecap="round"/>', { n: 'Video Player' }),
      sq('#ff7b8e', '#f0213b', '<path d="M42 13v27.500a7.500 7.500 0 1 1-4.200-6.700V23l-14 3v19.500a7.500 7.500 0 1 1-4.200-6.700V22z" fill="#fff"/>', { n: 'Music', run: 1 }),
      sq('#52de7c', '#1fa84a', '<rect x="13" y="33" width="9.500" height="17" rx="2.400" fill="#fff"/><rect x="27.300" y="20" width="9.500" height="30" rx="2.400" fill="#fff"/><rect x="41.500" y="27" width="9.500" height="23" rx="2.400" fill="#fff"/>', { n: 'Charts' }),
      sq('#52b9ff', '#1a63f0', '<path d="M15 25h34l-2.200 26H17.200z" fill="#fff"/><path d="M24 25v-4a8 8 0 0 1 16 0v4" fill="none" stroke="#fff" stroke-width="3.600" stroke-linecap="round"/>', { n: 'Store' }),
      sq('#cfd3dc', '#8a8f9c', '<circle cx="32" cy="32" r="17" fill="none" stroke="#f4f5f8" stroke-width="8" stroke-dasharray="5.600 5.600"/><circle cx="32" cy="32" r="12.500" fill="#f4f5f8"/><circle cx="32" cy="32" r="5.200" fill="#8a8f9c"/>', { n: 'Settings' }),
      sq('#44506a', '#1b2133', '<circle cx="32" cy="32" r="18.500" fill="none" stroke="#fff" stroke-width="3"/><ellipse cx="32" cy="32" rx="8.500" ry="18.500" fill="none" stroke="#fff" stroke-width="2.600"/><path d="M13.500 32h37" stroke="#fff" stroke-width="2.600"/>', { n: 'Web', run: 1 }),
      sq('#ff5c62', '#d4122a', '<circle cx="32" cy="32" r="17.500" fill="none" stroke="#fff" stroke-width="4.200"/><path d="M28 23.500l12.500 8.500L28 40.500z" fill="#fff"/>', { n: 'Player' }),
      sq('#1d1d22', '#050507', '<path d="M32 13l16 9.500v19L32 51l-16-9.500v-19z" fill="none" stroke="#ff2d55" stroke-width="4.200" stroke-linejoin="round"/>', { n: 'Games' }),
      'sep',
      sq('#4fe57e', '#12b44a', '<circle cx="32" cy="32" r="18.500" fill="none" stroke="#fff" stroke-width="4.200"/><path d="M25.500 24.500c1 6.500 6.500 12.500 13.500 14.500l3.200-4.200-5.200-3.200-2.200 2.200c-3-1-5.200-4-6.200-6.200l2.200-2.200-3.200-5.200z" fill="#fff"/>', { n: 'Messenger' }),
      sq('#ffffff', '#ececef', '<path d="M17 9h21l11 11v35H17z" fill="#fff" stroke="#cfd2da" stroke-width="2"/><rect x="11" y="30" width="32" height="15" rx="3.200" fill="#e5322d"/><text x="27" y="41.200" text-anchor="middle" font-family="-apple-system,Helvetica,Arial" font-size="9.600" font-weight="700" fill="#fff">PDF</text>', { n: 'Reader' }),
      sq('#ff6c4f', '#e8321f', '<path d="M20 19l13 13-13 13M33 19l13 13-13 13" fill="none" stroke="#fff" stroke-width="5.200" stroke-linecap="round" stroke-linejoin="round"/>', { n: 'Transfer' }),
      'sep',
      sq('#2b2b30', '#0d0d10', '<rect x="10" y="16" width="44" height="32" rx="3.500" fill="#17171a" stroke="#80808a" stroke-width="2"/><path d="M10 24h44" stroke="#80808a" stroke-width="2"/><path d="M16 31h18M16 37h26" stroke="#5a5a62" stroke-width="2.200" stroke-linecap="round"/>', { n: 'Recent', square: 1 }),
      { n: 'Trash', bg: null, g: '<svg viewBox="0 0 64 64"><rect x="13" y="12" width="38" height="5.400" rx="2.700" fill="#dfe2ea"/><path d="M17 19h30l-3 35H20z" fill="rgba(214,218,228,.34)" stroke="#dfe2ea" stroke-width="2.600" stroke-linejoin="round"/><path d="M26 26l1 22M32 26v22M38 26l-1 22" stroke="#dfe2ea" stroke-width="2.200" stroke-linecap="round"/></svg>' }
    ];
  }

  function buildDock() {
    const wrap = document.createElement('div'); wrap.id = 'dock-wrap';
    const dock = document.createElement('div'); dock.id = 'dock';
    wrap.appendChild(dock); $('stage').appendChild(wrap);
    const items = [], seps = [];
    dockItems().forEach((d) => {
      if (d === 'sep') { const s = document.createElement('div'); s.className = 'dsep'; dock.appendChild(s); seps.push(s); return; }
      const it = document.createElement('div'); it.className = 'ditem' + (d.run ? ' run' : '');
      const bg = d.bg ? `background:linear-gradient(${d.bg[0]},${d.bg[1]});` : '';
      it.innerHTML = `<div class="dtip">${d.n}</div><div class="dicon${d.bg ? ' sq' : ''}${d.square ? ' flat' : ''}" style="${bg}">${d.g}${d.badge ? `<i class="dbadge">${d.badge}</i>` : ''}</div>`;
      it.addEventListener('click', () => {
        const ic = it.querySelector('.dicon'), h = it.offsetHeight;
        ic.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-h * 0.62}px)`, offset: .22 }, { transform: 'translateY(0)', offset: .45 },
          { transform: `translateY(${-h * 0.4}px)`, offset: .68 }, { transform: 'translateY(0)' }], { duration: 950, easing: 'ease-out' });
      });
      dock.appendChild(it); items.push(it);
    });

    let base = 48, cx = [];
    const MAXS = 1.7;
    function size() {
      base = clamp(Math.floor((innerWidth * 0.9 - 24 - seps.length * 17) / items.length - 5), 32, 56);
      items.forEach((it) => { it.style.width = it.style.height = base + 'px'; });
      dock.style.height = (base + 15) + 'px';
      requestAnimationFrame(() => { cx = items.map((it) => { const r = it.getBoundingClientRect(); return r.left + r.width / 2; }); });
    }
    function mag(x) {
      const R = base * 2.6;
      items.forEach((it, i) => {
        const t = Math.abs(x - cx[i]) / R;
        const s = t >= 1 ? 1 : 1 + (MAXS - 1) * (1 + Math.cos(Math.PI * t)) / 2;
        const px = Math.round(base * s); it.style.width = it.style.height = px + 'px';
      });
    }
    wrap.addEventListener('pointermove', (e) => mag(e.clientX));
    wrap.addEventListener('pointerleave', () => items.forEach((it) => { it.style.width = it.style.height = base + 'px'; }));
    size(); addEventListener('resize', size);
  }

  /* ----------------------------------------------------------------- windows */
  const layer = $('windows');
  const wins = new Set();
  let zTop = 10, active = null, alive = 0, pending = 0, wave = -1, nextTimer = null, finaleStarted = false;

  const SVG_C = '<svg viewBox="0 0 12 12"><path d="M3.700 3.700l4.600 4.600M8.300 3.700L3.700 8.300" stroke="rgba(80,0,0,.72)" stroke-width="1.15" stroke-linecap="round"/></svg>';
  const SVG_M = '<svg viewBox="0 0 12 12"><path d="M3 6h6" stroke="rgba(100,60,0,.78)" stroke-width="1.2" stroke-linecap="round"/></svg>';
  const SVG_Z = '<svg viewBox="0 0 12 12"><path d="M3.300 3.300h3.700L3.300 7zM8.700 8.700H5L8.700 5z" fill="rgba(0,70,0,.78)"/></svg>';

  function setRect(el, l, t, w, h) {
    el.style.left = l + 'px'; el.style.top = t + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px';
  }

  function activate(el) {
    if (active === el) return;
    if (active) active.classList.remove('active');
    active = el; el.classList.add('active'); el.style.zIndex = ++zTop;
  }
  function refocus() {
    let top = null;
    wins.forEach((w) => { if (!top || +w.style.zIndex > +top.style.zIndex) top = w; });
    active = null; if (top) activate(top);
  }

  function makeWindow(r, waveIdx) {
    const el = document.createElement('div');
    el.className = 'win';
    el.innerHTML = `<div class="tb"><div class="lights"><b class="c">${SVG_C}</b><b class="m">${SVG_M}</b><b class="z">${SVG_Z}</b></div></div>
      <div class="body"><div class="help" data-t="HELP">HELP</div></div>`;
    setRect(el, r.x, r.y, r.w, r.h);
    if (waveIdx >= 3) {
      el.classList.add('glitch');
      el.style.setProperty('--gx', (1.2 + (waveIdx - 2) * 0.7).toFixed(1) + 'px');
      el.style.setProperty('--gd', rand(3.2, 7.5).toFixed(2) + 's');
      el.style.setProperty('--gl', (-rand(0, 7)).toFixed(2) + 's');
    }
    el._d = { zoom: false, prev: null };
    el.addEventListener('animationend', (e) => { if (e.animationName === 'win-open') el.classList.add('ready'); if (e.animationName === 'win-shake') el.classList.remove('shake'); });
    el.addEventListener('pointerdown', () => activate(el), true);

    const lights = el.querySelector('.lights');
    lights.querySelector('.c').addEventListener('click', (e) => { e.stopPropagation(); closeWindow(el); });
    lights.querySelector('.m').addEventListener('click', (e) => { e.stopPropagation(); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('ready', 'shake'); });
    lights.querySelector('.z').addEventListener('click', (e) => { e.stopPropagation(); zoomWindow(el); });

    // húzás a címsornál
    const tb = el.querySelector('.tb');
    tb.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.lights') || e.button !== 0) return;
      const sx = e.clientX, sy = e.clientY, ox = el.offsetLeft, oy = el.offsetTop;
      tb.setPointerCapture(e.pointerId);
      const mv = (ev) => {
        el.style.left = (ox + ev.clientX - sx) + 'px';
        el.style.top = clamp(oy + ev.clientY - sy, 24, innerHeight - 40) + 'px';
      };
      const up = () => { tb.removeEventListener('pointermove', mv); tb.removeEventListener('pointerup', up); tb.removeEventListener('pointercancel', up); };
      tb.addEventListener('pointermove', mv); tb.addEventListener('pointerup', up); tb.addEventListener('pointercancel', up);
    });

    layer.appendChild(el);
    wins.add(el);
    activate(el);
    return el;
  }

  function zoomWindow(el) {
    const d = el._d;
    el.classList.add('ready', 'anim');
    if (!d.zoom) {
      d.prev = { l: el.offsetLeft, t: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
      const w = innerWidth * 0.72, h = innerHeight * 0.72;
      setRect(el, (innerWidth - w) / 2, (innerHeight - h) / 2, w, h); d.zoom = true;
    } else {
      const p = d.prev; setRect(el, p.l, p.t, p.w, p.h); d.zoom = false;
    }
    setTimeout(() => el.classList.remove('anim'), 420);
  }

  function closeWindow(el) {
    if (el._closing) return;
    el._closing = true;
    wins.delete(el); alive--;
    el.classList.add('closing');
    setTimeout(() => el.remove(), 190);
    if (active === el) refocus();
    onWindowClosed();
  }

  function onWindowClosed() {
    if (alive + pending > 0 || finaleStarted || nextTimer) return;
    nextTimer = setTimeout(() => { nextTimer = null; nextWave(); }, 140); // "azonnal" – egy lélegzetnyi késéssel
  }

  /* wave planning: best-candidate sampling → természetes, szétszórt elrendezés */
  function planRects(n, i) {
    const W = innerWidth, H = innerHeight, out = [];
    for (let k = 0; k < n; k++) {
      let w, h;
      if (i === 0) { w = 440; h = 276; }
      else {
        w = rand(300, 430) + i * 14 + (Math.random() < 0.16 * i ? rand(80, 200) : 0);
        h = Math.round(w * rand(0.58, 0.68)) + 12;
      }
      w = Math.round(Math.min(w, W * 0.5)); h = Math.round(Math.min(h, H * 0.55));
      if (i === 0) { out.push({ x: Math.round((W - w) / 2), y: Math.round((H - h) / 2 - 28), w, h, cx: W / 2, cy: H / 2 }); continue; }
      const overX = i >= 3 ? w * 0.22 : 0, overY = i >= 3 ? h * 0.22 : 0;
      let best = null, bd = -1;
      for (let c = 0; c < 16; c++) {
        const x = rand(-6, Math.max(0, W - w) + overX), y = rand(34, Math.max(34, H - h - 70) + overY);
        const yy = clamp(y, 34, H - 120), cx = x + w / 2, cy = yy + h / 2;
        let md = 1e9; out.forEach((o) => { md = Math.min(md, Math.hypot(cx - o.cx, cy - o.cy)); });
        if (md > bd) { bd = md; best = { x: Math.round(x), y: Math.round(yy), w, h, cx, cy }; }
      }
      out.push(best);
    }
    return out;
  }

  function spawnWave(i) {
    const n = CONFIG.WAVES[i];
    const rects = planRects(n, i);
    pending += n;
    const gap = i === 0 ? 0 : clamp(150 - i * 28, 28, 150);
    let t = 60;
    rects.forEach((r) => {
      t += gap * rand(0.6, 1.4);
      setTimeout(() => { pending--; alive++; makeWindow(r, i); }, t);
    });
  }

  function nextWave() {
    wave++;
    if (wave >= CONFIG.WAVES.length) { finale(); return; }
    spawnWave(wave);
  }

  /* ------------------------------------------------------------------- audio */
  const Snd = {
    ctx: null, gain: null, vol: CONFIG.DEFAULT_VOLUME, muted: false, ready: false,
    level() { return this.muted ? 0 : Math.pow(this.vol / CONFIG.VOLUME_STEPS, 2); },
    apply(ramp = 0.06) {
      if (!this.gain) return;
      const t = this.ctx.currentTime;
      this.gain.gain.cancelScheduledValues(t);
      this.gain.gain.setTargetAtTime(this.level(), t, ramp);
    },
    async init() {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.gain = this.ctx.createGain(); this.gain.gain.value = 0;
        this.gain.connect(this.ctx.destination);
        const u8 = await window.HELP.loadAudio();
        const ab = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
        const buf = await this.ctx.decodeAudioData(ab);
        const src = this.ctx.createBufferSource();
        src.buffer = buf; src.loop = true;           // megszakítás nélküli, végtelenített háttérzene
        src.connect(this.gain); src.start(0);
        this.ready = true;
        this.apply(0.7);                              // lágy felfutás
        const resume = () => { if (this.ctx.state !== 'running') this.ctx.resume(); };
        ['pointerdown', 'keydown'].forEach((ev) => addEventListener(ev, resume, { capture: true }));
        this.ctx.onstatechange = resume;
        resume();
      } catch (e) { console.error('audio', e); }
    }
  };

  const hud = $('hud'), segs = $('segs');
  let hudTimer = 0;
  for (let i = 0; i < CONFIG.VOLUME_STEPS; i++) segs.appendChild(document.createElement('i'));
  function showHUD() {
    const n = Snd.muted ? 0 : Snd.vol;
    [...segs.children].forEach((s, i) => s.classList.toggle('on', i < n));
    const f = Snd.muted ? 0 : Snd.vol / CONFIG.VOLUME_STEPS;
    $('w1').style.opacity = f > 0.01 ? 1 : 0; $('w2').style.opacity = f > 0.34 ? 1 : 0; $('w3').style.opacity = f > 0.67 ? 1 : 0;
    $('mute').style.opacity = Snd.muted ? 1 : 0;
    hud.classList.add('show'); clearTimeout(hudTimer);
    hudTimer = setTimeout(() => hud.classList.remove('show'), 1500);
  }

  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); quit(); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); Snd.muted = false; Snd.vol = Math.min(CONFIG.VOLUME_STEPS, Snd.vol + 1); Snd.apply(); showHUD(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); Snd.vol = Math.max(0, Snd.vol - 1); Snd.apply(); showHUD(); }
    else if (e.key === 'm' || e.key === 'M') { Snd.muted = !Snd.muted; Snd.apply(); showHUD(); }
    else if ((e.key === 'w' || e.key === 'W') && e.metaKey && active && !finaleStarted) { e.preventDefault(); closeWindow(active); }
  });
  addEventListener('contextmenu', (e) => e.preventDefault());

  /* -------------------------------------------------------------- hacker rain */
  const GLYPHS = '01' + '23456789ABCDEF' + 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ';
  const GL = [...GLYPHS];
  const LEVELS = 22;

  function tone(t) { // 0..1 → szín
    const r = t > 0.86 ? ((t - 0.86) / 0.14) * 150 : 0;
    const g = 255 * Math.pow(t, 1.35);
    const b = 72 * Math.pow(t, 1.35) + r * 0.9;
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }

  class Rain {
    constructor() {
      this.cv = $('rain'); this.ctx = this.cv.getContext('2d', { alpha: false });
      this.bv = $('bloom'); this.bctx = this.bv.getContext('2d');
      this.running = false; this.t0 = 0; this.last = 0; this.frame = 0; this.slow = 0; this.ema = 16;
      this.build();
    }
    build() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.dpr = dpr;
      const W = innerWidth, H = innerHeight;
      this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr);
      this.bw = Math.max(64, Math.round(W / 6)); this.bh = Math.max(36, Math.round(H / 6));
      this.bv.width = this.bw; this.bv.height = this.bh;
      const cfg = [
        { size: 11, alpha: .36, speed: [7, 15], len: [10, 24], bin: .55 },
        { size: 16, alpha: .64, speed: [10, 21], len: [12, 28], bin: .72 },
        { size: 24, alpha: 1, speed: [14, 31], len: [10, 30], bin: .86 }
      ];
      this.layers = cfg.map((c) => this.makeLayer(c, dpr, W, H));
    }
    makeLayer(c, dpr, W, H) {
      const cw = Math.round(c.size * 0.62 * dpr), ch = Math.round(c.size * 1.18 * dpr);
      const pad = Math.ceil(c.size * 0.42 * dpr);
      const sw = cw + pad * 2, sh = ch + pad * 2;
      const atlas = document.createElement('canvas');
      atlas.width = sw * (LEVELS + 1); atlas.height = sh * GL.length;
      const a = atlas.getContext('2d');
      a.font = `600 ${Math.round(c.size * dpr)}px Menlo, "SF Mono", Monaco, "Courier New", monospace`;
      a.textAlign = 'center'; a.textBaseline = 'middle';
      GL.forEach((g, gi) => {
        for (let l = 0; l <= LEVELS; l++) {
          const cx = l * sw + sw / 2, cy = gi * sh + sh / 2;
          if (l === LEVELS) { // fej: izzó, majdnem fehér-zöld
            a.save(); a.shadowColor = 'rgba(80,255,130,1)'; a.shadowBlur = c.size * 0.7 * dpr; a.fillStyle = '#e4ffea';
            a.fillText(g, cx, cy); a.fillText(g, cx, cy); a.restore();
          } else { a.fillStyle = tone((l + 1) / LEVELS); a.fillText(g, cx, cy); }
        }
      });
      const cols = Math.ceil(W * dpr / cw) + 1, rows = Math.ceil(H * dpr / ch) + 1;
      const L = { ...c, cw, ch, pad, sw, sh, atlas, cols, rows, on: true, cl: [] };
      for (let i = 0; i < cols; i++) {
        const col = { x: i * cw, chars: new Uint8Array(rows), head: 0, len: 0, speed: 0, wait: rand(0, 7) };
        for (let r = 0; r < rows; r++) col.chars[r] = this.pick(L);
        this.arm(L, col, false); col.wait = rand(0, 7);
        L.cl.push(col);
      }
      return L;
    }
    pick(L) { return Math.random() < L.bin ? (Math.random() < .5 ? 0 : 1) : 2 + ((Math.random() * (GL.length - 2)) | 0); }
    density() { return clamp((performance.now() - this.t0) / 1000 / CONFIG.RAMP_SECONDS, 0.04, 1); }
    arm(L, col, withWait = true) {
      col.len = (rand(L.len[0], L.len[1])) | 0;
      col.speed = rand(L.speed[0], L.speed[1]);
      col.head = -rand(0, 6);
      if (withWait) { const d = this.density(); col.wait = rand(0, 0.65) / (0.16 + d * 0.84) - 0.1 * d; if (col.wait < 0) col.wait = 0; }
    }
    start() {
      this.t0 = performance.now(); this.running = true; this.last = performance.now();
      const loop = (now) => { if (!this.running) return; this.draw(now); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
    draw(now) {
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      this.ema = this.ema * 0.95 + dt * 1000 * 0.05;
      if (this.ema > 26) { if (++this.slow > 90) { const l = this.layers.find((x) => x.on && x.size === 11) || this.layers.find((x) => x.on && x.size === 16); if (l && this.layers.filter((x) => x.on).length > 1) l.on = false; this.slow = 0; this.ema = 16; } } else this.slow = 0;
      const c = this.ctx;
      c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, this.cv.width, this.cv.height);
      for (const L of this.layers) {
        if (!L.on) continue;
        c.globalAlpha = L.alpha;
        for (const col of L.cl) {
          if (col.wait > 0) { col.wait -= dt; continue; }
          const prev = Math.floor(col.head);
          col.head += col.speed * dt;
          const hr = Math.floor(col.head);
          if (hr !== prev && hr >= 0 && hr < L.rows) col.chars[hr] = this.pick(L);
          if (Math.random() < 0.10) col.chars[(Math.random() * L.rows) | 0] = this.pick(L);
          if (hr - col.len > L.rows) { this.arm(L, col); continue; }
          for (let i = 0; i < col.len; i++) {
            const row = hr - i;
            if (row < 0 || row >= L.rows) continue;
            const lvl = i === 0 ? LEVELS : Math.max(0, Math.floor(Math.pow(1 - i / col.len, 1.55) * (LEVELS - 1)));
            c.drawImage(L.atlas, lvl * L.sw, col.chars[row] * L.sh, L.sw, L.sh, col.x - L.pad, row * L.ch - L.pad, L.sw, L.sh);
          }
        }
      }
      c.globalAlpha = 1;
      if ((this.frame++ & 1) === 0) this.bctx.drawImage(this.cv, 0, 0, this.bw, this.bh);
    }
    stop() { this.running = false; }
  }

  let rain = null;
  let rainTimer = 0;
  function startRain() {
    document.body.classList.add('rain');
    addEventListener('mousemove', () => {
      document.body.classList.add('moved'); clearTimeout(rainTimer);
      rainTimer = setTimeout(() => document.body.classList.remove('moved'), 1600);
    });
    rain = new Rain();
    rain.start();
    $('rainwrap').classList.add('on');
    addEventListener('resize', () => { rain.stop(); rain = new Rain(); rain.start(); });
  }

  /* ------------------------------------------------------------------ finale */
  async function finale() {
    if (finaleStarted) return;
    finaleStarted = true;
    const dim = $('dim'); dim.style.display = 'block';
    const a = dim.animate([
      { opacity: 0, offset: 0 }, { opacity: 0.16, offset: 0.14 }, { opacity: 0.08, offset: 0.2 },
      { opacity: 0.42, offset: 0.38 }, { opacity: 0.3, offset: 0.44 }, { opacity: 0.74, offset: 0.7 },
      { opacity: 0.66, offset: 0.74 }, { opacity: 0.95, offset: 0.9 }, { opacity: 1, offset: 1 }
    ], { duration: 4400, easing: 'linear', fill: 'forwards' });
    $('stage').animate([
      { transform: 'none', filter: 'none', offset: 0 },
      { transform: 'translateX(-3px)', filter: 'hue-rotate(-18deg) saturate(1.4)', offset: 0.2 },
      { transform: 'none', filter: 'none', offset: 0.22 },
      { transform: 'translateX(4px) scaleY(1.004)', filter: 'hue-rotate(24deg) contrast(1.15)', offset: 0.45 },
      { transform: 'none', filter: 'none', offset: 0.47 }, { transform: 'none', filter: 'none', offset: 1 }
    ], { duration: 4400, easing: 'linear' });
    await a.finished;
    $('stage').style.visibility = 'hidden';   // a sötét mögött már nem kell renderelni
    await wait(1400);                         // teljes fekete
    startRain();
  }

  /* -------------------------------------------------------------------- boot */
  async function boot() {
    buildIcons();
    buildMenubar();
    buildDock();
    paintWallpaper();
    dark.addEventListener('change', paintWallpaper);
    addEventListener('resize', () => { if (!finaleStarted) paintWallpaper(); });

    Snd.init();                                           // a zene az indításkor azonnal indul
    await wait(250);
    $('boot').classList.add('off');                       // lágy fade-in a fekete képernyőből
    if (CONFIG.SHOW_EXIT_HINT) {
      await wait(1500); $('hint').classList.add('show');
      setTimeout(() => $('hint').classList.remove('show'), 4600);
    }
    await wait(Math.max(0, CONFIG.FIRST_WINDOW_DELAY - 1750));
    nextWave();                                           // első HELP ablak
  }

  document.fonts && document.fonts.ready ? document.fonts.ready.then(boot) : boot();
})();
