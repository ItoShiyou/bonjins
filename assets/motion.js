(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  /* ヘッダー：スクロールしたら紙の色を敷く */
  const head = $('.site-head');
  if (head) {
    const onScroll = () => head.classList.toggle('scrolled', scrollY > 40);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* 開催までのカウントダウン */
  const eventStart = new Date('2026-12-20T13:00:00+09:00');
  const eventEnd = new Date('2026-12-20T17:00:00+09:00');
  $$('[data-countdown]').forEach(el => {
    const now = new Date();
    const days = Math.ceil((eventStart - now) / 86400000);
    const days$ = $('.cc-days', el);
    const text$ = $('.cc-text', el);
    if (now > eventEnd) {
      days$.textContent = '済';
      text$.innerHTML = '<b>宮崎AIアイデアソン</b>12月20日に開催しました';
    } else if (days <= 0) {
      days$.textContent = '今日';
      text$.innerHTML = '<b>宮崎AIアイデアソン</b>13:00から開催';
    } else {
      days$.textContent = days;
      text$.innerHTML = '<b>日後、アイデアソン</b>12月20日（日）13:00 スタート<span class="cc-clock"></span>';
    }
  });

  /* 墨の「凡人ズ」：触ると散って、戻る */
  const canvas = $('.ink-canvas');
  const fallback = $('.ink-fallback');
  if (canvas && !reduce.matches) startInk();

  async function startInk() {
    const W = 840, H = 440;
    const inks = ['#3a2e24', '#54453a', '#8c5e3c', '#b8441a', '#d9531e', '#ea8a5c'];
    try {
      await Promise.race([
        document.fonts.load('800 240px "Shippori Mincho"', '凡人ズ'),
        new Promise(r => setTimeout(r, 1800))
      ]);
    } catch (e) { /* 書体が読めなくても続ける */ }

    const mask = document.createElement('canvas');
    mask.width = W; mask.height = H;
    const m = mask.getContext('2d', { willReadFrequently: true });
    const ctx = canvas.getContext('2d');
    if (!m || !ctx) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * ratio; canvas.height = H * ratio;
    ctx.scale(ratio, ratio);

    m.font = '800 250px "Shippori Mincho", "Hiragino Mincho ProN", "Yu Mincho", serif';
    m.textAlign = 'center'; m.textBaseline = 'middle';
    ['凡', '人', 'ズ'].forEach((c, i) => m.fillText(c, 160 + i * 260, 222 + i * 8));
    const px = m.getImageData(0, 0, W, H).data;

    const pts = [];
    for (let y = 20; y < H - 10; y += 3) {
      for (let x = 10; x < W - 10; x += 3) {
        if (px[(y * W + x) * 4 + 3] < 60) continue;
        const middle = x > 290 && x < 550;
        const shade = Math.min(2, Math.floor(Math.random() ** 2 * 3));
        const a = Math.random() * Math.PI * 2;
        const reach = 20 + Math.random() ** 2 * 120;
        pts.push({
          x: x + (Math.random() - .5) * 4, y: y + (Math.random() - .5) * 4,
          ox: 0, oy: 0, vx: 0, vy: 0,
          dx: (x - W / 2) * .2 + Math.cos(a) * reach,
          dy: (y - H / 2) * .3 + Math.sin(a) * reach,
          r: .6 + Math.random() * 1.9,
          g: shade + (middle ? 3 : 0)
        });
      }
    }
    if (!pts.length) return;
    canvas.hidden = false;
    if (fallback) fallback.hidden = true;

    const groups = inks.map((_, i) => pts.filter(p => p.g === i));
    let pointer = null, burst = 0, burstT = null, frame = 0, active = true;
    let intro = 0; // 最初に墨が集まってくる

    const toLocal = e => {
      const b = canvas.getBoundingClientRect();
      return { x: (e.clientX - b.left) / b.width * W, y: (e.clientY - b.top) / b.height * H };
    };
    canvas.addEventListener('pointermove', e => { pointer = toLocal(e); kick(); });
    canvas.addEventListener('pointerleave', () => { pointer = null; });
    canvas.addEventListener('pointerdown', e => {
      const p = toLocal(e);
      pts.forEach(q => {
        const dx = q.x + q.ox - p.x, dy = q.y + q.oy - p.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 170) { const f = (170 - d) / 170 * 26; q.vx += dx / d * f; q.vy += dy / d * f; }
      });
      kick();
    });
    const burstBtn = $('[data-ink-burst]');
    if (burstBtn) burstBtn.addEventListener('click', () => { burstT = performance.now(); kick(); });

    new IntersectionObserver(([e]) => { active = e.isIntersecting; if (active) kick(); }).observe(canvas);

    function kick() { if (!frame && active) frame = requestAnimationFrame(draw); }

    function draw(t) {
      frame = 0;
      intro = Math.min(1, intro + .018);
      const ease = 1 - (1 - intro) ** 3;
      if (burstT !== null) {
        const k = Math.min(1, (t - burstT) / 1400);
        burst = Math.sin(k * Math.PI) ** 2;
        if (k === 1) { burstT = null; burst = 0; }
      }
      const spread = (1 - ease) * 1.6 + burst * 1.2;
      let moving = intro < 1 || burstT !== null;

      ctx.clearRect(0, 0, W, H);
      groups.forEach((list, i) => {
        ctx.fillStyle = inks[i];
        ctx.globalAlpha = .55 + ease * .45 - burst * .2;
        ctx.beginPath();
        for (const q of list) {
          if (pointer) {
            const dx = q.x + q.ox - pointer.x, dy = q.y + q.oy - pointer.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 4900) { const d = Math.sqrt(d2) || 1; const f = (70 - d) / 70 * 1.6; q.vx += dx / d * f; q.vy += dy / d * f; }
          }
          q.vx += -q.ox * .05; q.vy += -q.oy * .05;
          q.vx *= .84; q.vy *= .84;
          q.ox += q.vx; q.oy += q.vy;
          if (!moving && (Math.abs(q.vx) > .02 || Math.abs(q.ox) > .2)) moving = true;
          const x = q.x + q.ox + q.dx * spread, y = q.y + q.oy + q.dy * spread;
          ctx.moveTo(x + q.r, y);
          ctx.arc(x, y, q.r, 0, 6.2832);
        }
        ctx.fill();
      });
      if (moving || pointer) kick();
    }
    kick();
  }

  /* 付箋：つかんで動かせる */
  $$('.sticky').forEach(note => {
    let sx, sy, bx, by, id = null;
    note.addEventListener('pointerdown', e => {
      id = e.pointerId; note.setPointerCapture(id);
      sx = e.clientX; sy = e.clientY;
      bx = parseFloat(note.dataset.x || 0); by = parseFloat(note.dataset.y || 0);
      note.classList.add('dragging');
      note.style.zIndex = String(10 + (window.__z = (window.__z || 0) + 1));
    });
    note.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      const x = bx + e.clientX - sx, y = by + e.clientY - sy;
      note.dataset.x = x; note.dataset.y = y;
      const tilt = Math.max(-12, Math.min(12, (e.movementX || 0) * .8));
      note.style.translate = `${x}px ${y}px`;
      note.style.rotate = `${tilt}deg`;
    });
    const end = e => {
      if (e.pointerId !== id) return;
      id = null; note.classList.remove('dragging'); note.style.rotate = '0deg';
    };
    note.addEventListener('pointerup', end);
    note.addEventListener('pointercancel', end);
  });

  /* 出てくる演出 */
  const io = 'IntersectionObserver' in window;
  if (io) {
    const seen = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        seen.unobserve(target);
        target.classList.add('in');
        if (target.matches('.stamp')) target.classList.add('pop');
        if (target.matches('[data-count]')) countUp(target);
        if (target.matches('.scene')) talk(target);
      });
    }, { threshold: .18, rootMargin: '0px 0px -40px 0px' });
    $$('.rv, .stamp, [data-count], .scene').forEach(el => seen.observe(el));
  } else {
    $$('.rv, .bubble').forEach(el => el.classList.add('in'));
  }

  function countUp(el) {
    const to = parseFloat(el.dataset.count);
    if (reduce.matches) { el.textContent = to; return; }
    const t0 = performance.now();
    const step = t => {
      const k = Math.min(1, (t - t0) / 1100);
      el.textContent = Math.round(to * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* 吹き出し：順番にしゃべって、ときどき入れ替わる */
  function talk(scene) {
    const bubbles = $$('.bubble', scene);
    bubbles.forEach((b, i) => setTimeout(() => b.classList.add('in'), reduce.matches ? 0 : 300 + i * 420));
    if (reduce.matches) return;
    const lines = $$('[data-alt]', scene).filter(b => b.style.display !== 'none');
    setInterval(() => {
      if (document.hidden || !lines.length) return;
      nextLine(lines[Math.floor(Math.random() * lines.length)]);
    }, 2600);
  }

  function nextLine(b) {
    b.style.display = '';
    b.classList.remove('in');
    setTimeout(() => {
      const alt = b.dataset.alt.split('|');
      const cur = b.textContent;
      const next = alt[0];
      b.dataset.alt = [...alt.slice(1), cur].join('|');
      b.textContent = next;
      b.classList.add('in');
    }, 300);
  }
  window.__nextLine = nextLine;

  /* ルート図：スクロールに合わせて人が歩く */
  const route = $('.route');
  if (route) {
    const path = $('#route-path', route);
    const walker = $('.walker', route);
    const stops = $$('.route-stops li', route);
    if (path && walker) {
      const len = path.getTotalLength();
      const place = () => {
        const b = route.getBoundingClientRect();
        let k = (innerHeight * .78 - b.top) / (b.height + innerHeight * .25);
        k = Math.max(0, Math.min(1, k));
        if (reduce.matches) k = 1;
        const p = path.getPointAtLength(len * k * .97);
        walker.setAttribute('transform', `translate(${p.x} ${p.y})`);
        const trail = $('#route-trail', route);
        if (trail) trail.style.strokeDashoffset = String(len * (1 - k));
        stops.forEach((li, i) => li.classList.toggle('reached', k >= i / (stops.length - 1) - .02));
      };
      const trail = $('#route-trail', route);
      if (trail) { trail.style.strokeDasharray = String(len); }
      addEventListener('scroll', place, { passive: true });
      addEventListener('resize', place);
      place();
    }
  }

  /* お題ガチャ */
  const gacha = $('.gacha');
  if (gacha) {
    const topics = [
      ['宮崎の大学生が、もっとバスに乗りたくなるには？', '交通', '大学生活'],
      ['地元の中小企業を、大学生が知るきっかけをつくるには？', '企業', 'しごと'],
      ['青島に来た観光客を、もう一か所連れていくには？', '観光'],
      ['人手の足りないお店で、仕込みを楽にするには？', '人手不足', 'お店'],
      ['一人暮らしの新入生が、最初の1か月で困ることを減らすには？', '大学生活'],
      ['雨の日の宮崎で、観光客が楽しめることを増やすには？', '観光', '天気'],
      ['商店街に、大学生が週1で寄りたくなる理由をつくるには？', 'まちなか', '大学生活'],
      ['農家さんの「規格外」の野菜を、もっと売れるようにするには？', '農業', '地域'],
      ['宮崎に就職したい大学生と、地元の会社をつなぐには？', 'しごと', '地方創生'],
      ['車を持っていない学生でも、宮崎を遊び尽くせるようにするには？', '交通', '観光']
    ];
    const machine = $('.gacha-machine', gacha);
    const q = $('.gacha-q', gacha);
    const tags = $('.gacha-tags', gacha);
    const count = $('.gacha-count', gacha);
    const btn = $('.gacha-btn', gacha);
    let last = -1, n = 0;
    btn.addEventListener('click', () => {
      let i;
      do { i = Math.floor(Math.random() * topics.length); } while (i === last);
      last = i; n += 1;
      machine.classList.remove('spin'); void machine.offsetWidth; machine.classList.add('spin');
      btn.disabled = true;
      setTimeout(() => {
        const [text, ...tg] = topics[i];
        q.textContent = text;
        q.classList.remove('flip'); void q.offsetWidth; q.classList.add('flip');
        tags.innerHTML = tg.map(t => `<span class="chip ghost">#${t}</span>`).join('');
        count.textContent = `${n}回まわした`;
        btn.disabled = false;
        btn.querySelector('span').textContent = 'もう1回まわす';
      }, reduce.matches ? 0 : 900);
    });
  }

  /* 当日の流れ：帯を押すと中身が出る */
  const bar = $('.timebar');
  if (bar) {
    const buttons = $$('.timebar-track button', bar);
    const detail = $('.timebar-detail', bar);
    const show = btn => {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      detail.innerHTML = `<time>${btn.dataset.time}<small>${btn.dataset.min}分</small></time><div><h3>${btn.dataset.title}</h3><p>${btn.dataset.text}</p></div>`;
      detail.classList.remove('flash'); void detail.offsetWidth; detail.classList.add('flash');
    };
    buttons.forEach(b => {
      b.addEventListener('click', () => show(b));
      b.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) show(b); });
    });
    show(buttons.find(b => b.dataset.start) || buttons[0]);
  }

  /* サブナビ：いま読んでいる節に印 */
  const sub = $('.subnav');
  if (sub && io) {
    const links = $$('a', sub);
    const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        links.forEach(a => a.classList.remove('on'));
        const a = map.get(e.target.id);
        if (a) { a.classList.add('on'); a.parentElement.scrollTo({ left: a.offsetLeft - 24, behavior: 'smooth' }); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }
})();

