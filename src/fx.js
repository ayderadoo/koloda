/* Иконки, частицы, вибрация, наклон карты. */
(function () {
  const App = (window.App = window.App || {});
  const CIRCLE = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 -${r * 2} 0`;

  const ICONS = {
    quote: 'M6 7h5v5c0 3.5-2 5.5-5 6.5M14 7h5v5c0 3.5-2 5.5-5 6.5',
    calendar: 'M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3ZM3 10h18M8 3v4M16 3v4',
    palette: 'M12 3a9 9 0 0 0 0 18c2 0 2.3-1.7 1.6-2.7-1.1-1.8.1-3.3 2-3.3H18q3 0 3-3a9 9 0 0 0-9-9ZM7 12h.2M9 8h.2M14 7h.2M17 11h.2',
    down: 'M6 9l6 6 6-6',
    check: 'M4 12l5 5L20 6',
    stack: 'M5 9h14v11H5zM7 6h10M9 3h6',
    mute: 'M4 9h4l5-4v14l-5-4H4zM17 9l4 6M21 9l-4 6',
    spark: 'M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3',
    bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
    minus: 'M4 12h4M10 12h4M16 12h4',
    sun: CIRCLE(12, 12, 4.5) + 'M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1',
    moon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z',
    flame: 'M12 22c4 0 7-3 7-7 0-4-3-6-4.5-10-2 2-3 4-3 6-1-1-2-2.2-2-4-3 2-4.5 5-4.5 8 0 4 3 7 7 7z',
    heart: 'M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z',
    mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0M12 18v3',
    pen: 'M4 20l4.5-1L19.5 8 16 4.5 5 15.5zM14 6.5l3.5 3.5',
    owl: 'M5 4l3 2.5h8L19 4v10a7 7 0 0 1-14 0z' + CIRCLE(9.5, 11, 1.6) + CIRCLE(14.5, 11, 1.6) + 'M11 15.5l1 1 1-1',
    clock: CIRCLE(12, 12, 9) + 'M12 7v5l3.5 2',
    smile: CIRCLE(12, 12, 9) + 'M8 14c1 1.5 2.4 2.3 4 2.3s3-.8 4-2.3M9 9.5v.6M15 9.5v.6',
    emoji: CIRCLE(12, 12, 9) + 'M7.5 13h9a4.5 4.5 0 0 1-9 0zM9 9v.6M15 9v.6',
    sticker: 'M5 4h10l5 5v11H5zM15 4v5h5M9 14c1.5 1.5 4.5 1.5 6 0',
    scroll: 'M8 4h10v13a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-1h10v1a3 3 0 0 0 3 3M8 4a2 2 0 0 0-2 2v10M11 8h4M11 12h4',
    dice: 'M5 5h14v14H5zM9 9h.01M15 15h.01M15 9h.01M9 15h.01M12 12h.01',
    door: 'M6 21V4h12v17M3 21h18M14.5 12.5h.01',
    lock: 'M7 10h10q3 0 3 3v5q0 3-3 3H7q-3 0-3-3v-5q0-3 3-3ZM8 10V7a4 4 0 1 1 8 0v3M12 15v1',
    upload: 'M12 15V3M6.5 8.5L12 3l5.5 5.5M3 14v4q0 3 3 3h12q3 0 3-3v-4',
    help: CIRCLE(12, 12, 9) + 'M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.6M12 16.8h.01',
    share: 'M12 15V3M7 8l5-5 5 5M5 12v8h14v-8',
    back: 'M15 5l-7 7 7 7',
    close: 'M6 6l12 12M18 6L6 18',
    refresh: 'M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5',
    copy: 'M9 9h11v11H9zM5 15V4h11',
    download: 'M12 4v12M7 11l5 5 5-5M5 20h14',
    star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.5 2.9 1-6.1L3.2 9.5l6.1-.9z',
    check2: 'M2 12.5l4 4 8-8.5M10 16.5l8-8.5',
    clip: 'M20 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.4 3.4 0 0 1 4.8 4.8l-8.4 8.4a1.8 1.8 0 0 1-2.6-2.6l7.4-7.4',
    dots: 'M12 5h.01M12 12h.01M12 19h.01',
    play: 'M8 5v14l11-7z',
    grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    tilt: 'M7 3h10v18H7zM3 8l2 4-2 4M21 8l-2 4 2 4',
  };
  App.ICONS = ICONS;
  App.icon = (n, cls) => `<svg class="i ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n] || ICONS.star}"/></svg>`;
  App.logo = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" aria-hidden="true"><rect x="3" y="7" width="21" height="27" rx="5" transform="rotate(-18 13 20)" fill="#8066fc"/><g transform="rotate(12 22 16)"><rect x="11" y="2" width="22" height="29" rx="5.5" stroke="#100e25" stroke-width="1.6" fill="#c2b3ff"/><path d="M22 7q1.2 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9Z" fill="#4932ad"/></g></svg>`;
  // Прозрачные стикеры. В интерфейсе двигаются отдельные части SVG,
  // для сторис используется тот же рисунок в спокойной позе.
  const shapes = {
    chat: ['#aa92ff', 'M21 53Q21 25 60 25T99 53V63Q99 91 64 91H53L33 102Q28 104 31 97L34 85Q21 79 21 63Z'],
    heart: ['#ff7099', 'M60 100C48 92 15 72 15 48C15 21 47 16 60 36C74 16 105 21 105 48Q105 73 60 100Z'],
    moon: ['#ffdb73', 'M76 21C51 40 68 80 100 71C88 108 32 107 22 68C13 36 45 8 76 21Z'],
    star: ['#ffd36a', 'M55 18Q60 10 65 18L77 40L101 44Q111 46 104 54L86 72L90 96Q91 104 81 100L60 89L39 100Q29 104 30 95L34 72L16 54Q9 46 19 44L43 40Z'],
    face: ['#ffcd69', 'M60 19a41 41 0 1 0 .1 0Z'],
    time: ['#81dbff', 'M60 19a41 41 0 1 0 .1 0Z'],
    mail: ['#91daff', 'M28 32H92Q104 32 104 44V82Q104 94 92 94H28Q16 94 16 82V44Q16 32 28 32Z'],
    mic: ['#90e3d4', 'M36 39a24 24 0 1 1 48 0V60a24 24 0 1 1-48 0Z'],
    snow: ['#eef8ff', 'M60 17a41 41 0 1 0 .1 0Z'],
    bolt: ['#ffda60', 'M62 14H85L68 45H92Q101 45 94 54L44 107L53 75H28Q20 75 26 67Z'],
  };
  App.sticker = (id) => {
    const key = ({
      cuteday:'heart', laugh:'face', emoji:'face', night:'moon', silence:'moon',
      quiet:'moon', speed:'bolt', voice:'mic', total:'mail', longest:'mail',
      summary:'star', starter:'snow', months:'snow', peak:'star', hour:'time',
      longday:'time', streak:'bolt', short:'mail', sticker:'face'
    })[id] || 'chat';
    const [color, path] = shapes[key];
    const hat = App.skin.winter && ['chat','snow','face','mail'].includes(key);
    const face = ({moon:'translate(0 20) scale(.76)',mail:'translate(10 26) scale(.83)',
      bolt:'translate(22 24) scale(.58)',mic:'translate(17 7) scale(.72)'})[key] || '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true" class="sticker st-${key}">
      <g stroke-linejoin="round" stroke-linecap="round">
      ${key === 'mic' ? '<path d="M25 60a35 35 0 0 0 70 0M60 95v12m-12 0h24" stroke="white" fill="none" stroke-width="6"/>' : ''}
      <path d="${path}" stroke="#fff" stroke-width="5" fill="${color}"/>
      ${key === 'mail' ? '<path d="M21 39L55 62Q60 65 65 62L99 39" fill="none" stroke="#4b97da" stroke-width="4"/>' : ''}
      ${key === 'time' ? '<g stroke="#242044" stroke-width="6"><path d="M60 60V34" class="hand"/><path d="M60 60L78 70"/></g><circle cx="60" cy="60" r="5" fill="white"/>' :
      `<g transform="${face}" fill="#262042">
        <g class="eyes">${key === 'face' || key === 'moon' ? '<path d="M40 56q5 -8 10 0m20 0q5 -8 10 0" stroke="#262042" fill="none" stroke-width="4"/>' : '<ellipse cx="46" cy="56" rx="3.5" ry="5"/><ellipse cx="74" cy="56" rx="3.5" ry="5"/>'}</g>
        <path d="M54 63q6 8 12 0" stroke="#262042" fill="none" stroke-width="3.5"/>
        <g fill="#ff6695" opacity=".7"><ellipse cx="39" cy="64" rx="5" ry="3"/><ellipse cx="81" cy="64" rx="5" ry="3"/></g>
      </g>`}
      ${hat ? '<g transform="rotate(16 85 30)" stroke="white" stroke-width="3.5"><path d="M60 27Q68 -2 88 9L104 24L90 20L93 28Z" fill="#ff5266"/><rect x="56" y="25" width="41" height="7" rx="4" fill="white"/><circle cx="104" cy="24" r="5" fill="white"/></g>' : ''}
      <path class="glint" d="M19 12Q19 23 29 23Q19 23 19 34Q19 23 9 23Q19 23 19 12ZM100 79Q100 89 109 89Q100 89 100 99Q100 89 91 89Q100 89 100 79Z" fill="#ffe699" stroke="#ffe699" stroke-width="2"/>
      </g></svg>`;
  };

  /* ---------- вибрация ---------- */
  App.buzz = function (kind) {
    const tg = window.Telegram && window.Telegram.WebApp;
    try {
      if (tg && tg.HapticFeedback && tg.initData !== undefined) {
        if (kind === 'success') tg.HapticFeedback.notificationOccurred('success');
        else tg.HapticFeedback.impactOccurred(kind === 'heavy' ? 'heavy' : kind === 'medium' ? 'medium' : 'light');
        return;
      }
    } catch (e) {}
    const pat = { light: 8, medium: 18, heavy: [30, 40, 90], success: [20, 60, 40, 60, 120] }[kind] || 10;
    try { navigator.vibrate && navigator.vibrate(pat); } catch (e) {}
  };

  /* ---------- частицы ---------- */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.getElementById('fx');
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  const amb = [], burst = [];
  let mode = 'dust', acc, acc2;
  let raf = 0, prev = 0;
  function schedule() {
    if (!raf && !reduce && !document.hidden && (amb.length || burst.length)) raf = requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', schedule);
  function size() { dpr = Math.min(1.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  addEventListener('resize', size); size();

  function seedAmb() {
    amb.length = 0;
    const n = reduce ? 0 : mode === 'snow' ? Math.min(100, Math.ceil(W / 10)) : 26;
    for (let i = 0; i < n; i++) amb.push(newAmb(true));
  }
  function newAmb(anywhere) {
    const up = mode === 'dust' || mode === 'hearts' || mode === 'sun';
    return {
      x: Math.random() * W, y: anywhere ? Math.random() * H : up ? H + 10 : -10,
      vx: (Math.random() - 0.5) * 0.3, vy: up ? -(0.15 + Math.random() * 0.45) : 0.4 + Math.random() * 0.9,
      r: mode === 'snow' ? 0.45 + Math.random() * 1.45 : mode === 'hearts' ? 5 + Math.random() * 6 : mode === 'confetti' ? 4 + Math.random() * 4 : 0.8 + Math.random() * 2,
      a: 0.25 + Math.random() * 0.6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.08, ph: Math.random() * 6,
      c: mode === 'confetti' ? ['#ffb02e', '#ff4f7b', '#5cc8ff', '#7cf29a', '#fff'][i5()] : Math.random() < 0.5 ? acc : acc2,
    };
  }
  const i5 = () => Math.floor(Math.random() * 5);
  App.setParticles = function (m, a, b) { mode = m; acc = a; acc2 = b; seedAmb(); schedule(); };

  function heart(x, y, s) {
    ctx.beginPath(); ctx.moveTo(x, y + s * 0.3);
    ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
    ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s);
    ctx.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
    ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3); ctx.fill();
  }

  App.burst = function (x, y, n, colors, power) {
    if (reduce) return;
    power = power || 1;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (2 + Math.random() * 9) * power;
      burst.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3 * power, r: 2 + Math.random() * 4, life: 1, decay: 0.008 + Math.random() * 0.014, c: colors[i % colors.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, sq: Math.random() < 0.5 });
    }
    schedule();
  };

  let t = 0;
  function frame(now) {
    raf = 0;
    if (now - prev < (burst.length ? 15 : 40)) return schedule();
    prev = now;
    t += 0.016;
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < amb.length; i++) {
      const p = amb[i];
      p.x += p.vx + Math.sin(t + p.ph) * 0.25; p.y += p.vy; p.rot += p.vr;
      if (p.y < -20 || p.y > H + 20) amb[i] = newAmb(false);
      ctx.globalAlpha = p.a * (0.6 + 0.4 * Math.sin(t * 2 + p.ph));
      ctx.fillStyle = p.c;
      if (mode === 'hearts') { ctx.globalAlpha *= 0.5; heart(p.x, p.y, p.r); }
      else if (mode === 'confetti') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha *= 0.6; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); }
      else if (mode === 'snow') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
      else { if (mode === 'sun') { ctx.shadowBlur = 12; ctx.shadowColor = p.c; } ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
    }
    for (let i = burst.length - 1; i >= 0; i--) {
      const p = burst[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.22; p.vx *= 0.985; p.life -= p.decay; p.rot += p.vr;
      if (p.life <= 0) { burst.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, p.life * 1.5); ctx.fillStyle = p.c;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.sq) ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); else { ctx.beginPath(); ctx.arc(0, 0, p.r * 0.8, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    schedule();
  }

  /* ---------- наклон карты: палец/мышь + гироскоп ---------- */
  let target = null, rx = 0, ry = 0, tx = 0, ty = 0, gyro = false, base = null;
  let tilting = false;
  function updateTilt() {
    if (target && !tilting && !reduce) {
      tilting = true;
      requestAnimationFrame(tiltLoop);
    }
  }
  App.tiltTarget = (el) => {
    target = el;
    rx = ry = tx = ty = 0;
    base = null;
    if (el && App.gyroOn && !reduce) addEventListener('deviceorientation', onOrient);
    else removeEventListener('deviceorientation', onOrient);
  };
  App.pointerTilt = function (e, el) {
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    if (px < -0.2 || px > 1.2 || py < -0.2 || py > 1.2) { tx = 0; ty = 0; return; }
    ty = (px - 0.5) * 28; tx = -(py - 0.5) * 28; updateTilt();
  };
  App.resetTilt = () => { if (!gyro) { tx = 0; ty = 0; updateTilt(); } };
  function onOrient(e) {
    if (e.beta == null) return;
    if (!base) base = { b: e.beta, g: e.gamma };
    gyro = true;
    ty = Math.max(-25, Math.min(25, (e.gamma - base.g) * 0.9));
    tx = Math.max(-25, Math.min(25, -(e.beta - base.b) * 0.7)); updateTilt();
  }
  App.gyroNeedsPermission = () => typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
  App.enableGyro = async function () {
    try {
      if (App.gyroNeedsPermission()) {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') return false;
      }
      addEventListener('deviceorientation', onOrient);
      App.gyroOn = true;
      return true;
    } catch (e) { return false; }
  };
  App.recenterGyro = () => { base = null; };
  if (!App.gyroNeedsPermission() && 'DeviceOrientationEvent' in window) App.gyroOn = true;

  function tiltLoop() {
    rx += (tx - rx) * 0.12; ry += (ty - ry) * 0.12;
    if (target && target.isConnected) {
      target.style.setProperty('--rx', rx.toFixed(2));
      target.style.setProperty('--ry', ry.toFixed(2));
      target.style.setProperty('--mx', (50 + ry * 2).toFixed(1));
      target.style.setProperty('--my', (50 - rx * 2).toFixed(1));
    }
    tilting = false;
    if (Math.abs(rx - tx) + Math.abs(ry - ty) > 0.04) updateTilt();
  }
})();
