/* Картинки 1080×1920 для сторис — рисуются на устройстве (Canvas), никуда не отправляются. */
(function () {
  const App = (window.App = window.App || {});
  const W = 1080, H = 1920;
  const RC = () => ({ common: '#c9ccd6', rare: '#5cc8ff', legendary: '#ffc94a' });
  const DISP = "'Unbounded', 'Arial Black', sans-serif", BODY = "'Manrope', system-ui, sans-serif";

  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function wrap(ctx, text, maxW, maxLines) {
    const words = String(text).split(/\s+/);
    const lines = []; let line = '';
    for (let w of words) {
      while (ctx.measureText(w).width > maxW) { // очень длинное слово
        let k = w.length; while (k > 1 && ctx.measureText(w.slice(0, k)).width > maxW) k--;
        if (line) { lines.push(line); line = ''; }
        lines.push(w.slice(0, k)); w = w.slice(k);
      }
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    if (maxLines && lines.length > maxLines) { const cut = lines.slice(0, maxLines); cut[maxLines - 1] = cut[maxLines - 1].replace(/\s*\S*$/, '') + '…'; return cut; }
    return lines;
  }
  function bg(ctx, color) {
    const sk = App.skin;
    ctx.fillStyle = sk.bg; ctx.fillRect(0, 0, W, H);
    let g = ctx.createRadialGradient(W / 2, 820, 50, W / 2, 820, 1000);
    g.addColorStop(0, color + '66'); g.addColorStop(1, color + '00');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    g = ctx.createRadialGradient(W * 0.1, H, 0, W * 0.1, H, 900);
    g.addColorStop(0, sk.accent + '55'); g.addColorStop(1, sk.accent + '00');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 90; i++) { ctx.fillStyle = i % 2 ? sk.accent2 : '#fff'; ctx.beginPath(); ctx.arc((i * 397) % W, (i * 811) % H, 1 + (i % 3), 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  function header(ctx, deck) {
    ctx.textAlign = 'center'; ctx.fillStyle = '#f6f2ea';
    ctx.font = `700 52px ${DISP}`; ctx.fillText(window.CONFIG.name, W / 2, 170);
    ctx.font = `600 34px ${BODY}`; ctx.fillStyle = 'rgba(246,242,234,.62)';
    ctx.fillText(wrap(ctx, deck.title + ' · ' + deck.period.text, 900, 1)[0], W / 2, 225);
  }
  function footer(ctx, line) {
    ctx.textAlign = 'center'; ctx.fillStyle = '#f6f2ea';
    ctx.font = `800 46px ${DISP}`; ctx.fillText(line || 'А что в твоей переписке?', W / 2, 1560);
    ctx.font = `600 32px ${BODY}`; ctx.fillStyle = 'rgba(246,242,234,.62)';
    const u = window.CONFIG.shareUrl;
    ctx.fillText('Собери свою колоду' + (u ? ' · ' + u : ''), W / 2, 1620);
  }
  function icon(ctx, name, x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24);
    ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(App.ICONS[name] || App.ICONS.star)); ctx.restore();
  }

  function drawCard(ctx, it, deck, x, y, w) {
    const h = w * 1.4, s = w / 780, col = RC()[it.rarity];
    ctx.save();
    ctx.shadowColor = col + '88'; ctx.shadowBlur = 90 * s;
    const g = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
    const stops = { common: ['#2a2a33', '#15151b'], rare: ['#163654', '#0a121e'], legendary: ['#4a3410', '#120c04'] }[it.rarity];
    g.addColorStop(0, stops[0]); g.addColorStop(0.65, stops[1]);
    rr(ctx, x, y, w, h, 48 * s); ctx.fillStyle = g; ctx.fill();
    ctx.shadowBlur = 0;
    if (it.rarity !== 'common') {
      const hg = ctx.createLinearGradient(x, y, x + w, y + h);
      const cs = it.rarity === 'legendary' ? ['#fff3c4', '#ffb800', '#ffffff', '#ff8a00'] : ['#ff0080', '#ffcc00', '#33ff99', '#00ccff', '#9966ff'];
      cs.forEach((c, i) => hg.addColorStop(i / (cs.length - 1), c));
      ctx.globalAlpha = 0.13; ctx.fillStyle = hg; rr(ctx, x, y, w, h, 48 * s); ctx.fill(); ctx.globalAlpha = 1;
    }
    ctx.lineWidth = 4 * s; ctx.strokeStyle = col; rr(ctx, x + 2 * s, y + 2 * s, w - 4 * s, h - 4 * s, 46 * s); ctx.stroke();
    ctx.globalAlpha = 0.3; rr(ctx, x + 18 * s, y + 18 * s, w - 36 * s, h - 36 * s, 34 * s); ctx.lineWidth = 2 * s; ctx.stroke(); ctx.globalAlpha = 1;
    const p = 64 * s, iw = w - p * 2;
    // pill
    ctx.font = `700 ${30 * s}px ${BODY}`; ctx.textAlign = 'left';
    const label = window.CONFIG.rarities[it.rarity].label;
    const pw = ctx.measureText(label).width + 90 * s;
    rr(ctx, x + p, y + p, pw, 56 * s, 28 * s); ctx.fillStyle = col + '2e'; ctx.fill();
    ctx.fillStyle = col; ctx.save(); ctx.translate(x + p + 18 * s, y + p + 12 * s); ctx.scale(1.35 * s, 1.35 * s); ctx.fill(new Path2D(App.ICONS.star)); ctx.restore();
    ctx.fillText(label, x + p + 62 * s, y + p + 39 * s);
    ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(246,242,234,.6)';
    ctx.fillText('№' + it.no + ' из ' + deck.items.length, x + w - p, y + p + 39 * s);
    // icon
    rr(ctx, x + p, y + 170 * s, 120 * s, 120 * s, 34 * s); ctx.fillStyle = col + '22'; ctx.fill();
    icon(ctx, it.icon, x + p + 28 * s, y + 198 * s, 64 * s, col);
    // title
    ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(246,242,234,.65)'; ctx.font = `700 ${36 * s}px ${BODY}`;
    let yy = y + 370 * s;
    ctx.fillText(wrap(ctx, it.title, iw, 1)[0], x + p, yy);
    // value
    ctx.fillStyle = '#f6f2ea';
    let fs = it.emoji ? 190 : it.small ? 54 : 128;
    const face = it.emoji ? BODY : DISP;
    let lines;
    for (;;) { ctx.font = `800 ${fs * s}px ${face}`; lines = wrap(ctx, it.value, iw); if ((lines.length <= (it.small ? 4 : 2) && lines.every((l) => ctx.measureText(l).width <= iw)) || fs < 40) break; fs -= 6; }
    yy += 30 * s;
    for (const l of lines) { yy += fs * 1.05 * s; ctx.fillText(l, x + p, yy); }
    // caption
    ctx.font = `600 ${36 * s}px ${BODY}`; ctx.fillStyle = 'rgba(246,242,234,.85)';
    yy += 30 * s;
    for (const l of wrap(ctx, it.caption, iw, 3)) { yy += 48 * s; ctx.fillText(l, x + p, yy); }
    // extras at bottom
    let by = y + h - p - 70 * s;
    if (it.bars) {
      const rows = it.bars.slice(0, 4);
      by -= rows.length * 56 * s;
      for (const b of rows) {
        ctx.font = `700 ${30 * s}px ${BODY}`; ctx.fillStyle = '#f6f2ea'; ctx.textAlign = 'left';
        ctx.fillText(wrap(ctx, b.label, 170 * s, 1)[0], x + p, by + 32 * s);
        ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(246,242,234,.6)'; ctx.font = `600 ${26 * s}px ${BODY}`;
        ctx.fillText(b.val, x + w - p, by + 32 * s);
        const bx = x + p + 190 * s, bw = iw - 190 * s - 200 * s;
        rr(ctx, bx, by + 14 * s, bw, 18 * s, 9 * s); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill();
        rr(ctx, bx, by + 14 * s, Math.max(18 * s, (bw * b.pct) / 100), 18 * s, 9 * s); ctx.fillStyle = col; ctx.fill();
        by += 56 * s;
      }
    } else if (it.rows) {
      const rows = it.rows.slice(-4);
      by -= rows.length * 50 * s;
      ctx.textAlign = 'left';
      for (const [a, b] of rows) { ctx.font = `600 ${30 * s}px ${BODY}`; ctx.fillStyle = 'rgba(246,242,234,.6)'; ctx.fillText(a, x + p, by + 32 * s); ctx.font = `800 ${32 * s}px ${BODY}`; ctx.fillStyle = '#f6f2ea'; ctx.fillText(b, x + p + 110 * s, by + 32 * s); by += 50 * s; }
    }
    ctx.textAlign = 'left'; ctx.font = `700 ${28 * s}px ${DISP}`; ctx.fillStyle = '#f6f2ea';
    ctx.fillText(window.CONFIG.name, x + p, y + h - p);
    ctx.textAlign = 'right'; ctx.font = `600 ${26 * s}px ${BODY}`; ctx.fillStyle = 'rgba(246,242,234,.6)';
    ctx.fillText(deck.period.text, x + w - p, y + h - p);
    ctx.restore();
  }

  function drawMoment(ctx, it, deck) {
    const col = RC()[it.rarity];
    ctx.textAlign = 'left';
    const x = 110, w = 860;
    ctx.font = `700 30px ${BODY}`; ctx.fillStyle = col;
    ctx.fillText('Момент · ' + window.CONFIG.rarities[it.rarity].label, x, 330);
    ctx.font = `800 64px ${DISP}`; ctx.fillStyle = '#f6f2ea';
    let y = 330;
    for (const l of wrap(ctx, it.title, w, 2)) { y += 76; ctx.fillText(l, x, y); }
    ctx.font = `600 32px ${BODY}`; ctx.fillStyle = 'rgba(246,242,234,.62)';
    y += 54; ctx.fillText(wrap(ctx, it.caption, w, 1)[0], x, y);
    // телефон
    const py = y + 40, ph = 1430 - py;
    ctx.save(); ctx.shadowColor = '#000a'; ctx.shadowBlur = 60;
    rr(ctx, x, py, w, ph, 48); ctx.fillStyle = '#0e1621'; ctx.fill(); ctx.restore();
    ctx.save(); rr(ctx, x, py, w, ph, 48); ctx.clip();
    ctx.fillStyle = '#17212b'; ctx.fillRect(x, py, w, 120);
    const group = deck.type === 'group';
    const peer = group ? deck.title : deck.other || deck.title;
    ctx.beginPath(); ctx.arc(x + 80, py + 60, 36, 0, 7); ctx.fillStyle = App.skin.accent; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `800 30px ${BODY}`; ctx.textAlign = 'center'; ctx.fillText(App.initials(peer), x + 80, py + 71);
    ctx.textAlign = 'left'; ctx.font = `800 34px ${BODY}`; ctx.fillText(wrap(ctx, peer, 560, 1)[0], x + 136, py + 56);
    ctx.font = `600 26px ${BODY}`; ctx.fillStyle = '#7f91a4'; ctx.fillText(group ? deck.people.length + ' участников' : it.date, x + 136, py + 92);
    // пузыри — снизу вверх, чтобы выделенный точно влез
    const bw = w * 0.74; const bubs = [];
    for (const m of it.lines) {
      ctx.font = `600 34px ${BODY}`;
      const text = m.kind === 'text' ? m.text : App.mediaLabel(m);
      const lines = wrap(ctx, text, bw - 60, m.hl ? 7 : 3);
      const nameH = group && !m.own ? 40 : 0;
      const hh = nameH + lines.length * 44 + 58;
      const width = Math.min(bw, Math.max(220, ...lines.map((l) => ctx.measureText(l).width)) + 60 + (m.own ? 20 : 0));
      bubs.push({ m, lines, hh, width, nameH });
    }
    let by = py + ph - 40;
    const hlI = bubs.findIndex((b) => b.m.hl);
    let start = 0, total = 0;
    for (let i = bubs.length - 1; i >= 0; i--) { total += bubs[i].hh + 18 + (bubs[i].m.hl ? 50 : 0); if (total > ph - 170) { start = i + 1; break; } }
    if (start > hlI) start = hlI;
    for (let i = bubs.length - 1; i >= start; i--) {
      const b = bubs[i]; by -= b.hh;
      const bx = b.m.own ? x + w - 30 - b.width : x + 30;
      if (by < py + 130) break;
      if (b.m.hl) { ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 50; rr(ctx, bx, by, b.width, b.hh, 30); ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); }
      rr(ctx, bx, by, b.width, b.hh, 30); ctx.fillStyle = b.m.own ? App.mix(App.skin.accent, '#2b5278', 0.3) : '#182533'; ctx.fill();
      let ty = by + 20;
      if (b.nameH) { ctx.font = `800 28px ${BODY}`; ctx.fillStyle = App.nameColor(b.m.from); ctx.fillText(b.m.from, bx + 28, ty + 28); ty += b.nameH; }
      ctx.font = `600 34px ${BODY}`; ctx.fillStyle = b.m.kind === 'text' ? '#f6f2ea' : '#9fb0c0';
      for (const l of b.lines) { ty += 44; ctx.fillText(l, bx + 28, ty - 6); }
      ctx.font = `600 24px ${BODY}`; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.textAlign = 'right';
      ctx.fillText(App.hm(b.m.t) + (b.m.own ? '  ✓✓' : ''), bx + b.width - 24, by + b.hh - 16); ctx.textAlign = 'left';
      if (b.m.hl) { ctx.font = `800 26px ${BODY}`; ctx.fillStyle = col; ctx.textAlign = b.m.own ? 'right' : 'left'; ctx.fillText('вот оно', b.m.own ? bx + b.width : bx + 6, by - 16); ctx.textAlign = 'left'; by -= 40; }
      by -= 18;
    }
    ctx.restore();
  }

  function drawDeck(ctx, deck) {
    const cards = deck.items.filter((i) => i.type === 'card');
    const pick = cards.slice().sort((a, b) => ({ legendary: 2, rare: 1, common: 0 }[b.rarity] - { legendary: 2, rare: 1, common: 0 }[a.rarity])).slice(0, 3);
    const pos = [[-1, -12], [1, 12], [0, 0]];
    [pick[1], pick[2], pick[0]].forEach((c, i) => {
      if (!c) return;
      ctx.save(); ctx.translate(W / 2 + pos[i][0] * 230, 820 + Math.abs(pos[i][0]) * 60); ctx.rotate((pos[i][1] * Math.PI) / 180);
      drawCard(ctx, c, deck, -270, -378, 540); ctx.restore();
    });
    ctx.textAlign = 'center'; ctx.fillStyle = '#f6f2ea'; ctx.font = `800 40px ${DISP}`;
    const leg = cards.filter((c) => c.rarity === 'legendary').length;
    ctx.fillText(cards.length + ' карт · ' + leg + ' ' + App.plural(leg, 'легендарная', 'легендарные', 'легендарных'), W / 2, 1360);
  }

  App.renderShare = async function (it, deck) {
    try { await Promise.all([document.fonts.load(`800 40px Unbounded`), document.fonts.load(`700 40px Manrope`), document.fonts.load(`600 40px Manrope`)]); } catch (e) {}
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const col = it === 'deck' ? App.skin.accent : RC()[it.rarity];
    bg(ctx, col); header(ctx, deck);
    if (it === 'deck') { drawDeck(ctx, deck); footer(ctx, 'Моя переписка — в одной колоде'); }
    else if (it.type === 'moment') { drawMoment(ctx, it, deck); footer(ctx); }
    else { drawCard(ctx, it, deck, 150, 300, 780); footer(ctx); }
    return new Promise((res) => cv.toBlob((b) => res({ blob: b, url: cv.toDataURL('image/png') }), 'image/png'));
  };
})();