/* ---- ワクワク用の仕掛け ---- */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const start = new Date('2026-12-20T13:00:00+09:00');
  const pad = n => String(n).padStart(2, '0');

  /* 紙吹雪 */
  let cv, cx, bits = [], raf = 0;
  const colors = ['#d9531e', '#d8a73c', '#6f7d4e', '#6d8fa3', '#f4c4b0', '#3a2e24'];
  window.confetti = (x = innerWidth / 2, y = innerHeight / 3, n = 90) => {
    if (reduce) return;
    if (!cv) {
      cv = document.createElement('canvas'); cv.className = 'confetti';
      document.body.appendChild(cv); cx = cv.getContext('2d');
    }
    cv.width = innerWidth; cv.height = innerHeight;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 6 + Math.random() * 9;
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6.28, vr: (Math.random() - .5) * .4,
        w: 6 + Math.random() * 7, h: 4 + Math.random() * 6, c: colors[i % colors.length], life: 0 });
    }
    if (!raf) raf = requestAnimationFrame(step);
  };
  function step() {
    cx.clearRect(0, 0, cv.width, cv.height);
    bits = bits.filter(b => b.life < 150 && b.y < cv.height + 40);
    for (const b of bits) {
      b.life++; b.vy += .28; b.vx *= .985; b.x += b.vx; b.y += b.vy; b.r += b.vr;
      cx.save(); cx.translate(b.x, b.y); cx.rotate(b.r); cx.scale(1, Math.cos(b.life * .2));
      cx.fillStyle = b.c; cx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); cx.restore();
    }
    raf = bits.length ? requestAnimationFrame(step) : 0;
    if (!raf) cx.clearRect(0, 0, cv.width, cv.height);
  }

  /* 秒まで動くカウントダウン */
  const tickers = $$('[data-ticker]');
  const clocks = $$('.cc-clock');
  const tick = () => {
    const ms = start - Date.now();
    const parts = ms > 0 ? [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60, Math.floor(ms / 1e3) % 60] : [0, 0, 0, 0];
    clocks.forEach(c => { c.textContent = ms > 0 ? `${pad(parts[1])}:${pad(parts[2])}:${pad(parts[3])}` : ''; });
    tickers.forEach(t => {
      $$('b', t).forEach((b, i) => {
        const v = i === 0 ? String(parts[0]) : pad(parts[i]);
        if (b.textContent !== v) { b.textContent = v; if (!reduce) { b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick'); } }
      });
    });
  };
  if (tickers.length || clocks.length) { tick(); setInterval(tick, 1000); }

  /* 表紙の落書き：カーソルの反対へ少し逃げる */
  const cover = $('.cover');
  if (cover && !reduce) {
    const ds = $$('.doodle', cover);
    cover.addEventListener('pointermove', e => {
      const b = cover.getBoundingClientRect();
      const nx = (e.clientX - b.left) / b.width - .5, ny = (e.clientY - b.top) / b.height - .5;
      ds.forEach((d, i) => { const k = 14 + (i % 3) * 12; d.style.transform = `translate(${-nx * k}px, ${-ny * k}px)`; });
    });
  }

  /* 作業風景：線がふるえる・奥行き・押すと反応 */
  const scene = $('.scene');
  if (scene) {
    const svg = $('svg', scene);
    if (scene.scrollWidth > scene.clientWidth) scene.scrollLeft = (scene.scrollWidth - scene.clientWidth) / 2;
    const boil = $('.boil', scene);
    const layers = $$('.lay', scene);
    const pops = $('.pops', scene);
    let visible = false, k = 0;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(scene);
    if (reduce) { svg.pauseAnimations && svg.pauseAnimations(); }
    else {
      setInterval(() => { if (visible && !document.hidden) { k = (k + 1) % 3; boil.setAttribute('filter', `url(#boil${k})`); } }, 150);
      scene.addEventListener('pointermove', e => {
        const b = svg.getBoundingClientRect();
        const nx = (e.clientX - b.left) / b.width - .5, ny = (e.clientY - b.top) / b.height - .5;
        layers.forEach(l => { const d = +l.dataset.depth; l.style.transform = `translate(${-nx * d * 22}px, ${-ny * d * 12}px)`; });
      });
      scene.addEventListener('pointerleave', () => layers.forEach(l => { l.style.transform = ''; }));
    }
    const marks = ['！', '★', '♪', 'いいね', '！？', '✓'];
    let m = 0;
    $$('.pp', scene).forEach(pp => {
      pp.addEventListener('click', e => {
        e.stopPropagation();
        pp.classList.remove('hop'); void pp.getBBox(); pp.classList.add('hop');
        setTimeout(() => pp.classList.remove('hop'), 600);
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', pp.dataset.hx); t.setAttribute('y', pp.dataset.hy); t.setAttribute('text-anchor', 'middle');
        t.textContent = marks[m++ % marks.length];
        pops.appendChild(t); setTimeout(() => t.remove(), 1000);
        const b = $(`.bubble[data-for="${pp.dataset.p}"]`, scene);
        if (b && window.__nextLine) window.__nextLine(b);
      });
    });
    svg.addEventListener('click', e => { if (!e.target.closest('.pp')) confetti(e.clientX, e.clientY, 40); });
  }

  /* カードが指の方へ傾く */
  if (!reduce && matchMedia('(hover: hover)').matches) {
    $$('.tilt-card').forEach(c => {
      c.addEventListener('pointermove', e => {
        const b = c.getBoundingClientRect();
        const nx = (e.clientX - b.left) / b.width - .5, ny = (e.clientY - b.top) / b.height - .5;
        c.style.transform = `perspective(900px) rotateY(${nx * 8}deg) rotateX(${-ny * 8}deg) translateY(-4px)`;
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
  }

  /* 紙吹雪のきっかけ */
  $$('[data-confetti]').forEach(el => el.addEventListener('click', e => confetti(e.clientX, e.clientY)));
  const stamp = $('.ticket .stamp, .event-head .stamp');
  if (stamp) { stamp.style.pointerEvents = 'auto'; stamp.style.cursor = 'pointer'; stamp.addEventListener('click', e => confetti(e.clientX, e.clientY)); }
  const gbtn = $('.gacha-btn');
  if (gbtn) gbtn.addEventListener('click', () => setTimeout(() => { const r = $('.gacha-card').getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + 20, 70); }, reduce ? 0 : 950));
  const last = $('.route-stops li:last-child');
  if (last && 'IntersectionObserver' in window) {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { const r = last.getBoundingClientRect(); confetti(r.left + 40, r.top, 60); o.disconnect(); } }, { threshold: 1 });
    o.observe(last);
  }
})();
