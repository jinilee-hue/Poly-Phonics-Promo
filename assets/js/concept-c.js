/* Concept C extras: turn the hero letter tiles into rounded 3D dice (the logo is a rendered sprite).
   Each element keeps its own colours (read before conversion) and gets six faces;
   data-dice lists the letters, front face first. Runs after site.js. */
(() => {
  const FACES = ['front', 'right', 'back', 'left', 'top', 'bottom'];
  const FILLS = [1, 2, 3, 4, 5, 6].map(i => `<span class="dc-fill dc-f${i}"></span>`).join('');
  document.querySelectorAll('[data-dice]').forEach(el => {
    const cs = getComputedStyle(el);
    el.style.setProperty('--dc', cs.backgroundColor);
    el.style.setProperty('--di', cs.color);
    const letters = el.dataset.dice.split(' ');
    const faces = FACES.map((f, i) => `<span class="dc-face dc-${f}">${letters[i] || ''}</span>`).join('');
    el.innerHTML = `<span class="dice-cube"><span class="dc-core dc-cx"></span><span class="dc-core dc-cy"></span><span class="dc-core dc-cz"></span>${FILLS}${faces}</span>`;
    el.classList.add('dice');
    // stale stylesheet (no dice rules yet): put the plain letter back instead of showing six letters in a row
    if (getComputedStyle(el.firstElementChild).transformStyle !== 'preserve-3d') {
      el.classList.remove('dice'); el.textContent = letters[0]; return;
    }
    // tap/click on a hero die rolls it again (hover does it on desktop)
    if (!el.closest('a')) {
      el.style.pointerEvents = 'auto';
      el.addEventListener('click', () => {
        el.classList.remove('is-rolling'); void el.offsetWidth; el.classList.add('is-rolling');
      });
      el.addEventListener('animationend', e => { if (e.animationName === 'diceRoll') el.classList.remove('is-rolling'); });
    }
  });
})();

/* Word strips: the markup holds the word set twice and the strip slid by 50%, so on screens wider than one set
   (1920px+) a blank gap showed after "mitt". Clone the set until it covers the screen and slide by exactly one copy:
   -100%/copies of the strip's own width, so late-loading fonts can't throw the seam off. */
(() => {
  const SPEED = 31;   // px per second, same pace as before
  document.querySelectorAll('.mq-track').forEach(track => {
    const set = [...track.children].slice(0, track.children.length / 2);
    const fill = () => {
      while (track.children.length > set.length) track.lastElementChild.remove();
      const setW = track.scrollWidth;
      const copies = Math.max(2, Math.ceil(innerWidth / setW) + 2);
      for (let c = 1; c < copies; c++) set.forEach(n => track.appendChild(n.cloneNode(true)));
      track.style.setProperty('--shift', (100 / copies) + '%');
      track.style.animationDuration = (setW / SPEED).toFixed(1) + 's';
    };
    fill();
    document.fonts && document.fonts.ready.then(fill);
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fill, 200); });
  });
})();

/* Curriculum age tabs: show that age's goal line + four cards (copy: Poly Phonics 홍보 페이지_curriculum.xlsx, 2026-12-30).
   site.js toggles .is-on / aria-selected on the tabs. */
(() => {
  const panels = document.querySelectorAll('.cur-panel[data-level]');
  document.querySelectorAll('.level[data-level]').forEach(btn => btn.addEventListener('click', () => {
    const lv = btn.dataset.level;
    panels.forEach(p => { p.hidden = p.dataset.level !== lv; });
    const shown = document.querySelector(`.cur-panel[data-level="${lv}"]`);
    if (shown) { shown.classList.remove('pop'); void shown.offsetWidth; shown.classList.add('pop'); }
  }));
})();

/* G-Learning filter chips also filter the locked "more games" strip (site.js only handles the playable cards). */
(() => {
  document.querySelectorAll('.filter[data-f]').forEach(f => f.addEventListener('click', () => {
    document.querySelectorAll('.mg').forEach(m => m.classList.toggle('is-hidden', f.dataset.f !== 'all' && m.dataset.kind !== f.dataset.f));
  }));
})();

/* Lesson flow board: a dotted road through the numbered tokens in step order, a U-turn between rows,
   START before 01 and a goal flag after 06. Redrawn from the token positions on resize. */
