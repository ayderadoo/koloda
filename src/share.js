/* Картинки 1080×1920 для сторис — рисуются на устройстве (Canvas), никуда не отправляются. */
(function () {
  const App = (window.App = window.App || {});
  const W = 1080, H = 1920;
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
  function background(ctx, item, deck) {
    const [tone, deep] = App.palette(item);
    const wash = ctx.createLinearGradient(120, 0, 870, H);
    wash.addColorStop(0, tone); wash.addColorStop(.74, deep); wash.addColorStop(1, App.mix(deep, '#061838', .29));
    ctx.fillStyle = wash; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(530, 620, 20, 530, 620, 760);
    glow.addColorStop(0, '#ffffff66'); glow.addColorStop(1, '#ffffff00');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    for (const [x,y,r] of [[-300,1780,535],[1090,1890,505],[1120,150,335]]) {
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle='#ffffff0d';ctx.fill();
    }
    for (let i=1; i<=55; i++) {
      const x=i*347%1080, y=i*199%1920;
      if (x>110 && x<970 && (y>830 || y<300)) continue;
      ctx.beginPath();ctx.arc(x,y,2+i%5,0,7);ctx.fillStyle='#ffffff70';ctx.fill();
    }
    ctx.fillStyle='#fff';ctx.textAlign='left';ctx.font=`850 52px ${DISP}`;
    ctx.save();ctx.translate(118,187);ctx.rotate(-.2);
    rr(ctx,-33,-30,45,62,10);ctx.fillStyle='#ffffff90';ctx.fill();
    ctx.rotate(.4);rr(ctx,-9,-32,45,62,10);ctx.fillStyle='white';ctx.fill();
    ctx.restore();
    ctx.fillText(window.CONFIG.name,177,205);
    ctx.textAlign='right';ctx.font=`600 37px ${DISP}`;
    ctx.fillText(deck.period.text,990,201,565);
    if(deck.title){
      ctx.textAlign='center';ctx.font=`650 39px ${DISP}`;
      ctx.fillText(wrap(ctx,deck.title,880,1)[0],540,290,880);
    }
  }

  function footer(ctx) {
    ctx.textAlign='center';ctx.fillStyle='#fff';
    ctx.font=`600 39px ${DISP}`;ctx.fillText(App.skinName === 'valentine' ? 'Собери свою колоду в Telegram' : 'Узнай свои итоги в Telegram',540,1552);
    const tag=window.CONFIG.shareUrl;
    ctx.font=`800 56px ${DISP}`;
    const width=ctx.measureText(tag).width+184, left=(W-width)/2;
    rr(ctx,left,1594,width,126,63);ctx.fillStyle='#fff';ctx.fill();
    ctx.fillStyle='#118bd4';ctx.beginPath();ctx.arc(left+71,1657,39,0,Math.PI*2);ctx.fill();
    ctx.save();ctx.translate(left+71,1657);ctx.fillStyle='white';
    ctx.fill(new Path2D('M-25 0 L23 -19 Q27 -20 26 -14 L19 22 Q18 26 14 23 L-5 10 Q-8 8 -4 4 L13 -10 L-11 6 Q-14 7 -17 6 L-25 3 Q-29 2 -25 0Z'));ctx.restore();
    ctx.textAlign='left';ctx.fillStyle='#095689';ctx.fillText(tag,left+126,1676);
  }

  async function scene(id) {
    const image = new Image();
    image.src = App.stickerSrc(id);
    try { await image.decode(); return image; } catch { return null; }
  }

  function drawCard(ctx, it, deck, art) {
    const rows=(it.bars || it.rows || []).slice(0,4);
    const value=String(it.value);
    let fs=it.emoji?185:it.small?74:156;
    const font=()=>{ctx.font=`900 ${fs}px ${DISP}`};
    font();
    while(fs>64 && ctx.measureText(value).width>912){fs-=4;font()}
    const lines=wrap(ctx,value,912,2);
    ctx.font=`700 55px ${BODY}`;
    const titles=wrap(ctx,it.title,910,2);
    ctx.font=`550 45px ${BODY}`;
    const caption=it.id==='total' && rows.length ? [] : wrap(ctx,it.caption,886,3);
    const textHeight=titles.length*66+lines.length*fs*1.12+caption.length*55+rows.length*69+58;
    const top=deck.title?315:251;
    const size=Math.max(230,Math.min(588,1440-top-textHeight));
    const y0=top+Math.max(0,(1440-top-size-textHeight)/2);
    if (art) ctx.drawImage(art,(W-size)/2,y0,size,size);
    ctx.textAlign='center';ctx.fillStyle='white';
    let y=y0+size+69;
    ctx.font=`700 55px ${BODY}`;
    for(const title of titles){ctx.fillText(title,540,y,910);y+=66}
    y-=48; font();
    for(const line of lines){y+=fs*1.12;ctx.fillText(line,540,y,914)}
    y+=20;
    ctx.font=`550 45px ${BODY}`;
    for(const line of caption){y+=55;ctx.fillText(line,540,y,886)}
    if(rows.length)y+=38;
    for(const row of rows){
      const [label,val]=it.bars?[row.label,row.val]:row;
      ctx.font=`650 39px ${BODY}`;ctx.textAlign='left';ctx.fillStyle='white';
      y+=69;
      ctx.fillText(wrap(ctx,label,it.bars?250:460,1)[0],103,y);
      ctx.textAlign='right';ctx.fillText(String(val),977,y,it.bars?286:392);
      if(it.bars){
        rr(ctx,378,y-25,292,21,11);ctx.fillStyle='#ffffff44';ctx.fill();
        if(row.pct>0){rr(ctx,378,y-25,Math.max(6,row.pct*2.92),21,10);ctx.fillStyle='white';ctx.fill()}
      }
    }
  }

  function drawMoment(ctx,it,deck,art) {
    const group=deck.type==='group'||!deck.me;
    const top=deck.title?352:295;
    if(art)ctx.drawImage(art,74,top,175,175);
    ctx.fillStyle='white';ctx.textAlign='left';ctx.font=`850 61px ${DISP}`;
    let y=top+57;
    for(const line of wrap(ctx,it.title,725,2)){ctx.fillText(line,272,y,725);y+=70}
    ctx.font=`550 36px ${BODY}`;
    for(const line of wrap(ctx,it.caption,715,2)){ctx.fillText(line,272,y-13,715);y+=46}
    const py=Math.max(y,top+201)+16, endY=1440;
    const bubbles=it.lines.map(m=>{
      ctx.font=`600 39px ${BODY}`;
      const lines=wrap(ctx,m.kind==='text'?m.text:App.mediaLabel(m),663,m.hl?6:2);
      const name=group&&!m.own?m.from:'';
      const width=Math.max(265,...lines.map(l=>ctx.measureText(l).width+73),name?390:0);
      return {m,lines,name,width,height:lines.length*49+76+(name?43:0)};
    });
    let start=bubbles.findIndex(b=>b.m.hl),end=start;
    let room=endY-py-bubbles[start].height;
    const focus=start;
    while(true){
      const before=start>0 && room>=bubbles[start-1].height+20;
      const after=end<bubbles.length-1 && room>=bubbles[end+1].height+20;
      if(!before&&!after)break;
      if(before&&(!after||focus-start<end-focus))room-=bubbles[--start].height+20;
      else room-=bubbles[++end].height+20;
    }
    y=py+room/2;
    for(const {m,lines,name,width,height} of bubbles.slice(start,end+1)){
      const x=m.own?991-width:89;
      ctx.fillStyle=m.own?'#d8ffd8':'#fff';rr(ctx,x,y,width,height,41);ctx.fill();
      if(m.hl){ctx.lineWidth=6;ctx.strokeStyle='#10375e';ctx.stroke()}
      let ty=y+20;
      if(name){ctx.fillStyle='#0669b1';ctx.font=`700 32px ${BODY}`;ctx.fillText(wrap(ctx,name,width-67,1)[0],x+33,ty+32);ty+=43}
      ctx.font=`600 39px ${BODY}`;ctx.fillStyle='#0b2b47';
      for(const line of lines){ty+=49;ctx.fillText(line,x+33,ty-5,width-66)}
      ctx.font=`550 26px ${BODY}`;ctx.textAlign='right';ctx.fillStyle='#537386';
      ctx.fillText(App.hm(m.t)+(m.own?'  ✓✓':''),x+width-30,y+height-19);
      ctx.textAlign='left';y+=height+20;
    }
  }

  App.renderShare = async function (it, deck) {
    const item = it === 'deck' ? deck.items.find(c => c.id === 'summary') : it;
    const art = await scene(item.id);
    if (document.fonts) await document.fonts.ready;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    background(ctx, item, deck);
    if (item.type === 'moment') drawMoment(ctx, item, deck, art);
    else drawCard(ctx, item, deck, art);
    footer(ctx);
    const blob = await new Promise(resolve => cv.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Не удалось создать изображение');
    return { blob, url: URL.createObjectURL(blob) };
  };
})();
