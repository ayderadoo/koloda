/* Картинки 1080×1920 для сторис — рисуются на устройстве (Canvas), никуда не отправляются. */
(function () {
  const App = (window.App = window.App || {});
  const W = 1080, H = 1920;
  const RC = () => Object.fromEntries(Object.entries(window.CONFIG.rarities).map(([key, r]) => [key, r.color]));
  const DISP = 'Onest, system-ui, sans-serif', BODY = DISP;

  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function wrap(ctx, text, maxW, maxLines) {
    const words = String(text).slice(0, 1024).split(/\s+/);
    const lines = []; let line = '';
    for (let w of words) {
      while (ctx.measureText(w).width > maxW) { // очень длинное слово
        let k = 1;
        while (k < w.length && ctx.measureText(w.slice(0, k + 1)).width <= maxW) k++;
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
    if (sk.winter) {
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = '#ffffff99';
        ctx.font = (18 + i % 4 * 8) + 'px ' + BODY;
        ctx.fillText('✦', (i * 1789) % W, (i * 443) % H);
      }
    }
  }
  function header(ctx, deck) {
    ctx.textAlign = 'center'; ctx.fillStyle = '#f6f2ea';
    ctx.font = `700 52px ${DISP}`; ctx.fillText(window.CONFIG.name, W / 2, 170);
    ctx.font = `600 34px ${BODY}`; ctx.fillStyle = 'rgba(246,242,234,.62)';
    ctx.fillText(wrap(ctx, (deck.title ? deck.title + ' · ' : '') + deck.period.text, 900, 1)[0], W / 2, 225);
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

  async function scene(id) {
    // В file:// браузер может запретить экспорт canvas после отрисовки файла.
    if (location.protocol === 'file:') return null;
    const image = new Image();
    image.src = App.art(id);
    try { await image.decode(); return image; } catch { return null; }
  }

  function drawCard(ctx, it, deck, art) {
    const col = RC()[it.rarity];
    ctx.save();
    ctx.translate(150, 300);
    ctx.shadowColor = col + '66';
    ctx.shadowBlur = 70;
    rr(ctx, 0, 0, 780, 1092, 52);
    ctx.fillStyle = '#131129';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.clip();

    const rows = (it.bars || it.rows || []).slice(0, 4);
    const area = rows.length * 52 || (it.hours ? 100 : it.foot ? 78 : 0);
    const value = String(it.value);
    let fs = it.emoji ? 136 : it.small ? 50 : 108;
    const font = () => { ctx.font = `800 ${fs}px ${DISP}`; };
    font();
    while (fs > 50 && ctx.measureText(value).width > 672) { fs -= 4; font(); }
    const lines = wrap(ctx, value, 672, 2);
    ctx.font = `500 35px ${BODY}`;
    const caption = wrap(ctx, it.caption, 672, 3);
    ctx.font = `600 36px ${BODY}`;
    const titles = wrap(ctx, it.title, 658, 2);
    let y = Math.min(646, 945 - area - lines.length * fs * 1.09 - caption.length * 45 - (titles.length - 1) * 43);
    if (art) {
      ctx.imageSmoothingEnabled = false;
      const height = y + 40;
      const crop = height * art.width / 780;
      ctx.drawImage(art, 0, Math.max(0, 64 - crop * .52), art.width, crop, 0, 0, 780, height);
      const tint = ctx.createLinearGradient(0, 0, 0, height);
      tint.addColorStop(0, '#14112caa'); tint.addColorStop(.35, '#13112900');
      tint.addColorStop(.58, '#13112900'); tint.addColorStop(1, '#131129');
      ctx.fillStyle = tint; ctx.fillRect(0, 0, 780, height);
    } else {
      icon(ctx, it.icon, 300, (y - 180) / 2, 180, col);
    }
    ctx.lineWidth = 10; ctx.strokeStyle = col; rr(ctx, 3, 3, 774, 1086, 50); ctx.stroke();
    ctx.globalAlpha = .6; ctx.lineWidth = 2; rr(ctx, 16, 16, 748, 1060, 39); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.font = `700 30px ${BODY}`; ctx.textAlign = 'left';
    const label = window.CONFIG.rarities[it.rarity].label;
    rr(ctx, 46, 46, ctx.measureText(label).width + 86, 58, 29);
    ctx.fillStyle = '#131129dd'; ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = col; ctx.fillText('★  ' + label, 66, 86);
    ctx.textAlign = 'right'; ctx.fillStyle = '#fff';
    ctx.fillText('№' + it.no + ' из ' + deck.items.length, 724, 86);
    ctx.textAlign = 'center';
    ctx.font = `600 36px ${BODY}`;
    for (const title of titles) { ctx.fillText(title, 390, y); y += 43; }
    y -= 35;
    font();
    for (const line of lines) { y += fs * 1.09; ctx.fillText(line, 390, y, 680); }
    ctx.font = `500 35px ${BODY}`; ctx.fillStyle = '#e1dff6';
    y += 10;
    for (const line of caption) { y += 45; ctx.fillText(line, 390, y, 680); }

    y = 994 - area;
    for (const row of rows) {
      const [a, b] = it.bars ? [row.label, row.val] : row;
      ctx.font = `600 30px ${BODY}`;
      ctx.textAlign = 'left'; ctx.fillStyle = '#c2bfd8';
      ctx.fillText(wrap(ctx, a, it.bars ? 182 : 298, 1)[0], 56, y, 300);
      ctx.textAlign = 'right'; ctx.fillStyle = '#fff';
      ctx.fillText(wrap(ctx, b, it.bars ? 236 : 314, 1)[0], 724, y);
      if (it.bars) {
        rr(ctx, 254, y - 20, 202, 16, 8); ctx.fillStyle = '#ffffff22'; ctx.fill();
        rr(ctx, 254, y - 20, Math.max(16, 2.02 * row.pct), 16, 8); ctx.fillStyle = col; ctx.fill();
      }
      y += 52;
    }
    if (it.hours) it.hours.forEach((v, i) => {
      ctx.fillStyle = v === 1 ? col : col + '66';
      ctx.fillRect(56 + i * 28, 962, 21, -Math.max(4, 82 * v));
    });
    if (it.foot) {
      ctx.font = `500 30px ${BODY}`; ctx.fillStyle = '#c2bfd8';
      for (const line of wrap(ctx, it.foot, 660, 2)) { ctx.fillText(line, 390, y); y += 36; }
    }
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = `800 32px ${DISP}`;
    ctx.fillText(window.CONFIG.name, 56, 1032, 242);
    ctx.textAlign = 'right'; ctx.font = `500 27px ${BODY}`; ctx.fillStyle = '#c2bfd8';
    ctx.fillText(deck.period.text, 724, 1032, 415);
    ctx.restore();
  }

  function drawMoment(ctx, it, deck, art) {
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
    if (art) {
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = .26;
      ctx.drawImage(art, x, py + ph - w * 1.4, w, w * 1.4);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#17212b'; ctx.fillRect(x, py, w, 120);
    const group = deck.type === 'group' || !deck.me;
    const peer = deck.title || (group ? 'Переписка' : 'Диалог');
    ctx.beginPath(); ctx.arc(x + 80, py + 60, 36, 0, 7); ctx.fillStyle = App.skin.accent; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = `800 30px ${BODY}`; ctx.textAlign = 'center'; ctx.fillText(App.initials(peer), x + 80, py + 71);
    ctx.textAlign = 'left'; ctx.font = `800 34px ${BODY}`; ctx.fillText(wrap(ctx, peer, 560, 1)[0], x + 136, py + 56);
    ctx.font = `600 26px ${BODY}`; ctx.fillStyle = '#7f91a4'; ctx.fillText(deck.type === 'group' ? deck.people.length + ' ' + App.plural(deck.people.length, 'участник', 'участника', 'участников') : it.date, x + 136, py + 92);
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
    // Наращиваем окно вокруг ключевой реплики — она не должна исчезать
    // при длинных ответах после неё.
    const size = i => bubs[i].hh + 18 + (bubs[i].m.hl ? 50 : 0);
    let start = hlI, end = hlI, room = ph - 170 - size(hlI);
    while (true) {
      const before = start > 0 && room >= size(start - 1);
      const after = end + 1 < bubs.length && room >= size(end + 1);
      if (!before && !after) break;
      if (before && (!after || hlI - start <= end - hlI)) room -= size(--start);
      else room -= size(++end);
    }
    by -= Math.max(0, room / 2);
    for (let i = end; i >= start; i--) {
      const b = bubs[i]; by -= b.hh;
      const bx = b.m.own ? x + w - 30 - b.width : x + 30;
      if (by < py + 130) break;
      if (b.m.hl) { ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 50; rr(ctx, bx, by, b.width, b.hh, 30); ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); }
      rr(ctx, bx, by, b.width, b.hh, 30); ctx.fillStyle = b.m.own ? App.mix(App.skin.accent, '#2b5278', 0.3) : '#182533'; ctx.fill();
      let ty = by + 20;
      if (b.nameH) { ctx.font = `800 28px ${BODY}`; ctx.fillStyle = App.nameColor(b.m.from); ctx.fillText(wrap(ctx, b.m.from, b.width - 56, 1)[0], bx + 28, ty + 28, b.width - 56); ty += b.nameH; }
      ctx.font = `600 34px ${BODY}`; ctx.fillStyle = b.m.kind === 'text' ? '#f6f2ea' : '#9fb0c0';
      for (const l of b.lines) { ty += 44; ctx.fillText(l, bx + 28, ty - 6); }
      ctx.font = `600 24px ${BODY}`; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.textAlign = 'right';
      ctx.fillText(App.hm(b.m.t) + (b.m.own ? '  ✓✓' : ''), bx + b.width - 24, by + b.hh - 16); ctx.textAlign = 'left';
      if (b.m.hl) { ctx.font = `800 26px ${BODY}`; ctx.fillStyle = col; ctx.textAlign = b.m.own ? 'right' : 'left'; ctx.fillText('вот оно', b.m.own ? bx + b.width : bx + 6, by - 16); ctx.textAlign = 'left'; by -= 40; }
      by -= 18;
    }
    ctx.restore();
  }

  App.renderShare = async function (it, deck) {
    const item = it === 'deck' ? deck.items.find(c => c.id === 'summary') : it;
    const art = item.type === 'card' ? await scene(item.id) : App.skin.winter ? await scene('night') : null;
    if (document.fonts) await document.fonts.ready;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    const col = it === 'deck' ? App.skin.accent : RC()[it.rarity];
    bg(ctx, col); header(ctx, deck);
    if (item.type === 'moment') drawMoment(ctx, item, deck, art);
    else drawCard(ctx, item, deck, art);
    footer(ctx, it === 'deck' ? 'Вот как мы общались' : '');
    const blob = await new Promise(resolve => cv.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Не удалось создать изображение');
    return { blob, url: URL.createObjectURL(blob) };
  };
})();
