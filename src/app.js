/* Экраны и сценарий: старт → пачка → карты и моменты → коллекция. */
(function () {
  const App = window.App;
  const CFG = window.CONFIG;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s) => String(s || '').replace(/\{name\}/g, CFG.name);
  const S = { chat: null, chats: null, period: { kind: 'all' }, deck: null, idx: 0, busy: false };
  const tg = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData !== undefined ? window.Telegram.WebApp : null;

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
  function applySkin(name) {
    const sk = CFG.skins[name] || CFG.skins.neutral;
    App.skin = sk; App.skinName = name;
    const r = document.documentElement.style;
    r.setProperty('--acc', sk.accent); r.setProperty('--acc2', sk.accent2); r.setProperty('--bg', sk.bg);
    App.setParticles(sk.particles, sk.accent, sk.accent2);
    $('[data-c=hook]').textContent = fmt(sk.hook || CFG.hook);
    $$('.skin').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.skin === name)));
    const meta = $('meta[name=theme-color]'); if (meta) meta.content = sk.bg;
    if (tg) { try { tg.setHeaderColor(sk.bg); tg.setBackgroundColor(sk.bg); tg.setBottomBarColor && tg.setBottomBarColor(sk.bg); } catch (e) {} }
  }

  /* ---------- экраны ---------- */
  function show(id) {
    $$('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
    S.screen = id;
    if (tg) { try { id === 'start' ? tg.BackButton.hide() : tg.BackButton.show(); } catch (e) {} }
  }
  function back() {
    closeSheets();
    if (S.screen === 'reveal') { if (S.idx > 0) go(S.idx - 1); else show('pack'); }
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
  function cardHTML(it, deck) {
    const R = CFG.rarities[it.rarity];
    let extra = '';
    if (it.bars) extra = it.bars.slice(0, 4).map((b) => `<div class="c-bar"><span>${esc(b.label)}</span><i><b style="width:${Math.max(4, b.pct)}%"></b></i><em>${esc(b.val)}</em></div>`).join('');
    else if (it.hours) extra = `<div class="c-hours">${it.hours.map((h) => `<i class="${h === 1 ? 'pk' : ''}" style="height:${Math.max(4, h * 100)}%"></i>`).join('')}</div>`;
    else if (it.rows) extra = `<div class="c-rows">${it.rows.slice(-4).map(([a, b]) => `<span>${esc(a)}</span><b>${esc(b)}</b>`).join('')}</div>`;
    return `<div class="card r-${it.rarity}"><div class="in">
      <div class="c-top"><span class="pill">${App.icon('star')}${R.label}</span><span class="c-no">№${it.no} из ${deck.items.length}</span></div>
      <div class="c-ic">${App.icon(it.icon)}</div>
      <div class="c-title">${esc(it.title)}</div>
      <div class="c-val ${valClass(it)}">${esc(it.value)}</div>
      <div class="c-cap">${esc(it.caption)}</div>
      <div class="c-extra">${extra || (it.foot ? `<div class="c-sub">${esc(it.foot)}</div>` : '')}</div>
      <div class="c-foot"><span class="nm">${esc(CFG.name)}</span><span>${esc(deck.period.text)}</span></div>
    </div><div class="holo"></div><div class="glare"></div></div>`;
  }
  function bubble(m, deck, rc) {
    const group = deck.type === 'group';
    const name = group && !m.own ? `<span class="nm" style="color:${App.nameColor(m.from)}">${esc(m.from)}</span>` : '';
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
    const peer = group ? deck.title : deck.other || deck.title;
    const sub = group ? deck.people.length + ' ' + App.plural(deck.people.length, 'участник', 'участника', 'участников') : 'был(а) недавно';
    let delay = 0;
    let day = '';
    const bubs = it.lines.map((m) => { const dd = App.dLong(m.t); const sep = dd !== day ? '<div class="ph-date">' + esc(dd) + '</div>' : ''; day = dd; return sep + bubble(m, deck).replace('class="bub', `style="animation-delay:${(delay += 0.12).toFixed(2)}s" class="bub`); }).join('');
    return `<div class="moment" style="--rc:${R.color}">
      <div class="mo-head"><span class="pill" style="--rc:${R.color}">${App.icon('star')}Момент · ${R.label}</span><h2>${esc(it.title)}</h2><p>${esc(it.caption)}</p></div>
      <div class="phone">
        <div class="ph-bar">${App.icon('back')}<div class="ava">${esc(App.initials(peer))}</div><div class="who"><b>${esc(peer)}</b><small>${sub}</small></div>${App.icon('dots')}</div>
        <div class="ph-body">${bubs}</div>
        <div class="ph-input">${App.icon('clip')}<span>Сообщение</span>${App.icon('mic')}</div>
      </div></div>`;
  }

  /* ---------- сборка колоды ---------- */
  function setLoaded() {
    const box = $('#loaded');
    document.getElementById('buildBtn').style.display = S.chat ? '' : 'none';
    if (!S.chat) { box.classList.remove('on'); return; }
    box.classList.add('on');
    $('#loadedName').textContent = S.chat.title + (S.chat.demo ? ' (демо)' : '');
    $('#loadedInfo').textContent = App.num(S.chat.msgs.length) + ' ' + App.plural(S.chat.msgs.length, 'сообщение', 'сообщения', 'сообщений') + ' · ' + App.dLong(S.chat.msgs[0].t) + ' — ' + App.dLong(S.chat.msgs[S.chat.msgs.length - 1].t);
    const toISO = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const a = toISO(S.chat.msgs[0].t), b = toISO(S.chat.msgs[S.chat.msgs.length - 1].t);
    $('#dFrom').min = $('#dTo').min = a; $('#dFrom').max = $('#dTo').max = b;
    if (!$('#dFrom').value) $('#dFrom').value = a;
    if (!$('#dTo').value) $('#dTo').value = b;
  }
  function showErr(t) { const e = $('#err'); e.textContent = t || ''; e.classList.toggle('on', !!t); }

  async function build() {
    if (!S.chat || S.busy) return;
    S.busy = true; showErr('');
    show('loading');
    const steps = ['Тасуем колоду…', 'Считаем слова…', 'Ищем самые милые сообщения…', 'Проверяем ночные переписки…', 'Печатаем карты…'];
    let k = 0; $('#loadText').textContent = steps[0];
    const iv = setInterval(() => { k = (k + 1) % steps.length; $('#loadText').textContent = steps[k]; }, 520);
    await new Promise((r) => setTimeout(r, 900));
    try {
      if (S.period.kind === 'custom') S.period.from = $('#dFrom').value, S.period.to = $('#dTo').value;
      S.deck = App.buildDeck(S.chat, S.period);
      preparePack();
      clearInterval(iv); show('pack');
    } catch (e) {
      clearInterval(iv); show('start'); showErr(e.message || 'Не получилось посчитать. Попробуй другой период.');
    }
    S.busy = false;
  }

  /* ---------- пачка ---------- */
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
    const nc = d.items.filter((i) => i.type === 'card').length, nm = d.items.length - nc;
    $('#packMeta').textContent = d.title + ' · ' + d.period.text;
    $('#packTitle').textContent = fmt(App.skin.packTitle);
    $('#packSub').textContent = fmt(App.skin.packSub);
    $('#packCount').textContent = nc + ' ' + App.plural(nc, 'карта', 'карты', 'карт') + ' · ' + nm + ' ' + App.plural(nm, 'момент', 'момента', 'моментов');
    const pk = $('#packEl'); pk.classList.remove('torn', 'hold'); pk.style.cssText = '';
    $('.pk-stage').style.removeProperty('--p');
    hold = { p: 0, down: false, done: false, last: 0, ticks: 0 };
    $('#packHint').innerHTML = '<span class="dot"></span>Зажми пачку и держи';
    zigzag();
  }
  function holdStart(e) {
    if (hold.done || S.screen !== 'pack') return;
    if (e && e.type === 'pointerdown') { try { e.target.setPointerCapture(e.pointerId); } catch (x) {} }
    if (!App.gyroOn && App.gyroNeedsPermission()) App.enableGyro(); // iOS: разрешение только по жесту
    hold.down = true; $('#packEl').classList.add('hold');
    $('#packHint').innerHTML = '<span class="dot"></span>Держи…';
    if (!hold.raf) { hold.last = performance.now(); hold.raf = requestAnimationFrame(holdLoop); }
  }
  function holdEnd() { if (hold.done) return; hold.down = false; if (hold.p < 1) $('#packHint').innerHTML = '<span class="dot"></span>Не отпускай — держи до конца'; }
  function holdLoop(now) {
    const dt = Math.min(120, now - hold.last); hold.last = now;
    hold.p = hold.down ? Math.min(1, hold.p + dt / CFG.holdMs) : Math.max(0, hold.p - dt / (CFG.holdMs * 0.6));
    const p = hold.p, st = $('.pk-stage'), pk = $('#packEl');
    st.style.setProperty('--p', p.toFixed(3));
    const amp = p * p * 9;
    pk.style.setProperty('--sx', ((Math.random() - 0.5) * amp).toFixed(1) + 'px');
    pk.style.setProperty('--sy', ((Math.random() - 0.5) * amp).toFixed(1) + 'px');
    pk.style.setProperty('--sr', ((Math.random() - 0.5) * p * 4).toFixed(2) + 'deg');
    const tick = Math.floor(p * 5);
    if (hold.down && tick > hold.ticks) { App.buzz(tick > 3 ? 'medium' : 'light'); }
    hold.ticks = tick;
    if (p >= 1) { hold.raf = 0; return tear(); }
    if (p <= 0 && !hold.down) { hold.raf = 0; pk.classList.remove('hold'); pk.style.removeProperty('--sx'); pk.style.removeProperty('--sy'); pk.style.removeProperty('--sr'); return; }
    hold.raf = requestAnimationFrame(holdLoop);
  }
  function tear() {
    hold.done = true;
    const pk = $('#packEl');
    pk.classList.add('torn'); pk.style.removeProperty('--sx'); pk.style.removeProperty('--sy'); pk.style.removeProperty('--sr');
    $('#packHint').textContent = '';
    const r = pk.getBoundingClientRect();
    App.burst(r.left + r.width / 2, r.top + r.height * 0.18, 110, [App.skin.accent, App.skin.accent2, '#ffffff', '#ffc94a'], 1.2);
    App.buzz('heavy');
    const fl = $('#flash');
    fl.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' });
    setTimeout(() => { S.idx = -1; renderSegs(); show('reveal'); go(0); }, 1250);
  }

  /* ---------- раскрытие карт ---------- */
  function renderSegs() { $('#segs').innerHTML = S.deck.items.map(() => '<i></i>').join(''); $('#revMeta').textContent = S.deck.title + ' · ' + S.deck.period.text; }
  function go(i) {
    const d = S.deck;
    if (i >= d.items.length) return finale();
    if (i < 0) return;
    const fwd = i > S.idx;
    S.idx = i;
    const it = d.items[i];
    $$('#segs i').forEach((s, k) => { s.className = k < i ? 'done' : k === i ? 'now' : ''; });
    const stage = $('#stage'), slot = $('#slot');
    stage.classList.remove('glory', 'glow-rare');
    stage.style.setProperty('--rc', CFG.rarities[it.rarity].color);
    if (it.type === 'card') {
      const anim = fwd ? 'e-' + it.rarity : 'e-common';
      slot.innerHTML = `<div class="tilt" id="tilt"><div class="flip ${anim}">
        <div class="face back"></div><div class="face front">${cardHTML(it, d)}</div></div>
        ${it.rarity === 'legendary' && fwd ? '<div class="r-tag">Легендарная карта</div>' : ''}</div>`;
      App.tiltTarget($('#tilt'));
      if (fwd && it.rarity === 'legendary') {
        stage.classList.add('glory');
        setTimeout(() => { App.buzz('heavy'); }, 300);
        setTimeout(() => { const r = $('#tilt') && $('#tilt').getBoundingClientRect(); if (r) App.burst(r.left + r.width / 2, r.top + r.height / 2, 140, ['#ffc94a', '#fff3c4', '#ff8a00', '#ffffff'], 1.3); App.buzz('success'); }, 1650);
      } else if (fwd && it.rarity === 'rare') {
        stage.classList.add('glow-rare');
        setTimeout(() => { const r = $('#tilt') && $('#tilt').getBoundingClientRect(); if (r) App.burst(r.left + r.width / 2, r.top + r.height / 2, 50, ['#5cc8ff', '#c8f0ff', '#9966ff'], 0.8); App.buzz('medium'); }, 1150);
      } else App.buzz('light');
      $('#hint').innerHTML = App.gyroOn ? 'Наклоняй телефон — карта ловит свет' : App.gyroNeedsPermission() ? '<button id="gyroBtn">Включить блик от наклона</button>' : 'Проведи пальцем по карте — увидишь блик';
      const gb = $('#gyroBtn'); if (gb) gb.onclick = async (e) => { e.stopPropagation(); if (await App.enableGyro()) { $('#hint').textContent = 'Наклоняй телефон — карта ловит свет'; App.recenterGyro(); } else $('#hint').textContent = 'Наклон не разрешён — проведи пальцем по карте'; };
    } else {
      slot.innerHTML = momentHTML(it, d);
      App.tiltTarget(null);
      if (it.rarity === 'legendary' && fwd) { stage.classList.add('glow-rare'); App.buzz('medium'); }
      $('#hint').textContent = 'Реальные сообщения из вашего чата';
      const body = $('.ph-body', slot); const hl = $('.hl', slot);
      if (body && hl) setTimeout(() => body.scrollTo({ top: hl.offsetTop - body.clientHeight / 2, behavior: 'smooth' }), 400);
    }
    $('#nextBtn').lastChild.textContent = i === d.items.length - 1 ? 'К коллекции' : 'Дальше';
  }

  /* ---------- финал ---------- */
  function finale() {
    const d = S.deck;
    const cards = d.items.filter((i) => i.type === 'card'), mos = d.items.filter((i) => i.type === 'moment');
    const n = (r) => cards.filter((c) => c.rarity === r).length;
    $('#finTitle').textContent = fmt(App.skin.finale);
    $('#finMeta').textContent = d.title + ' · ' + d.period.text + ' · ' + App.num(d.count) + ' ' + App.plural(d.count, 'сообщение', 'сообщения', 'сообщений');
    $('#finStats').innerHTML = `<span>${cards.length} ${App.plural(cards.length, 'карта', 'карты', 'карт')}</span><span class="lg">${n('legendary')} ${App.plural(n('legendary'), 'легендарная', 'легендарные', 'легендарных')}</span><span class="rr">${n('rare')} ${App.plural(n('rare'), 'редкая', 'редкие', 'редких')}</span><span>${mos.length} ${App.plural(mos.length, 'момент', 'момента', 'моментов')}</span>`;
    const rank = { legendary: 0, rare: 1, common: 2 };
    $('#finCards').innerHTML = cards.slice().sort((a, b) => rank[a.rarity] - rank[b.rarity]).map((c, k) => `<button class="mini" data-i="${d.items.indexOf(c)}" style="animation-delay:${k * 0.04}s" aria-label="${esc(c.title + ': ' + c.value)}">${cardHTML(c, d)}</button>`).join('');
    $('#finMoments').innerHTML = mos.map((m) => `<button class="mini mo r-${m.rarity}" data-i="${d.items.indexOf(m)}">${App.icon(m.icon)}${esc(m.title)}<small>${esc(m.date)}</small></button>`).join('');
    show('final');
    App.buzz('success');
  }

  /* ---------- шторки ---------- */
  function openSheet(id) { closeSheets(); $(id).classList.add('on'); }
  function closeSheets() { $$('.sheet').forEach((s) => s.classList.remove('on')); }
  function openItem(i) {
    const it = S.deck.items[i];
    $('#itemBox').innerHTML = it.type === 'card' ? `<div class="modal-card"><div class="tilt" id="mtilt" style="width:100%">${cardHTML(it, S.deck)}</div></div>` : `<div style="height:62dvh;margin-bottom:14px">${momentHTML(it, S.deck)}</div>`;
    if (it.type === 'card') App.tiltTarget($('#mtilt'));
    $('#itemShare').onclick = () => share(it);
    openSheet('#itemSheet');
  }
  let lastShare = null;
  async function share(it) {
    toast('Готовим картинку…');
    const res = await App.renderShare(it, S.deck);
    const label = it === 'deck' ? 'Моя переписка в одной колоде' : it.type === 'moment' ? it.title : it.title + ': ' + it.value;
    const text = label + ' — ' + S.deck.title + ', ' + S.deck.period.text + '. Собрано в «' + CFG.name + '»' + (CFG.shareUrl ? ': ' + CFG.shareUrl : '');
    lastShare = { ...res, text, file: new File([res.blob], 'koloda-' + Date.now() + '.png', { type: 'image/png' }) };
    $('#shareImg').src = res.url;
    $('#shareNative').style.display = navigator.canShare && navigator.canShare({ files: [lastShare.file] }) ? '' : 'none';
    openSheet('#shareSheet');
    $('#toast').classList.remove('on');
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

  /* ---------- загрузка файла ---------- */
  async function handleFiles(files) {
    if (!files || !files.length) return;
    showErr('');
    try {
      const chats = await App.parseFiles(files);
      if (chats.length === 1) { S.chat = chats[0]; setLoaded(); build(); }
      else {
        S.chats = chats.sort((a, b) => b.msgs.length - a.msgs.length);
        $('#chatList').innerHTML = S.chats.slice(0, 60).map((c, i) => `<button data-c="${i}"><span class="ava">${esc(App.initials(c.title))}</span><span>${esc(c.title)}<br><small>${App.num(c.msgs.length)} сообщений · ${c.type === 'group' ? 'группа' : 'диалог'}</small></span></button>`).join('');
        openSheet('#chatSheet');
      }
    } catch (e) { showErr(e.message); }
  }

  /* ---------- привязка событий ---------- */
  function init() {
    document.title = CFG.name + ' — ' + CFG.hook.toLowerCase();
    $$('[data-c=name]').forEach((e) => (e.textContent = CFG.name));
    $('[data-c=lead]').textContent = CFG.lead;
    $('[data-c=privacy]').textContent = CFG.privacy;
    $$('[data-logo]').forEach((e) => (e.innerHTML = App.logo()));
    $$('[data-ic]').forEach((e) => e.insertAdjacentHTML('afterbegin', App.icon(e.dataset.ic)));

    // витрина на главной — три примера карт
    const fake = { items: new Array(16), period: { text: 'за всё время' } };
    $('#fan').innerHTML = [
      { no: 3, rarity: 'rare', icon: 'mic', title: 'Голосовые', value: '214', caption: 'и 31 кружок' },
      { no: 9, rarity: 'common', icon: 'moon', title: 'Тишина', value: '9 дней', caption: 'и «я скучала»' },
      { no: 16, rarity: 'legendary', icon: 'quote', title: 'Слово года', value: 'капибара', caption: '692 раза', big: true },
    ].map((c) => `<div class="fc">${cardHTML(c, fake)}</div>`).join('');

    // скины
    const qs = new URLSearchParams(location.search).get('skin');
    let skin = qs && CFG.skins[qs] ? qs : CFG.skin;
    try { const saved = localStorage.getItem('koloda-skin'); if (!qs && saved && CFG.skins[saved]) skin = saved; } catch (e) {}
    $('#skins').innerHTML = Object.entries(CFG.skins).map(([k, s]) => `<button class="skin" data-skin="${k}" style="background:${s.accent}" aria-label="${esc(s.title)}" title="${esc(s.title)}"></button>`).join('');
    $('#skins').hidden = !CFG.showSkinPicker;
    $('#skins').onclick = (e) => { const b = e.target.closest('.skin'); if (!b) return; applySkin(b.dataset.skin); try { localStorage.setItem('koloda-skin', b.dataset.skin); } catch (x) {} toast('Оформление: ' + CFG.skins[b.dataset.skin].title); };
    applySkin(skin);

    // период
    $('#chips').innerHTML = Object.entries(CFG.periods).map(([k, v]) => `<button class="chip" data-p="${k}" aria-pressed="${k === 'all'}">${v}</button>`).join('');
    $('#chips').onclick = (e) => {
      const b = e.target.closest('.chip'); if (!b) return;
      S.period = { kind: b.dataset.p };
      $$('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
      $('#dates').classList.toggle('on', b.dataset.p === 'custom');
    };

    // файлы
    $('#file').onchange = (e) => { handleFiles(e.target.files); e.target.value = ''; };
    $('#uploadBtn').onclick = () => $('#file').click();
    $('#demoBtn').onclick = () => { S.chat = App.demo.personal(); setLoaded(); build(); };
    $('#demoGroup').onclick = () => { S.chat = App.demo.group(); setLoaded(); build(); };
    $('#buildBtn').onclick = build;
    $('#forget').onclick = () => { S.chat = null; S.deck = null; setLoaded(); };
    $('#howBtn').onclick = () => openSheet('#howSheet');
    $('#chatList').onclick = (e) => { const b = e.target.closest('[data-c]'); if (!b) return; S.chat = S.chats[+b.dataset.c]; S.chats = null; closeSheets(); setLoaded(); build(); };
    const app = $('.app');
    addEventListener('dragover', (e) => { e.preventDefault(); app.classList.add('dragging'); });
    addEventListener('dragleave', (e) => { if (!e.relatedTarget) app.classList.remove('dragging'); });
    addEventListener('drop', (e) => { e.preventDefault(); app.classList.remove('dragging'); if (S.screen === 'start') handleFiles(e.dataTransfer.files); });

    // пачка
    const pk = $('#packEl');
    pk.addEventListener('pointerdown', holdStart);
    pk.addEventListener('pointerup', holdEnd);
    pk.addEventListener('pointercancel', holdEnd);
    pk.addEventListener('contextmenu', (e) => e.preventDefault());
    pk.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); holdStart(); } });
    pk.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') holdEnd(); });
    $('#packBack').onclick = back;

    // раскрытие: тап, свайп, клавиши
    const stage = $('#stage');
    let sx = 0, sy = 0, st = 0;
    stage.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; st = performance.now(); });
    stage.addEventListener('pointermove', (e) => { const t = $('#tilt'); if (t) App.pointerTilt(e, t); });
    stage.addEventListener('pointerleave', App.resetTilt);
    stage.addEventListener('pointerup', (e) => {
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (e.target.closest('button') || e.target.closest('.ph-body') && Math.abs(dy) > 8) return;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return go(S.idx + (dx < 0 ? 1 : -1));
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && performance.now() - st < 400) {
        const r = stage.getBoundingClientRect();
        go(S.idx + (e.clientX - r.left < r.width * 0.28 ? -1 : 1));
      }
      App.resetTilt();
    });
    $('#nextBtn').onclick = () => go(S.idx + 1);
    $('#revShare').onclick = () => share(S.deck.items[S.idx]);
    $('#revBack').onclick = back;
    $('#revSkip').onclick = finale;
    addEventListener('keydown', (e) => {
      if (S.screen === 'reveal') { if (e.key === 'ArrowRight') go(S.idx + 1); if (e.key === 'ArrowLeft') go(S.idx - 1); }
      if (e.key === 'Escape') { if ($('.sheet.on')) closeSheets(); else back(); }
    });

    // финал
    $('#final').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b && b.closest('.grid')) openItem(+b.dataset.i); });
    $('#shareDeck').onclick = () => share('deck');
    $('#replay').onclick = () => { preparePack(); show('pack'); };
    $('#again').onclick = () => { show('start'); };
    $('#finBack').onclick = back;

    // шторки
    $$('.sheet').forEach((s) => s.addEventListener('click', (e) => { if (e.target === s || e.target.closest('[data-close]')) closeSheets(); }));
    $('#shareNative').onclick = shareNative;
    $('#shareSave').onclick = download;
    $('#shareCopy').onclick = copyText;

    // Telegram Mini App
    if (tg) {
      try {
        tg.ready(); tg.expand();
        tg.disableVerticalSwipes && tg.disableVerticalSwipes();
        tg.BackButton.onClick(back);
        document.documentElement.classList.add('tg');
      } catch (e) {}
    }
    show('start');
  }
  App._dbg = { S, go, finale, tear, share };
  init();
})();