(() => {
  const ol = document.querySelector('.flow .steps'); if (!ol) return;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'flow-path'); svg.setAttribute('aria-hidden', 'true');
  ol.prepend(svg);
  const top = svg.cloneNode(); top.classList.add('flow-top'); ol.append(top);   // flag above the cards
  const draw = () => {
    const box = ol.getBoundingClientRect();
    const t = [...ol.querySelectorAll('.token')].map(el => {
      const r = el.getBoundingClientRect();
      return { cx: r.left - box.left + r.width / 2, cy: r.top - box.top + r.height / 2, r: r.width / 2 };
    });
    if (t.length < 2) return;
    let d = `M${t[0].cx} ${t[0].cy}`;
    for (let i = 1; i < t.length; i++) {
      const a = t[i - 1], b = t[i];
      if (Math.abs(b.cx - a.cx) < 4 && Math.abs(b.cy - a.cy) > 4 && t.some(o => Math.abs(o.cy - a.cy) < 4 && o !== a)) {
        // same column, next row (desktop U-turn on the outside edge)
        const right = a.cx > box.width / 2, out = (right ? 1 : -1) * Math.max(a.r + 34, 70);
        d += ` C${a.cx + out} ${a.cy} ${b.cx + out} ${b.cy} ${b.cx} ${b.cy}`;
      } else d += ` L${b.cx} ${b.cy}`;
    }
    const f = t[t.length - 1], s0 = t[0];
    const vertical = Math.abs(t[1].cx - s0.cx) < 4;
    // finish: a chunky checkered goal flag (sticker style) where the road ends
    const lastLi = [...ol.children].filter(n => n.tagName === 'LI').pop().getBoundingClientRect();
    const flag = vertical ? { x: f.cx, y: lastLi.bottom - box.top + 96 } : { x: f.cx - f.r - 54, y: f.cy + 22 };
    const dir = vertical ? 1 : -1;                                // desktop: flag points left, away from the cards
    d += ` L${flag.x} ${flag.y}`;
    // start: a START sticker badge with an arrow pointing down the road
    const start = vertical ? { x: Math.max(s0.cx, 50), y: s0.cy - s0.r - 34 } : { x: s0.cx - s0.r - 96, y: s0.cy };
    const pad = 90;
    svg.setAttribute('viewBox', `0 ${-pad} ${box.width} ${box.height + pad * 2}`);
    svg.style.top = (-pad) + 'px'; svg.style.height = (box.height + pad * 2) + 'px';
    const road = `M${s0.cx} ${s0.cy}` + d.replace(/^M[^LC]*/, ' ');   // dotted road starts at 01; START→01 is a solid arrow
    const P = vertical ? 62 : 40, W = 72, H = 48, sq = 12;      // pole height, flag size, checker size
    const fx = dir > 0 ? flag.x + 2 : flag.x - 2 - W, fy = flag.y - P - 40;
    let checks = '';
    for (let r = 0; r < H / sq; r++) for (let c = 0; c < W / sq; c++) if ((r + c) % 2)
      checks += `<rect x="${fx + c * sq}" y="${fy + r * sq}" width="${sq}" height="${sq}"/>`;
    const cloth = dir > 0 ? `M${fx} ${fy} h${W} c-6 ${H / 2} -6 ${H / 2} 0 ${H} h-${W}Z` : `M${fx + W} ${fy} h-${W} c6 ${H / 2} 6 ${H / 2} 0 ${H} h${W}Z`;
    const tagX = vertical ? flag.x - 12 : flag.x - 42, tagY = vertical ? flag.y + 14 : flag.y + 8;
    const flagSvg = `<g class="fp-goal">
        <ellipse class="fp-goal-shadow" cx="${flag.x}" cy="${flag.y + 4}" rx="28" ry="8"/>
        <path class="fp-flag-pole" d="M${flag.x} ${flag.y} V${fy - 4}"/>
        <circle class="fp-pole-cap" cx="${flag.x}" cy="${fy - 6}" r="6"/>
        <g class="fp-flag-wave" style="transform-origin: ${dir > 0 ? '0' : '100%'} 50%"><path class="fp-flag" d="${cloth}"/>
          <g class="fp-checks">${checks}</g><path class="fp-flag-line" d="${cloth}"/></g>
        <g class="fp-goal-tag"><rect x="${tagX}" y="${tagY}" width="84" height="32" rx="16"/><text x="${tagX + 42}" y="${tagY + 22}" text-anchor="middle">GOAL!</text></g>
      </g>`;
    const bx = start.x - 46, by = vertical ? start.y - 46 : start.y - 19;
    // solid arrow from the START badge to the 01 token
    const l0 = vertical ? { x: s0.cx, y: by + 38 + 6 } : { x: bx + 92 + 6, y: start.y };   // phones: straight down, in line with the dotted road (user 2026-11-25)
    const l1 = vertical ? { x: s0.cx, y: s0.cy - s0.r - 8 } : { x: s0.cx - s0.r - 8, y: s0.cy };
    const head = vertical ? `M${l1.x - 9} ${l1.y - 11} L${l1.x} ${l1.y} L${l1.x + 9} ${l1.y - 11}` : `M${l1.x - 11} ${l1.y - 9} L${l1.x} ${l1.y} L${l1.x - 11} ${l1.y + 9}`;
    const arrow = `M${l0.x} ${l0.y} L${l1.x} ${l1.y} ${head}`;
    const startSvg = `<g class="fp-start"><rect class="fp-start-badge" x="${bx}" y="${by}" width="92" height="38" rx="19"/>
        <text x="${bx + 46}" y="${by + 26}" text-anchor="middle">START</text>
        <path class="fp-arrow" d="${arrow}"/></g>`;
    svg.innerHTML = `<path class="road" d="${road}"/>` + startSvg;
    top.setAttribute('viewBox', svg.getAttribute('viewBox')); top.style.top = svg.style.top; top.style.height = svg.style.height;
    top.innerHTML = flagSvg;
  };
  draw();
  addEventListener('resize', draw);
  document.fonts && document.fonts.ready.then(draw);
  new ResizeObserver(draw).observe(ol);
})();

