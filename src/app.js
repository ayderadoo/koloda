/* Экраны и сценарий: старт → пачка → карты и моменты → коллекция. */
(function () {
  const App = window.App;
  const CFG = window.CONFIG;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s) => String(s || '').replace(/\{name\}/g, CFG.name);
  const S = { chat: null, chats: null, period: { kind: 'year' }, deck: null, idx: 0, busy: false };
  let tg = null;

  /* ---------- утилиты ---------- */
  App.initials = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0]).join('').toUpperCase() || '?';
  App.mediaLabel = (m) => ({ voice: 'Голосовое сообщение · ' + sec(m.dur), round: 'Видеосообщение · ' + sec(m.dur), sticker: 'Стикер ' + (m.emoji || ''), photo: 'Фотография', video: 'Видео', gif: 'GIF', audio: 'Аудио', file: 'Файл' }[m.kind] || m.text);
  const sec = (s) => Math.floor((s || 0) / 60) + ':' + String((s || 0) % 60).padStart(2, '0');
  App.mix = (a, b, k) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return 'rgb(' + x.map((v, i) => Math.round(v * k + y[i] * (1 - k))).join(',') + ')'; };
  const NAMEC = ['#ff8a65', '#64b5f6', '#81c784', '#ba68c8', '#ffd54f', '#4dd0e1', '#f06292'];
  App.nameColor = (n) => { let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) | 0; return NAMEC[Math.abs(h) % NAMEC.length]; };
  let toastT;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }

  /* ---------- скины ---------- */
  function syncTelegramColors() {
    if (!tg) return;
    try {
      const { bg } = App.skin;
      tg.setHeaderColor(bg);
      tg.setBackgroundColor(bg);
      tg.setBottomBarColor?.(bg);
    } catch { /* Старый клиент Telegram */ }
  }

  function applySkin(name) {
    const sk = CFG.skins[name] || CFG.skins.neutral;
    App.skin = sk; App.skinName = name;
    const r = document.documentElement.style;
    r.setProperty('--acc', sk.accent); r.setProperty('--acc2', sk.accent2); r.setProperty('--bg', sk.bg);
    document.documentElement.classList.toggle('winter', !!sk.winter);
    App.setParticles(sk.particles, sk.accent, sk.accent2);
    $('[data-c=lead]').textContent = sk.lead || CFG.lead;
    $('#exampleTitle').textContent = sk.exampleTitle || 'Главное слово';
    $('#exampleWord').textContent = sk.example || 'капибара';
    const [left, center, right] = ({
      newyear: ['snow', 'word', 'greetings'], valentine: ['compliments', 'hearts', 'heartStickers'],
      birthday: ['gifts', 'birthdays', 'wishes'], summer: ['outside', 'travel', 'heat'],
      neutral: ['night', 'emoji', 'cuteday']
    })[name];
    for (const [selector, id] of [['.sample.left', left], ['.sample.center', center], ['.sample.right', right]]) {
      const el = $(selector);
      $('.sticker', el)?.remove();
      el.insertAdjacentHTML('afterbegin', App.sticker(id));
      if (selector === '.sample.center') App.playSticker(el.firstElementChild, id);
    }
    $('[data-c=hook]').textContent = fmt(sk.hook || CFG.hook);
    $$('.skin').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.skin === name)));
    const meta = $('meta[name=theme-color]'); if (meta) meta.content = sk.bg;
    syncTelegramColors();
  }

  /* ---------- экраны ---------- */
  function show(id) {
    $$('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
    if (S.screen !== id) generation++;
    if (id !== 'pack') { clearTimeout(openTimer); cancelAnimationFrame(hold.raf); }
    if (id !== 'reveal') { clearEffects(); App.tiltTarget(null); }
    S.screen = id;
    if (id !== 'reveal') document.body.style.removeProperty('--sky');
    if (tg) { try { id === 'start' ? tg.BackButton.hide() : tg.BackButton.show(); } catch (e) {} }
  }
  function back() {
    if ($('#movie').open) return $('#movie').close();
    if ($('.sheet.on')) return closeSheets();
    if (S.screen === 'loading') return cancel();
    if (S.screen === 'reveal') { if (S.idx > 0) go(S.idx - 1); else { preparePack(); show('pack'); } }
    else if (S.screen === 'final' || S.screen === 'pack') show('start');
  }

  /* ---------- карта ---------- */
  function valClass(it) {
    if (it.emoji) return 'emo';
    const n = [...String(it.value)].length;
    if (it.small || n > 22) return 'l4';
    if (it.big && n <= 6) return 'big';
    return n <= 8 ? '' : n <= 12 ? 'l2' : 'l3';
  }
  function cardHTML(it, animate = false) {
    const R = CFG.rarities[it.rarity];
    const [tone, deep] = App.palette(it);
    const value = animate && !reduced.matches && /^[\d\s:]+(?:\s[а-яё]+)?$/i.test(it.value) ? esc(it.value).replace(/\d/g, digit =>
      `<span class="digit"><b data-prev="${(+digit + 9) % 10}">${digit}</b></span>`
    ) : esc(it.value);
    let extra = '';
    if (it.bars) extra = it.bars.slice(0, 4).map((b) => `<div class="c-bar"><span>${esc(b.label)}</span><i><b style="width:${b.pct}%"></b></i><em>${esc(b.val)}</em></div>`).join('');
    else if (it.hours) extra = `<div class="c-hours">${it.hours.map((h) => `<i class="${h === 1 ? 'pk' : ''}" style="height:${Math.max(4, h * 100)}%"></i>`).join('')}</div>`;
    else if (it.rows && it.id !== 'summary') extra = `<div class="c-rows">${it.rows.slice(-4).map(([a, b]) => `<span>${esc(a)}</span><b>${esc(b)}</b>`).join('')}</div>`;
    return `<div class="card r-${it.rarity}" style="--tone:${tone};--deep:${deep}"><div class="in"><div class="card-art">${App.sticker(it.id)}</div>
      ${it.rarity === 'common' ? '' : `<div class="c-top"><span class="pill">${App.icon('star')}${R.label}</span></div>`}
      <div class="c-title">${esc(it.title)}</div>
      <div class="c-val ${valClass(it)}">${value}</div>
      <div class="c-cap">${esc(it.id === 'total' && it.bars ? '' : it.caption)}</div>
      <div class="c-extra">${extra}</div>
    </div><div class="holo"></div><div class="glare"></div></div>`;
  }
  function bubble(m, deck, rc) {
    const group = deck.type === 'group' || !deck.me;
    const name = group && !m.own ? `<span class="nm" style="color:color-mix(in srgb, ${App.nameColor(m.from)} 42%, #062744)">${esc(m.from)}</span>` : '';
    const tm = `<span class="tm">${App.hm(m.t)}${m.own ? App.icon('check2') : ''}</span>`;
    const cls = 'bub ' + (m.own ? 'out' : 'in') + (m.hl ? ' hl' : '');
    const tag = m.hl ? ` data-tag="вот оно"` : '';
    if (m.kind === 'voice') {
      const bars = Array.from({ length: 28 }, (_, i) => `<i style="height:${25 + Math.abs(Math.sin(i * 1.7 + m.t)) * 75}%"></i>`).join('');
      return `<div class="${cls}"${tag}>${name}<div class="voice"><span class="pl">${App.icon('play')}</span><div><div class="wave">${bars}</div><small>${sec(m.dur)}</small></div></div>${tm}</div>`;
    }
    if (m.kind === 'round') return `<div class="${cls} roundv"${tag}><span>${sec(m.dur)}</span></div>`;
    if (m.kind === 'sticker') return `<div class="${cls} stick"${tag}>${esc(m.emoji || '🙂')}</div>`;
    const body = m.kind === 'text' ? esc(m.text) : `<span class="media">${esc(App.mediaLabel(m))}</span>`;
    return `<div class="${cls}"${tag}>${name}${body}${tm}</div>`;
  }
  function momentHTML(it, deck) {
    const R = CFG.rarities[it.rarity];
    const group = deck.type === 'group';
    const peer = deck.title || deck.other;
    const sub = group ? deck.people.length + ' ' + App.plural(deck.people.length, 'участник', 'участника', 'участников') : it.date;
    let delay = 0;
    let day = '';
    const bubs = it.lines.map((m) => { const dd = App.dLong(m.t); const sep = dd !== day ? '<div class="ph-date">' + esc(dd) + '</div>' : ''; day = dd; return sep + bubble(m, deck).replace('class="bub', `style="animation-delay:${(delay += 0.14).toFixed(2)}s" class="bub`); }).join('');
    return `<div class="moment" style="--rc:${R.color}">
      <div class="mo-head">${App.sticker(it.id)}<span class="pill" ${it.rarity === 'common' ? 'hidden' : ''} style="--rc:${R.color}">${App.icon('star')}${R.label}</span><h2>${esc(it.title)}</h2><p>${esc(it.caption)}</p></div>
      <div class="phone">
        <div class="ph-bar">${App.icon('back')}<div class="ava">${esc(App.initials(peer))}</div><div class="who"><b>${esc(peer)}</b><small>${sub}</small></div>${App.icon('dots')}</div>
        <div class="ph-body">${bubs}</div>
        <div class="ph-input">${App.icon('clip')}<span>Сообщение</span>${App.icon('mic')}</div>
      </div></div>`;
  }

  /* ---------- импорт и выбор периода ---------- */
  const dayInput = (t) => {
    const d = new Date(t);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  };

  function setLoaded() {
    const c = S.chat;
    $('#buildBtn').hidden = !c;
    $('#loaded').classList.toggle('on', !!c);
    $('#uploadBtn').className = 'btn ' + (c ? 'ghost' : 'main');
    $('#uploadBtn').lastChild.textContent = c ? 'Загрузить другой чат' : 'Загрузить переписку';
    $('#loadedName').textContent = c ? c.title + (c.demo ? ' (демо)' : '') : '';
    $('#loadedInfo').textContent = c ? App.num(c.count) + ' ' + App.plural(c.count, 'сообщение', 'сообщения', 'сообщений') + ' · ' + App.dLong(c.first) + ' — ' + App.dLong(c.last) : '';
  }

  function periodMenu() {
    const c = S.chat, p = S.period;
    const last = c && new Date(c.last);
    const labels = {
      year: 'С 1 января по 31 декабря',
      month: last ? App.MONTHS[last.getMonth()] + ' ' + last.getFullYear() : 'Месяц последнего сообщения',
    };
    $('#chips').innerHTML = Object.entries(CFG.periods).map(([k, label]) =>
      `<button class="choice" data-p="${k}" aria-pressed="${p.kind === k}"><span>${esc(label)}${labels[k] ? '<small>' + labels[k] + '</small>' : ''}</span>${App.icon('check')}</button>`
    ).join('');
    $('#dates').hidden = p.kind !== 'custom';
    $('#dFrom').value = p.from || (c ? dayInput(c.first) : '');
    $('#dTo').value = p.to || (c ? dayInput(c.last) : '');
    showErr('', '#dateErr');
    openSheet('#periodSheet');
  }

  function setPeriod(period) {
    S.period = period;
    const date = s => s.split('-').reverse().join('.');
    $('#periodLabel').textContent = period.kind === 'custom' ? date(period.from) + ' – ' + date(period.to) : CFG.periods[period.kind];
    showErr();
    closeSheets();
  }

  function showErr(message, id = '#err') {
    const el = $(id);
    el.textContent = message || '';
    el.classList.toggle('on', !!message);
    if (message) el.scrollIntoView({ block: 'nearest' });
  }

  let source = null;
  function clearResults() {
    App.prepareSticker(null);
    S.deck = null;
    App.tiltTarget(null);
    for (const el of $$('#slot, #itemBox, #finCards, #finMoments, #finMeta, #revMeta, #packMeta, #live')) el.replaceChildren();
    $('#itemShare').onclick = null;
    $('#showTitle').checked = false;
    releaseShare();
  }

  function forget() {
    setReviewFiles([]);
    source?.close();
    source = S.chat = null;
    S.busy = false;
    clearResults();
    setLoaded();
    setPeriod({ kind: 'year' });
    $('#dFrom').value = $('#dTo').value = '';
    $('#pasted').value = '';
    show('start');
  }

  async function build() {
    if (!S.chat || S.busy) return;
    const current = source;
    S.busy = true;
    showErr();
    $('#loadText').textContent = 'Собираем карты…';
    show('loading');
    try {
      const deck = await current.run({ period: { ...S.period, year: S.chat.demo ? new Date(S.chat.last).getFullYear() : new Date().getFullYear() }, theme: App.skinName });
      if (source !== current) return;
      clearResults();
      S.deck = deck;
      preparePack();
      show('pack');
    } catch (error) {
      if (source !== current) return;
      show('start');
      showErr(error.message || 'Не получилось посчитать. Попробуй другой период.');
    } finally {
      if (source === current) S.busy = false;
    }
  }

  let pending = null;
  function discardPending() {
    pending?.close();
    pending = S.chats = null;
    $('#findChat').value = '';
    $('#chatList').replaceChildren();
  }

  function cancel() {
    $('#pasted').value = '';
    if (!pending) return forget();
    discardPending();
    S.busy = false;
    show('start');
  }

  function listChats(limit = 50) {
    const q = $('#findChat').value.trim().toLowerCase();
    const matches = [];
    for (const [index, c] of S.chats.entries()) {
      if (!c.title.toLowerCase().includes(q)) continue;
      if (matches.length >= limit) { matches.push(''); break; }
      matches.push(`<button data-c="${index}"><span class="ava">${esc(App.initials(c.title))}</span><span>${esc(c.title)}<br><small>${App.num(c.count)} ${App.plural(c.count, 'сообщение', 'сообщения', 'сообщений')} · ${c.type === 'group' ? 'группа' : 'диалог'}</small></span></button>`);
    }
    $('#chatList').innerHTML = matches.join('') || 'Нет совпадений';
    $('#moreChats').hidden = matches.length <= limit;
    $('#moreChats').onclick = () => listChats(limit + 50);
  }

  async function loadChat(job) {
    if (S.busy) return;
    S.busy = true;
    showErr();
    const selecting = job.select != null;
    if (!selecting) {
      setReviewFiles(job.files || []);
      pending = App.openAnalysis();
    }
    const current = pending;
    closeSheets(true);
    $('#loadText').textContent = job.demo ? 'Открываем демо…' : 'Читаем сообщения…';
    show('loading');
    try {
      const chats = await current.run(job);
      if (pending !== current) return;
      S.busy = false;
      if (chats.length > 1) {
        S.chats = chats;
        listChats();
        show('start');
        openSheet('#chatSheet');
        return;
      }
      source?.close();
      source = pending;
      pending = null;
      discardPending();
      S.chat = chats[0];
      $('#pasted').value = '';
      setLoaded();
      build();
    } catch (error) {
      if (pending !== current) return;
      cancel();
      if (S.chat) setReviewFiles([]);
      if (job.text) { $('#pasted').value = job.text; openSheet('#pasteSheet'); }
      showErr(error.message, job.text ? '#pasteErr' : '#err');
    }
  }

  let reviewFiles = [];
  function setReviewFiles(files) {
    reviewFiles = files;
    $('#reviewName').textContent = '';
    $('#reviewShare').onclick = null;
    $$('[data-review]').forEach(b => { b.hidden = !files.length || !CFG.gate?.bot; });
  }

  function reviewDialog() {
    const bot = '@' + CFG.gate.bot;
    const share = $('#reviewShare');
    $('#reviewName').textContent = reviewFiles.map(f => f.name).join(', ');
    share.hidden = true;
    try {
      if (navigator.share && navigator.canShare?.({ files: reviewFiles })) share.hidden = false;
    } catch {}
    const manual = 'Открой чат с ' + bot + ' и прикрепи оригинал через скрепку как файл.';
    const confirm = ' Затем в чате с ботом нажми «Передать файл администраторам» для каждого документа.';
    const steps = $('#reviewSteps');
    steps.textContent = (share.hidden ? manual : 'В меню отправки выбери Telegram и ' + bot + '. Если бота нет в списке, прикрепи файл вручную в чате с ним.') + confirm;
    share.onclick = async () => {
      try { await navigator.share({ files: reviewFiles }); }
      catch (error) {
        if (error.name !== 'AbortError') { share.hidden = true; steps.textContent = manual + confirm; }
      }
    };
    openSheet('#reviewSheet');
  }

  function handleFiles(files) {
    if (S.busy || !files?.length) return;
    globalThis.KolodaGate?.report(files);
    loadChat({ files: [...files] });
  }

  /* ---------- пачка ---------- */
  let openTimer, burstTimer, buzzTimer;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function clearEffects() { clearTimeout(burstTimer); clearTimeout(buzzTimer); }
  let hold = { p: 0, down: false, done: false, last: 0, ticks: 0 };
  function zigzag() {
    const y = 18, n = 16, pts = [];
    for (let i = 0; i <= n; i++) pts.push([(i / n) * 100, y + (i % 2 ? 2.2 : -1.2)]);
    const top = 'polygon(0 0,100% 0,' + pts.slice().reverse().map((p) => p[0] + '% ' + p[1] + '%').join(',') + ')';
    const body = 'polygon(' + pts.map((p) => p[0] + '% ' + p[1] + '%').join(',') + ',100% 100%,0 100%)';
    $('.pk-part.top').style.clipPath = top; $('.pk-part.body').style.clipPath = body;
  }
  function preparePack() {
    const d = S.deck;
    const cover = $('.pk-art');
    cover.innerHTML = App.sticker('pack');
    App.playSticker(cover.firstElementChild, 'pack');
    App.prepareSticker(d.items[0].id);
    const nc = d.items.filter((i) => i.type === 'card').length, nm = d.items.length - nc;
    $('#packMeta').textContent = d.title + ' · ' + d.period.text;
    $('#packTitle').textContent = fmt(App.skin.packTitle);
    $('#packSub').textContent = App.skinName === 'newyear' && S.period.kind !== 'year' ? 'ваши итоги' : fmt(App.skin.packSub);
    $('#packCount').textContent = nc + ' ' + App.plural(nc, 'карта', 'карты', 'карт') + ' · ' + nm + ' ' + App.plural(nm, 'момент', 'момента', 'моментов');
    const pk = $('#packEl'); pk.classList.remove('torn', 'hold'); pk.style.cssText = '';
    $('.ring .rf').style.strokeDashoffset = '100';
    $('.ring').style.opacity = $('.seam').style.opacity = 0;
    hold = { p: 0, down: false, done: false, last: 0, ticks: 0 };
    $('#packHint').innerHTML = '<span class="dot"></span>Зажми пачку и держи';
    zigzag();
  }
  function holdStart(e) {
    if (hold.done || hold.down || S.screen !== 'pack' || (e && e.button !== 0)) return;
    if (e && e.type === 'pointerdown') { try { $('#packEl').setPointerCapture(e.pointerId); } catch (x) {} }
    hold.down = true; $('#packEl').classList.add('hold');
    $('#packHint').innerHTML = '<span class="dot"></span>Держи…';
    if (!hold.raf) { hold.last = performance.now(); hold.raf = requestAnimationFrame(holdLoop); }
  }
  function holdEnd() { if (hold.done) return; hold.down = false; if (hold.p < 1) $('#packHint').innerHTML = '<span class="dot"></span>Не отпускай — держи до конца'; }
  function holdLoop(now) {
    const dt = Math.min(120, now - hold.last); hold.last = now;
    hold.p = hold.down ? Math.min(1, hold.p + dt / CFG.holdMs) : Math.max(0, hold.p - dt / (CFG.holdMs * 0.6));
    const p = hold.p, pk = $('#packEl');
    $('.ring').style.opacity = Math.min(1, p * 5);
    $('.ring .rf').style.strokeDashoffset = 100 - p * 100;
    $('.seam').style.opacity = p * p;
    if (!reduced.matches) {
      const angle = Math.sin(p * p * Math.PI * 14) * 1.6 * p;
      pk.style.transform = 'translate3d(0,' + (-8 * p) + 'px,0) rotate(' + angle + 'deg) scale(' + (1 + .045 * p) + ')';
    }
    const tick = Math.floor(p * 5);
    if (hold.down && tick > hold.ticks) { App.buzz(tick > 3 ? 'medium' : 'light'); }
    hold.ticks = tick;
    if (p >= 1) { hold.raf = 0; return tear(); }
    if (p <= 0 && !hold.down) { hold.raf = 0; pk.classList.remove('hold'); pk.style.transform = ''; return; }
    hold.raf = requestAnimationFrame(holdLoop);
  }
  function tear() {
    hold.done = true;
    const pk = $('#packEl');
    pk.classList.add('torn');
    $('#packHint').textContent = '';
    const r = pk.getBoundingClientRect();
    App.burst(r.left + r.width / 2, r.top + r.height * 0.18, 42, [App.skin.accent, App.skin.accent2, '#ffffff', '#ffc94a'], 1.2);
    App.buzz('heavy');
    const fl = $('#flash');
    if (!reduced.matches) fl.animate([{ opacity: 0.35 }, { opacity: 0 }], { duration: 240, easing: 'ease-out' });
    openTimer = setTimeout(() => { S.idx = -1; renderSegs(); show('reveal'); go(0); }, reduced.matches ? 0 : 575);
  }

  /* ---------- раскрытие карт ---------- */
  function renderSegs() { $('#segs').innerHTML = S.deck.items.map(() => '<i></i>').join(''); $('#revMeta').textContent = (S.deck.demo ? 'Демо · ' : '') + S.deck.title + ' · ' + S.deck.period.text; }
  function go(i) {
    const d = S.deck;
    if (i >= d.items.length) return finale();
    if (i < 0) return;
    generation++;
    clearEffects();
    const fwd = i > S.idx;
    S.idx = i;
    const it = d.items[i];
    $('#live').textContent = it.title + '. ' + (it.value || it.caption);
    document.body.style.setProperty('--sky', App.palette(it)[0]);
    $$('#segs i').forEach((s, k) => { s.className = k < i ? 'done' : k === i ? 'now' : ''; });
    const stage = $('#stage'), slot = $('#slot');
    stage.classList.remove('glory', 'glow-rare');
    stage.style.setProperty('--rc', CFG.rarities[it.rarity].color);
    if (it.type === 'card') {
      const anim = fwd ? 'e-' + it.rarity : 'e-common';
      slot.innerHTML = `<div class="tilt" id="tilt"><div class="flip ${anim}">
        <div class="face back"></div><div class="face front">${cardHTML(it, fwd)}</div></div>
        </div>`;
      App.tiltTarget($('#tilt'));
      if (fwd && it.rarity === 'legendary') {
        stage.classList.add('glory');
        buzzTimer = setTimeout(() => App.buzz('heavy'), 180);
        burstTimer = setTimeout(() => { const r = $('#tilt') && $('#tilt').getBoundingClientRect(); if (r) App.burst(r.left + r.width / 2, r.top + r.height / 2, 140, ['#ffc94a', '#fff3c4', '#ff8a00', '#ffffff'], 1.3); App.buzz('success'); }, 535);
      } else if (fwd && it.rarity === 'rare') {
        stage.classList.add('glow-rare');
        burstTimer = setTimeout(() => { const r = $('#tilt') && $('#tilt').getBoundingClientRect(); if (r) App.burst(r.left + r.width / 2, r.top + r.height / 2, 50, ['#5cc8ff', '#c8f0ff', '#9966ff'], 0.8); App.buzz('medium'); }, 355);
      } else App.buzz('light');
    } else {
      slot.innerHTML = momentHTML(it, d);
      App.tiltTarget(null);
      if (it.rarity === 'legendary' && fwd) { stage.classList.add('glow-rare'); App.buzz('medium'); }
      const body = $('.ph-body', slot); const hl = $('.hl', slot);
      if (body && hl) body.scrollTop = hl.offsetTop - body.clientHeight / 3;
    }
    App.playSticker($('.sticker', slot), it.id);
    App.prepareSticker(d.items[i + 1]?.id);
    const last = i === d.items.length - 1;
    $('#hint').textContent = last ? 'К коллекции' : i === 0 ? 'Листай влево или нажми справа' : '';
    $('#nextBtn').setAttribute('aria-label', last ? 'К коллекции' : 'Следующая карта');
  }

  /* ---------- финал ---------- */
  function finale() {
    const d = S.deck;
    const cards = d.items.filter((i) => i.type === 'card'), mos = d.items.filter((i) => i.type === 'moment');
    const n = (r) => cards.filter((c) => c.rarity === r).length;
    $('#finTitle').textContent = fmt(App.skin.finale);
    $('#finMeta').textContent = d.title + ' · ' + d.period.text + ' · ' + App.num(d.count) + ' ' + App.plural(d.count, 'сообщение', 'сообщения', 'сообщений');
    $('#finStats').innerHTML = `<span>${cards.length} ${App.plural(cards.length, 'карта', 'карты', 'карт')}</span><span class="lg">${n('legendary')} ${App.plural(n('legendary'), 'легендарная', 'легендарные', 'легендарных')}</span><span class="rr">${n('rare')} ${App.plural(n('rare'), 'редкая', 'редкие', 'редких')}</span>`;
    const rank = { legendary: 0, rare: 1, common: 2 };
    $('#finCards').innerHTML = cards.slice().sort((a, b) => Number(b.id === 'summary') - Number(a.id === 'summary') || rank[a.rarity] - rank[b.rarity]).map((c, k) => `<button class="mini" data-i="${d.items.indexOf(c)}" style="animation-delay:${k * 0.012}s" aria-label="${esc(c.title + ': ' + c.value)}">${cardHTML(c)}</button>`).join('');
    $('#momentsTitle').hidden = !mos.length;
    $('#momentsTitle').textContent = 'Моменты из чата · ' + mos.length;
    $('#finMoments').innerHTML = mos.map((m) => `<button class="mini mo r-${m.rarity}" data-i="${d.items.indexOf(m)}">${App.icon(m.icon)}${esc(m.title)}<small>${esc(m.date)}</small></button>`).join('');
    show('final');
    $('#final .scroll').scrollTop = 0;
    App.buzz('success');
  }

  /* ---------- шторки ---------- */
  let returnFocus = null;
  function openSheet(id) {
    if (!$('.sheet.on')) returnFocus = document.activeElement;
    else closeSheets(false, true);
    const sheet = $(id);
    $('.app').inert = true;
    sheet.setAttribute('aria-modal', 'true');
    sheet.classList.add('on');
    $('.pane', sheet).scrollTop = 0;
    $('button:not([hidden]), textarea, input', sheet)?.focus({ preventScroll: true });
    try { tg?.BackButton.show(); } catch {}
  }
  function closeSheets(keep = false, replacing = false) {
    const sheet = $('.sheet.on');
    if (!sheet) return;
    sheet.classList.remove('on');
    $('.app').inert = false;
    if (!keep && sheet.id === 'chatSheet') { discardPending(); setReviewFiles([]); }
    if (!keep && sheet.id === 'pasteSheet') $('#pasted').value = '';
    if (sheet.id === 'itemSheet') { if (!replacing) generation++; App.tiltTarget(null); }
    if (sheet.id === 'shareSheet') { releaseShare(); sheet.setAttribute('aria-busy', 'false'); }
    if (!replacing) returnFocus?.focus({ preventScroll: true });
    try { if (S.screen === 'start') tg?.BackButton.hide(); } catch {}
  }
  function openItem(i) {
    const it = S.deck.items[i];
    $('#itemBox').innerHTML = it.type === 'card' ? `<div class="modal-card"><div class="tilt" id="mtilt" style="width:100%">${cardHTML(it)}</div></div>` : `<div style="height:62dvh;margin-bottom:14px">${momentHTML(it, S.deck)}</div>`;
    if (it.type === 'card') App.tiltTarget($('#mtilt'));
    $('#itemShare').onclick = () => share(it);
    openSheet('#itemSheet');
    App.playSticker($('#itemBox .sticker'), it.id);
    const body = $('#itemBox .ph-body');
    if (body) body.scrollTop = $('.hl', body).offsetTop - body.clientHeight / 3;
  }
  let lastShare = null, generation = 0, shareIndex = 0;

  function releaseShare() {
    generation++;
    if (lastShare) URL.revokeObjectURL(lastShare.url);
    $('#shareImg').alt = 'Картинка для сторис';
    $('#shareImg').removeAttribute('src');
    lastShare = null;
  }

  async function share(it) {
    const deck = S.deck;
    const id = ++generation;
    const item = it === 'deck' ? deck.items.at(-1) : it;
    const index = deck.items.indexOf(item);
    const preview = $('#shareSheet');
    const update = preview.classList.contains('on');
    const label = item.type === 'moment' ? item.title : item.title + ' — ' + item.value;
    const title = $('#showTitle').checked ? deck.title : '';
    preview.setAttribute('aria-busy', 'true');
    if (!update) toast('Готовим картинку…');
    try {
      const res = await App.renderShare(it, { ...deck, title });
      if (id !== generation) { URL.revokeObjectURL(res.url); return; }
      if (lastShare) URL.revokeObjectURL(lastShare.url);
      const text = label + '. ' + (title ? title + ', ' : '') + deck.period.text + '. Собрано в «' + CFG.name + '»' + (CFG.shareUrl ? ' · ' + CFG.shareUrl : '');
      const file = new File([res.blob], CFG.name + '-' + (index + 1) + '.png', { type: 'image/png' });
      lastShare = { ...res, text, file };
      shareIndex = index;
      $('#shareCount').textContent = (index + 1) + ' из ' + deck.items.length;
      $('#shareImg').src = res.url;
      $('#shareImg').alt = label;
      $('#shareNative').hidden = !(navigator.share && navigator.canShare?.({ files: [file] }));
      if (!update) openSheet('#shareSheet');
      $('#toast').classList.remove('on');
    } catch {
      if (id === generation) {
        if (update) closeSheets();
        toast('Не удалось создать картинку. Попробуй ещё раз.');
      }
    } finally {
      if (id === generation) preview.setAttribute('aria-busy', 'false');
    }
  }

  function chooseShare(step) {
    const items = S.deck.items;
    const item = items[(shareIndex + step + items.length) % items.length];
    share(item.id === 'summary' ? 'deck' : item);
  }
  async function shareNative() {
    try { await navigator.share({ files: [lastShare.file], text: lastShare.text }); } catch (e) { if (e && e.name !== 'AbortError') toast('Не получилось. Сохрани картинку и отправь её сам'); }
  }
  function download() {
    const a = document.createElement('a'); a.href = lastShare.url; a.download = lastShare.file.name;
    document.body.appendChild(a); a.click(); a.remove();
    toast('Если файл не скачался — зажми картинку и сохрани');
  }
  async function copyText() {
    try { await navigator.clipboard.writeText(lastShare.text); toast('Текст скопирован'); } catch (e) { toast('Не получилось скопировать'); }
  }

  /* ---------- привязка событий ---------- */
  function init() {
    document.title = CFG.name + ' — ' + CFG.hook.toLowerCase();
    $$('[data-c=name]').forEach((e) => (e.textContent = CFG.name));
    $('[data-c=lead]').textContent = CFG.lead;
    $('[data-c=privacy]').textContent = CFG.privacy;
    $$('[data-logo]').forEach((e) => (e.innerHTML = App.logo()));
    $$('[data-ic]').forEach((e) => e.insertAdjacentHTML('afterbegin', App.icon(e.dataset.ic)));

    const qs = new URLSearchParams(location.search).get('skin');
    let skin = qs || CFG.skin;
    try { if (!qs) skin = localStorage.getItem('koloda-skin') || skin; } catch {}
    $('#skins').innerHTML = CFG.availableSkins.map(k => [k, CFG.skins[k]]).map(([k, s]) =>
      `<button class="choice skin" data-skin="${k}"><i style="--color:${s.accent}"></i><span>${esc(s.title)}</span>${App.icon('check')}</button>`
    ).join('');
    $('#skinBtn').hidden = !CFG.showSkinPicker;
    $('#skinBtn').onclick = () => openSheet('#skinSheet');
    $('#skins').onclick = (e) => {
      const b = e.target.closest('.skin');
      if (!b) return;
      applySkin(b.dataset.skin);
      try { localStorage.setItem('koloda-skin', b.dataset.skin); } catch {}
      closeSheets();
    };
    applySkin(CFG.availableSkins.includes(skin) ? skin : CFG.skin);
    setPeriod(S.period);

    $('#periodBtn').onclick = periodMenu;
    $('#chips').onclick = (e) => {
      const b = e.target.closest('[data-p]');
      if (!b) return;
      if (b.dataset.p !== 'custom') return setPeriod({ kind: b.dataset.p });
      $$('#chips .choice').forEach(c => c.setAttribute('aria-pressed', String(c === b)));
      $('#dates').hidden = false;
      $('#applyDates').scrollIntoView({ block: 'nearest' });
    };
    $('#applyDates').onclick = () => {
      const from = $('#dFrom').value, to = $('#dTo').value;
      if (!from || !to) return showErr('Выбери обе даты.', '#dateErr');
      if (from > to) return showErr('Начало периода должно быть раньше конца.', '#dateErr');
      setPeriod({ kind: 'custom', from, to });
    };

    $$('[data-review]').forEach(b => { b.onclick = reviewDialog; });
    $('#reviewBot').onclick = () => {
      const url = 'https://t.me/' + CFG.gate.bot;
      if (tg?.openTelegramLink) tg.openTelegramLink(url);
      else window.open(url, '_blank', 'noopener');
    };
    $('#file').onchange = (e) => { handleFiles(e.target.files); e.target.value = ''; };
    $('#uploadBtn').onclick = $('#chooseFile').onclick = () => $('#file').click();
    $('#demoMenu').onclick = () => openSheet('#demoSheet');
    $('#demoBtn').onclick = $('#demoPersonal').onclick = () => loadChat({ demo: 'personal' });
    $('#demoGroup').onclick = () => loadChat({ demo: 'group' });
    $('#buildBtn').onclick = build;
    $('#forget').onclick = forget;
    $('#cancel').onclick = cancel;
    $('#howBtn').onclick = () => openSheet('#howSheet');
    $('#pasteBtn').onclick = () => { showErr('', '#pasteErr'); openSheet('#pasteSheet'); $('#pasted').focus(); };
    $('#useText').onclick = () => {
      const text = $('#pasted').value.trim();
      if (!text) return showErr('Сначала вставь сообщения.', '#pasteErr');
      loadChat({ text });
    };
    $('#findChat').oninput = () => listChats();
    $('#chatList').onclick = (e) => {
      const b = e.target.closest('[data-c]');
      if (b) loadChat({ select: +b.dataset.c });
    };
    const app = $('.app');
    addEventListener('dragover', (e) => { e.preventDefault(); app.classList.add('dragging'); });
    addEventListener('dragleave', (e) => { if (!e.relatedTarget) app.classList.remove('dragging'); });
    addEventListener('drop', (e) => { e.preventDefault(); app.classList.remove('dragging'); if (S.screen === 'start' && !$('.sheet.on')) handleFiles(e.dataTransfer.files); });

    // пачка
    const pk = $('#packEl');
    pk.addEventListener('pointerdown', holdStart);
    pk.addEventListener('pointerup', holdEnd);
    pk.addEventListener('pointercancel', holdEnd);
    pk.addEventListener('lostpointercapture', () => { if (hold.down) holdEnd(); });
    addEventListener('blur', () => { if (hold.down) holdEnd(); });
    pk.addEventListener('contextmenu', (e) => e.preventDefault());
    pk.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); holdStart(); } });
    pk.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') holdEnd(); });
    $('#packBack').onclick = back;

    // раскрытие: тап, свайп, клавиши
    const stage = $('#stage');
    const slot = $('#slot');
    let drag;
    function resetDrag() {
      drag = null;
      slot.style.transform = '';
      slot.classList.remove('dragging-card');
      App.resetTilt();
    }
    stage.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0 || e.target.closest('button')) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: performance.now() };
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', e => {
      if (!drag) {
        const t = $('#tilt');
        if (t && e.pointerType === 'mouse') App.pointerTilt(e, t);
        return;
      }
      if (drag.id !== e.pointerId || reduced.matches) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
      const x = dx > 0 && !S.idx ? dx * .18 : dx;
      slot.classList.add('dragging-card');
      slot.style.transform = `translateX(${x}px) rotate(${x / 28}deg)`;
    });
    stage.addEventListener('pointerup', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      const elapsed = performance.now() - drag.start;
      resetDrag();
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) go(S.idx + (dx < 0 ? 1 : -1));
      else if (Math.hypot(dx,dy) < 10 && elapsed < 400) {
        const r = stage.getBoundingClientRect();
        go(S.idx + (e.clientX - r.left < r.width * .32 ? -1 : 1));
      }
    });
    stage.addEventListener('lostpointercapture', resetDrag);
    stage.addEventListener('pointercancel', resetDrag);
    stage.addEventListener('pointerleave', App.resetTilt);
    stage.addEventListener('dragstart', e => e.preventDefault());
    $('#nextBtn').onclick = () => go(S.idx + 1);
    $('#revShare').onclick = () => share(S.deck.items[S.idx]);
    $('#revBack').onclick = back;
    $('#revSkip').onclick = finale;
    addEventListener('keydown', (e) => {
      if ($('#movie').open) return;
      if (S.screen === 'reveal' && !$('.sheet.on')) { if (e.key === 'ArrowRight') go(S.idx + 1); if (e.key === 'ArrowLeft') go(S.idx - 1); }
      if (e.key === 'Escape') { if ($('.sheet.on')) closeSheets(); else back(); }
    });

    // Для записи экрана берём только агрегаты без текста переписки и имён.
    const movie = $('#movie'), movieStop = $('#movieStop');
    let slideTimer;
    movie.onclose = () => {
      clearTimeout(slideTimer);
      movieStop.replaceChildren();
    };
    movieStop.onclick = () => movie.close();
    $('#cinema').onclick = () => {
      const safe = ['peak','total','streak','longday','summary'];
      const slides = S.deck.items.filter(it => it.type === 'card' && safe.includes(it.id));
      let index = 0;
      function slide() {
        const it = slides[index];
        movie.style.setProperty('--scene', App.palette(it)[1]);
        const clean = { id: it.id, rarity: it.rarity, no: it.no, title: it.title, value: it.value,
          caption: it.id === 'total' ? S.deck.period.text : it.caption };
        movieStop.innerHTML = '<div class="flip e-' + it.rarity + '">' + cardHTML(clean, true) + '</div>';
        App.playSticker($('.sticker', movieStop), it.id);
        index = (index + 1) % slides.length;
        slideTimer = setTimeout(slide, it.rarity === 'legendary' ? 3500 : 2450);
      }
      movie.showModal();
      slide();
    };

    // финал
    $('#final').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b && b.closest('.grid')) openItem(+b.dataset.i); });
    $('#shareDeck').onclick = () => share('deck');
    $('#replay').onclick = () => { preparePack(); show('pack'); };
    $('#again').onclick = () => { show('start'); periodMenu(); };
    $('#finBack').onclick = back;

    // шторки
    $$('.sheet').forEach((s) => s.addEventListener('click', (e) => { if (e.target === s || e.target.closest('[data-close]')) closeSheets(); }));
    $('#sharePrev').onclick = () => chooseShare(-1);
    $('#shareNext').onclick = () => chooseShare(1);
    $('#showTitle').onchange = () => chooseShare(0);
    let startX;
    $('#shareImg').addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    $('#shareImg').addEventListener('touchend', e => {
      const delta = e.changedTouches[0].clientX - startX;
      if (Math.abs(delta) > 45) chooseShare(delta < 0 ? 1 : -1);
    });
    $('#shareNative').onclick = shareNative;
    $('#shareSave').onclick = download;
    $('#shareCopy').onclick = copyText;

    // SDK может загрузиться до или после интерфейса.
    function attachTelegram() {
      tg = window.Telegram?.WebApp;
      if (!tg) return;
      try {
        tg.ready();
        tg.expand();
        tg.disableVerticalSwipes?.();
        tg.BackButton.onClick(back);
        document.documentElement.classList.add('tg');
        if ($('.sheet.on') || S.screen !== 'start') tg.BackButton.show();
        else tg.BackButton.hide();
        syncTelegramColors();
      } catch { /* В старых клиентах часть методов недоступна. */ }
    }
    if (window.Telegram?.WebApp) attachTelegram();
    else $('#telegram-sdk')?.addEventListener('load', attachTelegram, { once: true });
    show('start');
  }
  init();
})();