/* Hero friends: lean toward the pointer (desktop) and cheer when tapped (site.js plays the word). */
(() => {
  const art = document.querySelector('.hero-art'); if (!art) return;
  const chars = [...art.querySelectorAll('.stk-char.char')];
  if (matchMedia('(hover: hover)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let raf = 0;
    addEventListener('pointermove', e => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => chars.forEach(c => {
        const r = c.getBoundingClientRect(), cx = r.left + r.width / 2;
        const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / (innerWidth * .5)));
        c.style.transform = `skewX(${(-dx * 3).toFixed(2)}deg) rotate(${(dx * 4).toFixed(2)}deg)`;
      }));
    });
  }
  chars.forEach(c => {
    const hit = c.querySelector('.char-hit'); if (!hit) return;
    hit.addEventListener('click', () => {
      c.classList.remove('is-cheer'); void c.offsetWidth; c.classList.add('is-cheer');
      clearTimeout(c._t); c._t = setTimeout(() => c.classList.remove('is-cheer'), 1400);
    });
  });
})();

/* 1분 맛보기: the lesson on a tablet, one screen at a time. The 소리 → 단어 → 문장 strip above is its stepper. */
(() => {
  const screen = document.getElementById('tabScreen'); if (!screen) return;
  const pages = [...screen.querySelectorAll('.ts-page')], last = pages.length - 1;
  const steps = [...document.querySelectorAll('.grow [data-go]')];
  const dots = [...screen.querySelectorAll('.ts-dots i')];
  const prev = document.getElementById('tsPrev'), next = document.getElementById('tsNext');
  const title = document.getElementById('tsTitle'), now = document.getElementById('tsNow');
  const nextText = [...next.childNodes].find(n => n.nodeType === 3);
  let cur = 0;
  function go(i) {
    cur = Math.max(0, Math.min(last, i));
    pages.forEach((p, k) => { p.classList.toggle('is-on', k === cur); p.classList.toggle('is-before', k < cur); p.inert = k !== cur; });
    steps.forEach((b, k) => k === cur ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    dots.forEach((d, k) => d.classList.toggle('is-on', k === cur));
    title.innerHTML = `<b lang="en">${pages[cur].dataset.en}</b><span>${pages[cur].dataset.ko}</span>`;
    now.textContent = cur + 1;
    prev.disabled = cur === 0;
    nextText.textContent = cur === last ? '처음으로' : '다음';
    next.classList.remove('is-cue');
    stopAll();
  }
  next.addEventListener('click', () => go(cur === last ? 0 : cur + 1));
  prev.addEventListener('click', () => go(cur - 1));
  steps.forEach(b => b.addEventListener('click', () => go(+b.dataset.go)));
  // each screen is a real Lesson 1 chant: tap to play it inside the tablet; at the end, the survey for that chant + a nudge to the next screen
  const vids = pages.map(p => p.querySelector('.ts-vid'));
  const main = document.getElementById('video');
  const stopAll = except => vids.forEach(v => { if (v && v !== except && !v.paused) v.pause(); });
  pages.forEach((p, k) => {
    const v = vids[k], btn = p.querySelector('.ts-play'); if (!v || !btn) return;
    btn.addEventListener('click', () => {
      if (!v.getAttribute('src')) v.src = v.dataset.src;
      v.controls = true; p.classList.add('is-playing');
      stopAll(v); if (main && !main.paused) main.pause();
      v.play().catch(() => {});
    });
    v.addEventListener('ended', () => {
      p.classList.remove('is-playing'); v.controls = false; v.currentTime = 0;
      if (cur === k && k < last) next.classList.add('is-cue');
      if (window.PolySurvey) window.PolySurvey.open({ id: v.dataset.id, title: v.dataset.title, type: 'video' });
    });
  });
  if (main) main.addEventListener('play', () => stopAll());
  // swipe like a real tablet
  let sx = 0, sy = 0;
  screen.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  screen.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });
  go(0);
})();

/* mobile menu: mark the section you are in (the desktop nav already knows it) */
(() => {
  const btn = document.querySelector('.nav-menu'), sheet = document.getElementById('sheet'); if (!btn || !sheet) return;
  btn.addEventListener('click', () => {
    const on = document.querySelector('.nav-links a.is-on'), href = on && on.getAttribute('href');
    sheet.querySelectorAll('.sheet-list a').forEach(a => a.classList.toggle('is-on', a.getAttribute('href') === href));
  });
})();

/* blink overlays are decoration: if one fails to load (flaky network, a stale cached 404), drop it
   instead of letting Chrome draw a broken-image box over the hero (user 2026-12-02) */
document.querySelectorAll('img.eyes').forEach(img => {
  const drop = () => img.remove();
  if (img.complete && img.naturalWidth === 0) drop(); else img.addEventListener('error', drop, { once: true });
});

/* survey + feedback popups: the native scrollbar is hidden (concept-c.css), so draw a thin thumb on the card's right edge,
   only beside the white content under the blue header (user 2026-12-30). Runs after survey.js / feedback.js have added their
   dialogs (DOMContentLoaded comes after every deferred script). Class .sv-sbar — survey.js already uses .sv-thumb. */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('dialog.sv').forEach(dlg => {
    const bar = document.createElement('span');
    bar.className = 'sv-sbar'; bar.setAttribute('aria-hidden', 'true');
    dlg.appendChild(bar);
    let raf = 0;
    const update = () => {
      raf = 0;
      const c = dlg.querySelector('.sv-card:not([hidden])');
      if (!dlg.open || !c || c.scrollHeight <= c.clientHeight + 1) { bar.style.opacity = '0'; return; }
      const head = c.querySelector('.sv-head');
      const top = (head ? head.offsetTop + head.offsetHeight : 0) + 12;   // track starts under the blue header (its place at scrollTop 0)
      const bottom = c.clientHeight - 18;
      const track = Math.max(40, bottom - top);
      const h = Math.max(32, track * c.clientHeight / c.scrollHeight);
      const y = c.offsetTop + top + (track - h) * c.scrollTop / (c.scrollHeight - c.clientHeight);
      bar.style.height = h + 'px'; bar.style.transform = `translateY(${y}px)`; bar.style.opacity = '1';
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(update); };
    dlg.addEventListener('scroll', req, true);          // the card scrolls, not the dialog: listen in capture
    window.addEventListener('resize', req);
    new MutationObserver(req).observe(dlg, { attributes: true, subtree: true, attributeFilter: ['open', 'hidden'] });
  });
});
