/* ==========================================================================
   심청 · 수중궁전 이야기 — 인터랙션
   장면 전환 · 물방울 캔버스 · 세계관 · 인물(심청 5단계) · 궁궐 안내도
   ========================================================================== */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const SCENES = ['gate', 'hub', 'world', 'characters', 'palace', 'fest', 'play'];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ───────────────────────── 배경: 물방울 & 발광 입자 ───────────────────────── */

  const bubbleCanvas = $('#bubbleCanvas');
  let bigBurst = () => {};
  (function initBubbles() {
    if (!bubbleCanvas || !bubbleCanvas.getContext) return;
    const ctx = bubbleCanvas.getContext('2d');
    if (!ctx) return;
    const TAU = Math.PI * 2;
    let W = 0,
      H = 0,
      dpr = 1;
    let bubbles = [],
      motes = [];

    function makeBubble(fresh) {
      const r = rand(2.2, 8.5);
      return {
        r,
        x: rand(0, W),
        y: fresh ? rand(0, H) : H + r + rand(0, 80),
        speed: rand(0.25, 0.95) * (r / 5 + 0.5),
        wob: rand(6, 22),
        phase: rand(0, TAU),
        phaseSpeed: rand(0.006, 0.02),
        alpha: rand(0.25, 0.7),
        life: 0,
      };
    }
    function makeMote() {
      return {
        x: rand(0, W),
        y: rand(0, H),
        r: rand(0.7, 2.1),
        speed: rand(0.12, 0.5),
        phase: rand(0, TAU),
        alpha: rand(0.15, 0.55),
      };
    }
    function seed() {
      const nb = Math.max(16, Math.min(64, Math.round(W / 24)));
      const nm = Math.max(18, Math.min(80, Math.round(W / 18)));
      bubbles = Array.from({ length: nb }, () => makeBubble(true));
      motes = Array.from({ length: nm }, makeMote);
    }
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = bubbleCanvas.clientWidth || window.innerWidth;
      H = bubbleCanvas.clientHeight || window.innerHeight;
      bubbleCanvas.width = Math.round(W * dpr);
      bubbleCanvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function burst(x, y, count) {
      if (reduceMotion) return;
      for (let i = 0; i < count; i++) {
        const r = rand(2, 7);
        bubbles.push({
          r,
          x: x + rand(-26, 26),
          y: y + rand(-16, 16),
          speed: rand(0.8, 2.6),
          wob: rand(8, 26),
          phase: rand(0, TAU),
          phaseSpeed: rand(0.02, 0.05),
          alpha: rand(0.35, 0.8),
          life: Math.round(rand(70, 140)),
          baseX: x + rand(-26, 26),
        });
        if (r > 5) bubbles[bubbles.length - 1].speed *= 0.7;
      }
    }
    bigBurst = burst;

    let lastFrame = 0;
    function draw(now = performance.now()) {
      const dt = lastFrame ? Math.min(3, (now - lastFrame) * 0.06) : 1;
      lastFrame = now;
      ctx.clearRect(0, 0, W, H);
      const PX = 2; // 도트 격자 (2px)

      // 발광 입자 — 작은 네모 도트
      for (const m of motes) {
        if (!reduceMotion) {
          m.y -= m.speed * dt;
          m.phase += 0.008 * dt;
          m.x += Math.sin(m.phase) * 0.25 * dt;
          if (m.y < -6) {
            m.y = H + 6;
            m.x = rand(0, W);
          }
        }
        const ms = Math.max(2, Math.round((m.r * 1.6) / PX) * PX);
        const mx = Math.round(m.x / PX) * PX,
          my = Math.round(m.y / PX) * PX;
        ctx.fillStyle = 'rgba(150,235,230,' + (m.alpha * 0.22).toFixed(3) + ')';
        ctx.fillRect(mx - ms, my - ms, ms * 3, ms * 3);
        ctx.fillStyle = 'rgba(225,250,246,' + m.alpha.toFixed(3) + ')';
        ctx.fillRect(mx, my, ms, ms);
      }

      // 물방울 — 네모·계단 모서리의 도트 물방울
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        if (!reduceMotion) {
          b.y -= b.speed * dt;
          b.phase += b.phaseSpeed * dt;
          if (b.life > 0) {
            b.life -= dt;
            b.x += Math.sin(b.phase) * 0.9 * dt;
            if (b.life <= 0) {
              bubbles.splice(i, 1);
              continue;
            }
          }
        }
        const drawX = b.x + Math.sin(b.phase) * b.wob * (reduceMotion ? 0 : 0.35);
        if (b.y < -b.r - 20) {
          if (b.life > 0) {
            bubbles.splice(i, 1);
            continue;
          }
          Object.assign(b, makeBubble(false));
        }
        if (b.x < -40) b.x = W + 40;
        if (b.x > W + 40) b.x = -40;

        const s = Math.max(4, Math.round((b.r * 1.7) / PX) * PX);
        const bx = Math.round((drawX - s / 2) / PX) * PX;
        const by = Math.round((b.y - s / 2) / PX) * PX;
        const al = b.alpha;
        // 몸통 (모서리를 한 칸씩 깎은 픽셀 사각형)
        ctx.fillStyle = 'rgba(143,231,225,' + (al * 0.15).toFixed(3) + ')';
        ctx.fillRect(bx + PX, by, s - PX * 2, s);
        ctx.fillRect(bx, by + PX, s, s - PX * 2);
        // 테두리 도트
        ctx.fillStyle = 'rgba(190,243,238,' + (al * 0.55).toFixed(3) + ')';
        ctx.fillRect(bx + PX, by, s - PX * 2, PX);
        ctx.fillRect(bx + PX, by + s - PX, s - PX * 2, PX);
        ctx.fillRect(bx, by + PX, PX, s - PX * 2);
        ctx.fillRect(bx + s - PX, by + PX, PX, s - PX * 2);
        // 하이라이트 도트
        const hl = Math.max(PX, Math.round((s * 0.24) / PX) * PX);
        ctx.fillStyle = 'rgba(255,255,255,' + (al * 0.72).toFixed(3) + ')';
        ctx.fillRect(bx + PX, by + PX, hl, hl);
      }

      if (!reduceMotion) requestAnimationFrame(draw);
    }

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resize();
        if (reduceMotion) draw();
      }, 150);
    });
    resize();
    draw();

    window.addEventListener(
      'pointerdown',
      (e) => {
        if (reduceMotion) return;
        burst(e.clientX, e.clientY, 4);
      },
      { passive: true },
    );
  })();

  /* ───────────────────────── 장면 전환 & 해시 라우팅 ───────────────────────── */

  const dockButtons = $$('#dock button');
  let currentScene = null;

  function updateDock(name) {
    dockButtons.forEach((btn) => {
      const active = btn.dataset.go === name;
      btn.classList.toggle('active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  function centerMapOnEnter() {
    const scroller = $('#mapScroll');
    const room = ROOM_MAP[activeRoom];
    const fraction = room ? room.x / 1000 : 0.5;
    scroller.scrollLeft = scroller.scrollWidth * fraction - scroller.clientWidth / 2;
  }

  function setScene(name, opts = {}) {
    if (!SCENES.includes(name)) name = 'gate';
    if (gateBusy) resetGate();
    if (name === currentScene) return;
    const prev = currentScene;
    currentScene = name;
    const el = $('#scene-' + name);
    $$('.scene').forEach((section) => section.classList.toggle('active', section === el));
    document.body.dataset.scene = name;
    $('#topbar').inert = $('#dock').inert = name === 'gate';
    updateDock(name);
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (prev) {
      const focus = name === 'gate' ? gateBtn : $('.scene-title', el);
      if (focus !== gateBtn) focus.tabIndex = -1;
      focus.focus({ preventScroll: true });
    }
    if (opts.push && location.hash !== '#' + name) {
      try {
        history.pushState(null, '', '#' + name);
      } catch (err) {
        location.hash = name;
      }
    }
    if (name === 'palace') centerMapOnEnter();
    if (name === 'hub') requestAnimationFrame(seedHubBubbles);
  }

  // 해문 열림 — 1문·2문·3문이 빠르게 차례로 열리며 앞으로 쑥 들어가고, 물거품이 촤르륵 솟구친다
  const gateBtn = $('#gateBtn');
  const gateWrap = $('.gate-wrap');
  const gateHub = $('#scene-hub');
  const gateFoam = $('#gateFoam');
  let gateBusy = false;
  let gateTimer;
  const outerGate = $('.gate-layer-1');
  for (const level of [2, 3]) {
    const layer = outerGate.cloneNode(true);
    layer.className = 'gate-layer gate-layer-' + level;
    $$('.gate-plaque, .gate-lightrays, .gate-burst', layer).forEach((node) => node.remove());
    gateWrap.prepend(layer);
  }

  function resetGate() {
    clearTimeout(gateTimer);
    gateBusy = false;
    gateBtn.disabled = false;
    document.body.classList.remove('gate-opening');
    gateHub.inert = false;
    gateHub.classList.remove('active');
    gateFoam.replaceChildren();
  }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function spawnGateFoam() {
    if (!gateFoam) return;
    gateFoam.innerHTML = '';
    if (reduceMotion) return;
    const n = Math.max(48, Math.min(100, Math.round(window.innerWidth / 14)));
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const big = i % 8 === 0;
      const size = big ? Math.round(rand(40, 88)) : Math.round(rand(6, 26));
      const el = document.createElement('span');
      el.className = 'foam-bubble ' + (big ? 'is-big' : 'is-mini');
      el.style.setProperty('--x', rand(-2, 100).toFixed(2) + '%');
      el.style.setProperty('--s', size + 'px');
      el.style.setProperty('--d', rand(0.2, 0.84).toFixed(2) + 's');
      el.style.setProperty('--t', (big ? rand(0.95, 1.3) : rand(0.6, 1.05)).toFixed(2) + 's');
      el.style.setProperty('--w', Math.round(rand(-64, 64)) + 'px');
      frag.appendChild(el);
    }
    gateFoam.appendChild(frag);
    // 물거품·물방울 버스트를 연달아
    [60, 300, 560, 820, 1040].forEach((ms, k) => {
      setTimeout(() => {
        if (!document.body.classList.contains('gate-opening')) return;
        bigBurst(rand(0.12, 0.88) * window.innerWidth, rand(0.5, 0.96) * window.innerHeight, 14 + k * 3);
      }, ms);
    });
  }

  function openGate() {
    if (gateBusy || document.body.classList.contains('gate-opening')) return;
    gateBusy = true;
    if (gateBtn) gateBtn.disabled = true;
    spawnGateFoam();
    document.body.classList.add('gate-opening');
    gateHub.classList.add('active'); // 문 뒤편의 수중궁전 허브
    bigBurst(window.innerWidth / 2, window.innerHeight * 0.5, 40);
    gateHub.inert = true;
    const finish = () => {
      if (gateBusy && currentScene === 'gate') setScene('hub', { push: true });
    };
    if (reduceMotion) return finish();
    gateTimer = setTimeout(finish, 1900);
  }

  gateWrap.addEventListener('animationend', (event) => {
    if (event.animationName === 'gateFly3' && gateBusy) setScene('hub', { push: true });
  });

  if (gateBtn) gateBtn.addEventListener('click', openGate);
  if (gateWrap) gateWrap.addEventListener('click', openGate);

  // data-go 버튼 (허브 카드, 하단 독, 이전/다음 버튼)
  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-go]');
    if (!target) return;
    const name = target.dataset.go;
    if (!SCENES.includes(name)) return;
    setScene(name, { push: true });
  });

  window.addEventListener('hashchange', () => {
    const name = (location.hash || '').replace('#', '') || 'gate';
    setScene(SCENES.includes(name) ? name : 'gate', { push: false });
  });

  /* ───────────────────────── 1. 입구 허브: 크고 작은 물방울 ───────────────────────── */

  const bubbleField = $('#bubbleField');

  let hubGeneration = 0;
  function bigBubbleCircles() {
    return $$('.big-bubble, .mini-bubble:not(.pop)', bubbleField).map((el) => ({
      x: el.offsetLeft,
      y: el.offsetTop,
      rad: el.offsetWidth / 2,
    }));
  }

  function placeMini(el, size) {
    const fr = bubbleField.getBoundingClientRect();
    const fw = fr.width,
      fh = fr.height;
    const circles = bigBubbleCircles();
    const pad = size / 2 + 12;
    let x,
      y,
      best = -Infinity;
    for (let tries = 0; tries < 80; tries++) {
      const px = rand(pad, Math.max(pad + 1, fw - pad));
      const py = rand(pad, Math.max(pad + 1, fh - pad));
      const gap = Math.min(...circles.map((c) => Math.hypot(px - c.x, py - c.y) - c.rad - size / 2));
      if (gap > best) {
        x = px;
        y = py;
        best = gap;
      }
      if (best > 15) break;
    }
    el.style.left = Math.round(x) + 'px';
    el.style.top = Math.round(y) + 'px';
    return { x, y };
  }

  function popMiniBubble(el, size) {
    if (!el || el.dataset.popped) return;
    const generation = hubGeneration;
    el.dataset.popped = '1';
    const x = parseFloat(el.style.left) || 0;
    const y = parseFloat(el.style.top) || 0;
    el.classList.remove('rise');
    el.classList.add('pop');
    // 톡! 하고 도트 파편이 사방으로
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + rand(-0.3, 0.3);
      const d = rand(16, 34) + size * 0.5;
      const shard = document.createElement('span');
      shard.className = 'bub-shard';
      shard.style.left = x + 'px';
      shard.style.top = y + 'px';
      shard.style.setProperty('--fx', (Math.cos(a) * d).toFixed(1) + 'px');
      shard.style.setProperty('--fy', (Math.sin(a) * d).toFixed(1) + 'px');
      const ss = Math.max(4, Math.round(size * 0.28)) + 'px';
      shard.style.width = ss;
      shard.style.height = ss;
      bubbleField.appendChild(shard);
      setTimeout(() => shard.remove(), 480);
    }
    const txt = document.createElement('span');
    txt.className = 'bub-pop-text';
    txt.textContent = '톡!';
    txt.style.left = x + 'px';
    txt.style.top = y - size * 0.25 + 'px';
    bubbleField.appendChild(txt);
    setTimeout(() => txt.remove(), 620);
    const fr = bubbleField.getBoundingClientRect();
    bigBurst(fr.left + x, fr.top + y, 4);
    setTimeout(() => el.remove(), 320);
    // 잠시 뒤 아래에서 새 작은 물방울이 보글보글 다시 솟아오른다
    setTimeout(
      () => {
        if (generation === hubGeneration && currentScene === 'hub') addMini();
      },
      rand(1500, 2800),
    );
  }

  function addMini(delay = 0) {
    const size = Math.round(rand(25, 38));
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'mini-bubble';
    el.tabIndex = -1;
    el.setAttribute('aria-label', '작은 물방울 터뜨리기');
    el.style.setProperty('--s', size + 'px');
    el.style.setProperty('--dur', rand(3.4, 5.6).toFixed(2) + 's');
    el.style.setProperty('--d', -rand(0, 4) + 's');
    placeMini(el, size);
    el.addEventListener('click', () => popMiniBubble(el, size));
    bubbleField.appendChild(el);
    if (!reduceMotion) {
      el.style.setProperty('--rise-delay', delay + 'ms');
      el.classList.add('rise');
      el.addEventListener('animationend', () => el.classList.remove('rise'), { once: true });
    }
  }

  function seedHubBubbles() {
    if (currentScene !== 'hub') return;
    hubGeneration++;
    $$('.mini-bubble, .bub-shard, .bub-pop-text', bubbleField).forEach((n) => n.remove());
    const count = bubbleField.clientWidth < 640 ? 10 : 16;
    for (let i = 0; i < count; i++) addMini(i * 45);
  }

  let hubResizeTimer = 0;
  window.addEventListener('resize', () => {
    if (document.body.dataset.scene !== 'hub') return;
    clearTimeout(hubResizeTimer);
    hubResizeTimer = setTimeout(seedHubBubbles, 220);
  });

  /* ───────────────────────── 2. 세계관 ───────────────────────── */

  const WORLDS = {
    pado: {
      name: '파도 왕국',
      badge: '동쪽 바다 아래',
      color: '#7fe0c4',
      paras: [
        '동쪽 바다 밑의 강국. 산호 기둥과 진주, 유리벽으로 지은 마법의 수중궁전이 자리해요. 궁전은 스스로 공기와 물의 무게를 지켜 내지요. 유리벽 너머로는 물고기 떼와 거대한 바다 생물이 오갑니다.',
        '진주와 산호, 해초와 광물, 조선과 수군, 무역이 발달했어요. 인간과 바다 수인이 함께 살며, 육지의 곡식과 약재를 들여옵니다.',
      ],
      tags: ['인간 · 바다 수인', '수중궁전', '조선과 수군', '진주와 산호'],
    },
    feather: {
      name: '깃털',
      badge: '동쪽의 하늘',
      color: '#a9d4ff',
      paras: [
        '동쪽에 자리한 인간과 새 수인의 무역국. 날아서 정찰하고 전령을 보내는 데 능하며, 비단과 약재를 다루지요.',
        '멸망하기 전의 흰털과는 오랜 친구 나라였다고 전해집니다.',
      ],
      tags: ['인간 · 새 수인', '비단과 약재', '하늘의 전령'],
    },
    fang: {
      name: '송곳니',
      badge: '서쪽의 군사 강국',
      color: '#f0a486',
      paras: [
        '서쪽에 자리한 인간과 육식 수인의 군사 강국. 광물과 기병, 보병이 강하고 통상과 외교로 힘을 뻗어 나갑니다.',
        '지금은 파도 왕국과 팽팽한 긴장을 이어 가고 있어요.',
      ],
      tags: ['인간 · 육식 수인', '기병과 광물', '파도와 긴장'],
    },
    white: {
      name: '흰털',
      badge: '사라진 나라',
      color: '#f1ead9',
      paras: [
        '두 나라 사이에 있던 인간과 초식 수인의 농경 국가. 한옥과 기와 궁궐, 논밭과 목공이 발달했어요.',
        '그러나 지금은 — 사라졌습니다. 그 이름만이 이야기 속에 남아 있어요.',
      ],
      tags: ['사라진 나라', '한옥과 논밭', '인간 · 초식 수인'],
    },
  };

  const worldDetail = $('#worldDetail');
  const worldOrbs = $$('.world-orb');
  let openWorld = null;

  function renderWorld(id) {
    openWorld = openWorld === id ? null : id;
    worldOrbs.forEach((btn) => {
      const on = btn.dataset.world === openWorld;
      btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    if (!openWorld) {
      worldDetail.innerHTML = '';
      return;
    }
    const w = WORLDS[openWorld];
    worldDetail.style.setProperty('--oc', w.color);
    worldDetail.innerHTML =
      '<div class="wd-head"><span class="wd-badge">' +
      w.badge +
      '</span></div>' +
      '<h3>' +
      w.name +
      '</h3>' +
      w.paras.map((p) => '<p class="wd-text">' + p + '</p>').join('') +
      '<div class="wd-tags">' +
      w.tags.map((t) => '<span>' + t + '</span>').join('') +
      '</div>';
    // 재등장 애니메이션
    worldDetail.style.animation = 'none';
    void worldDetail.offsetWidth;
    worldDetail.style.animation = '';
  }

  worldOrbs.forEach((btn) => {
    btn.addEventListener('click', () => renderWorld(btn.dataset.world));
  });

  /* ───────────────────────── 3. 인물 ───────────────────────── */

  const SIM_STAGES = [
    {
      label: '영아기',
      sub: '생후 10개월 무렵',
      img: 'assets/simcheong-infant.png',
      alt: '어른의 손바닥 위에 앉아 환하게 웃는 아기 토끼 수인 심청',
      chips: ['생후 10개월 무렵', '은발 · 군청빛 눈', '호기심 많음'],
      look: '은빛 머리카락 끝이 점점 검게 물들고, 길고 복슬한 은빛 토끼 귀와 까만 끝의 솜꼬리가 보여요. 눈처럼 흰 살결에 발그레한 뺨, 크고 맑은 군청색 눈동자와 길다란 속눈썹. 웃을 때 보이는 작은 앞니가 위아래로 하나씩 있어요.',
      heart:
        '호기심이 많고 천진난만해요. 좋아하는 사람에게는 두 팔을 벌려 아낌없이 애정을 표현하지요. 포근한 품과 햇살, 그림, 작은 생물을 좋아하고 낯선 곳과 큰 소리에는 놀라기도 해요.',
    },
    {
      label: '유아기',
      sub: '만 1~5세 무렵',
      img: 'assets/simcheong-toddler.png',
      alt: '두 주먹을 볼에 대고 환하게 웃는 유아기 심청',
      chips: ['만 1~5세 무렵', '남색 한복', '장난기 한 뼘'],
      look: '머리카락이 한결 길어져 양쪽 끝을 남색 끈으로 묶었어요. 깃과 소매에 은은한 무늬가 들어간 남색 한복이 잘 어울리고, 커다란 군청빛 눈과 길게 늘어진 토끼 귀는 그대로예요.',
      heart:
        '아장아장 걷고 말을 배우며 세상이 넓어지는 시기. 귀를 만지며 장난을 치거나 비눗방울을 불며 노는 것을 좋아해요. 웃음이 많아졌지만, 마음에 안 들면 입을 삐죽이고 고개를 젓는 고집도 한 뼘 자랐답니다.',
    },
    {
      label: '소년기',
      sub: '만 6~12세 무렵',
      img: 'assets/simcheong-boy.png',
      alt: '궁궐에서 두 손을 모으고 서 있는 소년기 심청',
      chips: ['만 6~12세 무렵', '남색 도포', '옳고 그름을 따짐'],
      look: '이목구비가 또렷해지고, 흰 속옷 위에 짙은 남색 도포를 곱게 입어요. 길어진 토끼 귀와 양갈래로 묶은 은발, 까맣게 물든 귀 끝이 인상적이지요.',
      heart:
        '옳고 그름을 따지기 시작하고, 호기심이 많은 만큼 장난도 늘었어요. 서운하면 팔짱을 끼고 시무룩해지지만 금세 풀리고, 글과 그림, 작은 물고기와 해마를 오래 들여다보는 아이로 자랐어요.',
    },
    {
      label: '청소년기',
      sub: '만 13~17세 무렵',
      img: 'assets/simcheong-teen.png',
      alt: '흰 한복을 입고 단정하게 서 있는 청소년기 심청',
      chips: ['만 13~17세 무렵', '흰 한복', '대금 · 활쏘기'],
      look: '어른의 키에 가까워지고, 흰 한복을 단정하게 차려입어요. 은빛 장발과 길게 뻗은 토끼 귀, 맑은 군청빛 눈빛이 한결 깊어졌지요.',
      heart:
        '자기 것을 스스로 정하려 하고, 마음을 나눌 친구를 가려요. 마음을 숨기려 애쓰지만, 대금을 불거나 활시위를 당길 때는 누구보다 진지한 얼굴이랍니다.',
    },
    {
      label: '청년기',
      sub: '성인이 된 뒤',
      img: 'assets/simcheong-adult.png',
      alt: '두 손을 모으고 부드럽게 미소 짓는 청년기 심청',
      chips: ['성인이 된 뒤', '차분한 미소', '다정하고 신중함'],
      look: '어깨까지 흐르는 은빛 머리와 검은 끝의 귀, 남색과 흰빛이 어우러진 성인 도포. 눈매는 차분하고, 웃을 때의 미소는 한결 부드러워요.',
      heart:
        '예의가 바르고 다정하며, 한번 마음을 준 사람에게는 오래 곁을 지켜요. 책임을 무겁게 여기고 결정을 내릴 때 신중하지만, 손끝에 옥구슬을 올리고 빛에 비춰 보는 다정한 면도 그대로랍니다.',
    },
  ];

  const CHARS = {
    sim: {
      name: '심청',
      role: '토끼 수인',
      kind: 'sim',
    },
    ju: {
      name: '주자헌',
      role: '수달 수인 · 궁중 신하',
      kind: 'ju',
      img: 'assets/jujaheon.png',
      alt: '둥근 안경을 고쳐 쓰고 미소 짓는 수달 수인 주자헌의 전신',
      chips: ['25세', '182cm', '가는 동그란 안경'],
      look: '연갈색 머리와 눈, 가느다란 눈매에 가는 둥근 안경이 잘 어울려요. 작고 둥근 수달 귀와 길고 매끈한 꼬리, 단정한 군청색 관복을 차려입지요.',
      heart:
        '능글맞고 사교적이며 눈치가 빨라요. 분위기를 바꾸는 데 능하고, 농담 섞인 다정한 말투로 상대를 편안하게 만들지요. 먹고 마시고 노는 것과 낮잠을 좋아하고, 상대가 원하는 말과 꼭 필요한 말을 구분해서 전하는 유능한 신하예요.',
      quote: '“도련님, 약과가 발이 달려 도망이라도 갔습니까?”',
      quoteCite: '— 주자헌의 말버릇',
    },
    bae: {
      name: '배석교',
      role: '거북이 수인 · 파도 왕국 장군',
      kind: 'bae',
      img: 'assets/baeseokgyo.png',
      alt: '초록 두건과 무복을 갖춰 입은 거북이 수인 배석교',
      chips: ['42세', '198cm', '초록 두건 · 붉은 어깨 장식'],
      look: '두툼한 골격과 굵은 근육, 구릿빛 피부. 검은 초록빛 머리와 짙은 눈썹, 수염 자국이 남아 있어요. 짧고 단단한 꼬리는 바닥에 닿을 뿐 감기지 않고, 붉은 어깨 장식이 달린 군청색 무복을 입지요.',
      heart:
        '과묵하고 표현이 서툴지만 책임감이 누구보다 깊어요. 군무와 훈련에서는 빈틈없이 엄정하고, 말보다 행동으로 보여 주지요. 마음을 표현하는 자리에서는 한 박자 늦고 서툴지만, 그만큼 진심이 묵직해요.',
      quote: '“소장이 하겠습니다. 물러서십시오.”',
      quoteCite: '— 배석교의 말버릇',
    },
  };

  const charImg = $('#charImg');
  const charPlateName = $('#charPlateName');
  const charPlateSub = $('#charPlateSub');
  const charName = $('#charName');
  const charRole = $('#charRole');
  const stageRail = $('#stageRail');
  const charChips = $('#charChips');
  const charLook = $('#charLook');
  const charHeart = $('#charHeart');
  const charQuote = $('#charQuote');
  const stagePrev = $('#stagePrev');
  const stageNext = $('#stageNext');
  const charTabs = $$('.char-tab');

  let curChar = 'sim';
  let curStage = 0;
  let imgToken = 0;

  // 시기 선택 버튼 생성
  SIM_STAGES.forEach((st, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'stage-pill' + (i === 0 ? ' active' : '');
    b.setAttribute('aria-controls', 'charViewer');
    b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    b.dataset.stage = String(i);
    b.textContent = st.label;
    stageRail.appendChild(b);
  });
  const stagePills = $$('.stage-pill', stageRail);

  async function swapImage(src, alt) {
    const token = ++imgToken;
    if (charImg.getAttribute('src') !== src && !reduceMotion) {
      charImg.classList.add('swap');
      const next = new Image();
      next.src = src;
      await Promise.all([next.decode().catch(() => {}), new Promise((resolve) => setTimeout(resolve, 100))]);
      if (token !== imgToken) return;
    }
    charImg.src = src;
    charImg.alt = alt;
    charImg.classList.remove('swap');
  }

  function renderChar() {
    const isSim = curChar === 'sim';
    const c = CHARS[curChar];
    let data, plateName, plateSub;
    if (isSim) {
      const st = SIM_STAGES[curStage];
      data = st;
      plateName = '심청';
      plateSub = st.label;
    } else {
      data = c;
      plateName = c.name;
      plateSub = c.role.split(' · ')[0];
    }

    charName.textContent = isSim ? '심청' : c.name;
    charRole.textContent = isSim ? '토끼 수인 · 다섯 시절의 얼굴' : c.role;
    charPlateName.textContent = plateName;
    charPlateSub.textContent = plateSub;

    swapImage(data.img, data.alt);

    charChips.innerHTML = data.chips.map((t) => '<span class="chip">' + t + '</span>').join('');
    charLook.textContent = data.look;
    charHeart.textContent = data.heart;

    if (isSim) {
      charQuote.hidden = true;
      charQuote.innerHTML = '';
      stageRail.hidden = false;
      stagePrev.hidden = false;
      stageNext.hidden = false;
      stagePills.forEach((p, i) => {
        const on = i === curStage;
        p.classList.toggle('active', on);
        p.setAttribute('aria-pressed', on ? 'true' : 'false');
        p.tabIndex = on ? 0 : -1;
      });
    } else {
      charQuote.hidden = false;
      charQuote.innerHTML = c.quote + '<cite>' + c.quoteCite + '</cite>';
      stageRail.hidden = true;
      stagePrev.hidden = true;
      stageNext.hidden = true;
    }
  }

  charTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const next = tab.dataset.char;
      if (next === curChar) return;
      curChar = next;
      charTabs.forEach((t) => {
        const on = t === tab;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      renderChar();
      // 인물 바뀌면 정보 패널 살짝 등장
      const info = $('#charInfo');
      info.style.animation = 'none';
      void info.offsetWidth;
      info.style.animation = 'detailIn .4s ease both';
    });
  });

  stagePills.forEach((p) => {
    p.addEventListener('click', () => {
      const idx = Number(p.dataset.stage);
      if (idx === curStage) return;
      curStage = idx;
      renderChar();
    });
  });

  function stepStage(dir) {
    if (curChar !== 'sim') return;
    curStage = (curStage + dir + SIM_STAGES.length) % SIM_STAGES.length;
    renderChar();
  }
  stagePrev.addEventListener('click', () => stepStage(-1));
  stageNext.addEventListener('click', () => stepStage(1));

  // 시기 버튼 키보드 좌우 이동
  stageRail.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      stepStage(e.key === 'ArrowRight' ? 1 : -1);
      const active = stagePills[curStage];
      if (active) active.focus();
    }
  });

  /* ───────────────────────── 4. 수중궁전 안내도 ───────────────────────── */

  const ZONE = {
    center: { label: '중앙 축', color: '#6fd6b8' },
    inner: { label: '내전', color: '#e8c77a' },
    outer: { label: '외전', color: '#e07a5f' },
    road: { label: '동서길', color: '#8fb8e8' },
    east: { label: '동쪽', color: '#7fd9a4' },
    west: { label: '서쪽', color: '#c9a6e8' },
    secret: { label: '이름 없는 자리', color: '#d9b3ff' },
  };

  const ROOMS = [
    {
      id: 'haemun',
      name: '이중 해문',
      zone: 'center',
      x: 500,
      y: 920,
      kind: 'gate',
      w: 16.8,
      double: true,
      pos: '궁전의 맨 남쪽 · 바깥 바다와 맞닿은 곳',
      desc: '바깥 바다와 궁궐을 가르는 두 겹의 해문. 문 밖으로는 수중 시장과 거주구가 펼쳐지고, 이 두 문을 지나야 궁 안으로 들 수 있어요.',
      links: ['jeongjeon'],
    },
    {
      id: 'jeongjeon',
      name: '정전',
      zone: 'center',
      x: 500,
      y: 760,
      kind: 'grand',
      w: 19.6,
      pos: '중앙 축 · 외전 한가운데',
      desc: '조회와 포상이 열리는 궁의 으뜸 건물. 궁중의 큰 의식이 열리고, 공이 있는 이들에게 상을 내리는 자리입니다.',
      links: ['haemun', 'jungmun', 'suguncheong', 'naeuiwon'],
    },
    {
      id: 'jungmun',
      name: '중문',
      zone: 'center',
      x: 500,
      y: 620,
      kind: 'gate',
      w: 10.4,
      pos: '진주마당 남쪽 · 정전 북쪽',
      desc: '궁 안으로 드는 이를 확인하는 문. 출입하는 사람의 이름과 용건을 여기서 살핍니다.',
      links: ['jeongjeon', 'jinju'],
    },
    {
      id: 'jinju',
      name: '진주마당',
      zone: 'center',
      x: 500,
      y: 480,
      kind: 'plaza',
      w: 17.4,
      pos: '중앙 축 한가운데 · 동서 길이 만나는 곳',
      desc: '놀이와 행사가 열리는 넓은 마당. 아이들의 웃음소리와 발소리가 가장 자주 들리는 곳이에요.',
      links: ['jungmun', 'byeoljeon', 'sanho', 'yunseul'],
    },
    {
      id: 'byeoljeon',
      name: '별전',
      zone: 'center',
      x: 500,
      y: 340,
      kind: 'hall',
      w: 14,
      pos: '진주마당 북쪽 · 내전문 남쪽',
      desc: '내전문 밖에서 보고하고 손님을 맞으며 아이를 돌보는 곳. 안쪽 내전은 왕족만 들어갈 수 있어, 이야기를 주고받는 자리는 대개 이 별전입니다.',
      links: ['jinju', 'naejeonmun', 'daltokki'],
    },
    {
      id: 'naejeonmun',
      name: '내전문',
      zone: 'center',
      x: 500,
      y: 225,
      kind: 'gate',
      w: 9.2,
      pos: '별전 북쪽 · 내전으로 드는 문',
      desc: '내전으로 드는 문. 이 문 안쪽은 파도 왕국의 왕족만 들어갈 수 있습니다.',
      links: ['byeoljeon', 'chimjeon'],
    },
    {
      id: 'chimjeon',
      name: '침전',
      zone: 'inner',
      x: 500,
      y: 115,
      kind: 'grand',
      w: 19,
      pos: '내전 한가운데 · 어서재와 수라헌 사이',
      desc: '황제의 잠자리. 내전의 한가운데에 자리하고, 서쪽 어서재와 동쪽 수라헌과 길로 이어져 있습니다.',
      links: ['naejeonmun', 'eoseojae', 'suraheon'],
    },
    {
      id: 'eoseojae',
      name: '어서재',
      zone: 'inner',
      x: 330,
      y: 115,
      kind: 'house',
      w: 11,
      pos: '내전 서쪽 · 침전 서쪽',
      desc: '장계와 해도, 글과 그림을 다루는 작업실. 바다 지도와 문서가 조용히 쌓여 있는 곳입니다.',
      links: ['chimjeon'],
    },
    {
      id: 'suraheon',
      name: '수라헌',
      zone: 'inner',
      x: 670,
      y: 115,
      kind: 'house',
      w: 11,
      pos: '내전 동쪽 · 침전 동쪽',
      desc: '황제가 식사하고 차를 마시는 곳. 음식은 문 밖에서 전달받습니다.',
      links: ['chimjeon'],
    },
    {
      id: 'hyeonmujae',
      name: '현무재',
      zone: 'outer',
      x: 160,
      y: 760,
      kind: 'house',
      w: 10.4,
      pos: '외전 맨 서쪽 · 수군청 옆',
      desc: '장군 배석교의 숙소. 정전 서쪽, 수군청 옆에 자리하고 있습니다.',
      links: ['suguncheong'],
    },
    {
      id: 'suguncheong',
      name: '수군청',
      zone: 'outer',
      x: 330,
      y: 760,
      kind: 'hall',
      w: 12.6,
      pos: '외전 서쪽 · 정전 서쪽',
      desc: '군무를 보고 숙직이 서는 곳. 장교들의 짧은 발걸음이 하루 종일 오가는 곳이에요.',
      links: ['hyeonmujae', 'jeongjeon'],
    },
    {
      id: 'naeuiwon',
      name: '내의원',
      zone: 'outer',
      x: 670,
      y: 760,
      kind: 'house',
      w: 11,
      pos: '외전 동쪽 · 정전 동쪽',
      desc: '궁중의 진찰과 약을 맡는 곳. 약초 냄새가 은은히 배어 있습니다.',
      links: ['jeongjeon', 'yeongbingwan'],
    },
    {
      id: 'yeongbingwan',
      name: '영빈관',
      zone: 'outer',
      x: 840,
      y: 760,
      kind: 'hall',
      w: 15,
      pos: '외전 맨 동쪽 · 내의원 옆',
      desc: '다른 나라에서 온 사신이 머무는 곳. 손님을 맞이하는 자리가 마련되어 있습니다.',
      links: ['naeuiwon'],
    },
    {
      id: 'geune',
      name: '그네마당',
      zone: 'road',
      x: 140,
      y: 480,
      kind: 'swing',
      w: 12.4,
      pos: '동서 길 맨 서쪽 · 산호정원 서쪽',
      desc: '모래밭과 나무 그네가 있는 놀이터. 아이들이 가장 좋아하는 길목입니다.',
      links: ['sanho'],
    },
    {
      id: 'sanho',
      name: '산호정원',
      zone: 'road',
      x: 320,
      y: 480,
      kind: 'garden',
      w: 13.6,
      pos: '동서 길 서쪽 · 진주마당 서쪽',
      desc: '산책하기 좋은 산호 정원. 동서 길의 한가운데이면서, 남서쪽의 연못과 북서쪽의 산호담 모퉁이로도 이어집니다.',
      links: ['geune', 'jinju', 'sanhodam', 'yeonmot'],
    },
    {
      id: 'yunseul',
      name: '윤슬재',
      zone: 'road',
      x: 680,
      y: 480,
      kind: 'house',
      w: 11,
      pos: '동서 길 동쪽 · 진주마당 동쪽',
      desc: '주자헌의 숙소. 진주마당 동쪽, 유리회랑으로 가는 길목에 있습니다.',
      links: ['jinju', 'yuri', 'daltokki', 'soban'],
    },
    {
      id: 'yuri',
      name: '유리회랑',
      zone: 'road',
      x: 815,
      y: 480,
      kind: 'corridor',
      w: 14.4,
      pos: '동서 길 동쪽 · 윤슬재 동쪽',
      desc: '긴 걸상을 두고 고래가 헤엄치는 것을 바라보는 유리 복도. 물빛이 바닥에 일렁입니다.',
      links: ['yunseul', 'baewung'],
    },
    {
      id: 'baewung',
      name: '배웅창',
      zone: 'road',
      x: 938,
      y: 480,
      kind: 'window',
      w: 7.4,
      pos: '유리회랑의 끝',
      desc: '유리회랑 끝에서 편지 상자가 보이는 구간. 달마다 상자가 떠오르는 것을 이곳에서 끝까지 배웅합니다.',
      links: ['yuri'],
    },
    {
      id: 'daltokki',
      name: '달토끼방',
      zone: 'east',
      x: 695,
      y: 340,
      kind: 'house',
      w: 11.4,
      special: 'moon',
      pos: '별전 동쪽 · 윤슬재 위쪽',
      desc: '심청이 머무는 방. 낮은 요와 따뜻한 물로 씻는 자리, 물고기가 보이는 낮은 창이 있습니다. 자라면서 책상과 옷궤가 놓였어요.',
      links: ['byeoljeon', 'yunseul'],
    },
    {
      id: 'soban',
      name: '소반채',
      zone: 'east',
      x: 835,
      y: 600,
      kind: 'annex',
      w: 8.6,
      pos: '윤슬재 동쪽 · 수라간 옆',
      desc: '심청과 궁인들이 함께 밥과 간식을 먹는 곳입니다.',
      links: ['yunseul', 'suragan'],
    },
    {
      id: 'suragan',
      name: '수라간',
      zone: 'east',
      x: 940,
      y: 600,
      kind: 'annex',
      w: 8.6,
      steam: true,
      pos: '동쪽 맨 끝 · 소반채 옆',
      desc: '음식을 만들고 차리는 조리간. 따뜻한 김이 늘 피어 있습니다.',
      links: ['soban'],
    },
    {
      id: 'sanhodam',
      name: '산호담 모퉁이',
      zone: 'west',
      x: 140,
      y: 330,
      kind: 'wall',
      w: 12.4,
      pos: '큰길에서 잘 보이지 않는 궁궐 구석',
      desc: '큰길에서는 잘 보이지 않는 궁궐의 구석. 약과를 나눠 먹기 좋은 자리이고, 가까이 오는 발소리는 또렷이 들립니다.',
      links: ['sanho'],
    },
    {
      id: 'yeonmot',
      name: '연못',
      zone: 'west',
      x: 120,
      y: 595,
      kind: 'pond',
      w: 12.8,
      pos: '산호정원 남서쪽',
      desc: '산호정원 서쪽의 연못. 돌다리를 건너면 물빛정이 나옵니다.',
      links: ['sanho', 'mulbit'],
    },
    {
      id: 'mulbit',
      name: '물빛정',
      zone: 'west',
      x: 255,
      y: 690,
      kind: 'pavilion',
      w: 8.2,
      pos: '연못가 돌다리를 건넌 곳',
      desc: '연못가 돌다리를 건너 도착하는 정자. 낮잠을 자거나 차를 마시기 좋습니다.',
      links: ['yeonmot'],
    },
    {
      id: 'secret',
      name: '산호담 모퉁이 너머…?',
      zone: 'secret',
      x: 62,
      y: 250,
      kind: 'secret',
      w: 9,
      secret: true,
      pos: '산호담 모퉁이 너머…?',
      desc: '산호담 모퉁이를 지나면 큰길에서는 보이지 않는 무언가가 더 있다는 이야기. 그곳에 무엇이 있는지는 아무도 말해 주지 않아요.',
      links: ['sanhodam'],
    },
  ];

  const ROOM_MAP = Object.fromEntries(ROOMS.map((r) => [r.id, r]));
  const mapEl = $('#palaceMap');
  const mapEdges = $('#mapEdges');
  const roomPanel = $('#roomPanel');
  let activeRoom = null;

  /* ── 규모·성격별 궁궐 건물 도트 스프라이트 ── */

  const BLD_VB = {
    grand: [200, 150],
    hall: [160, 120],
    house: [120, 90],
    annex: [100, 70],
    gate: [140, 100],
    corridor: [240, 70],
    window: [90, 90],
    plaza: [180, 150],
    garden: [170, 120],
    swing: [150, 110],
    pond: [160, 110],
    pavilion: [110, 110],
    wall: [160, 110],
    secret: [110, 64],
  };

  function buildingSprite(r) {
    switch (r.kind) {
      case 'grand':
        return 'grand';
      case 'hall':
        return 'hall';
      case 'house':
        return r.special === 'moon' ? 'house-moon' : 'house';
      case 'annex':
        return r.steam ? 'annex-steam' : 'annex';
      case 'gate':
        return r.double ? 'gate-double' : 'gate';
      case 'corridor':
        return 'corridor';
      case 'window':
        return 'window';
      case 'plaza':
        return 'plaza';
      case 'garden':
        return 'garden';
      case 'swing':
        return 'swing';
      case 'pond':
        return 'pond';
      case 'pavilion':
        return 'pavilion';
      case 'wall':
        return 'wall';
      case 'secret':
        return 'secret';
      default:
        return 'house';
    }
  }

  /* 회랑 길(연결선) — 논리 해상도 1000×980 도트 캔버스에 계단식 점선으로 그린다 */
  function drawMapEdges() {
    if (!mapEdges || !mapEdges.getContext) return;
    const ctx = mapEdges.getContext('2d');
    const W = mapEdges.width,
      H = mapEdges.height;
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;
    const seen = new Set();
    ROOMS.forEach((r) => {
      (r.links || []).forEach((to) => {
        const key = [r.id, to].sort().join('|');
        if (seen.has(key)) return;
        seen.add(key);
        const t = ROOM_MAP[to];
        if (!t) return;
        const secret = !!(r.secret || t.secret);
        const x2 = Math.round(t.x),
          y2 = Math.round(t.y);
        let x0 = Math.round(r.x),
          y0 = Math.round(r.y);
        const pts = [];
        const dx = Math.abs(x2 - x0),
          dy = Math.abs(y2 - y0);
        const sx = x0 < x2 ? 1 : -1,
          sy = y0 < y2 ? 1 : -1;
        let err = dx - dy;
        for (;;) {
          pts.push([x0, y0]);
          if (x0 === x2 && y0 === y2) break;
          const e2 = 2 * err;
          if (e2 > -dy) {
            err -= dy;
            x0 += sx;
          }
          if (e2 < dx) {
            err += dx;
            y0 += sy;
          }
        }
        // 은은한 발광 도트층
        ctx.fillStyle = secret ? 'rgba(201,166,232,.10)' : 'rgba(111,214,184,.10)';
        for (const [x, y] of pts) ctx.fillRect(x - 2, y - 2, 5, 5);
        // 점선 그림자 (아래·오른쪽 한 격자)
        ctx.fillStyle = secret ? 'rgba(90,56,140,.55)' : 'rgba(86,62,24,.6)';
        pts.forEach(([x, y], i) => {
          if (secret ? i % 14 < 4 : i % 12 < 8) ctx.fillRect(x + 1, y + 2, 2, 2);
        });
        // 점선 본체 (2×2 도트)
        ctx.fillStyle = secret ? 'rgba(224,196,255,.92)' : 'rgba(244,214,140,.92)';
        pts.forEach(([x, y], i) => {
          if (secret ? i % 14 < 4 : i % 12 < 8) ctx.fillRect(x, y, 2, 2);
        });
        // 점선 위쪽 하이라이트 도트
        ctx.fillStyle = secret ? 'rgba(255,240,255,.92)' : 'rgba(255,247,218,.92)';
        pts.forEach(([x, y], i) => {
          if (secret ? i % 14 === 0 : i % 12 === 0) ctx.fillRect(x, y, 1, 1);
        });
      });
    });
  }

  function buildMap() {
    if (!mapEl || mapEl.dataset.built) return;
    mapEl.dataset.built = '1';

    drawMapEdges();

    // 방 버튼 — 규모·성격별 도트 스프라이트와 크기
    ROOMS.forEach((r) => {
      const vb = BLD_VB[r.kind] || BLD_VB.house;
      const w = r.w || 11;
      const h = +((w * vb[1]) / vb[0]).toFixed(2);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'room kind-' +
        r.kind +
        (r.special ? ' special-' + r.special : '') +
        ' zone-' +
        r.zone +
        (r.secret ? ' secret' : '');
      btn.style.setProperty('--x', r.x / 10 + '%');
      btn.style.setProperty('--y', r.y / 9.8 + '%');
      btn.style.setProperty('--w', w);
      btn.style.setProperty('--h', h);
      btn.dataset.room = r.id;
      btn.setAttribute('aria-controls', 'roomPanel');
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML =
        '<img class="bld" src="assets/dot/rooms/' +
        buildingSprite(r) +
        '.png" alt="" draggable="false">' +
        '<span class="room-label">' +
        r.name +
        '</span>';
      btn.setAttribute('aria-label', r.name + ' — ' + ZONE[r.zone].label);
      btn.addEventListener('click', () => selectRoom(r.id));
      mapEl.appendChild(btn);
    });
  }

  function selectRoom(id) {
    const r = ROOM_MAP[id];
    if (!r) return;
    activeRoom = id;
    const zone = ZONE[r.zone];

    $$('.room', mapEl).forEach((b) => {
      const on = b.dataset.room === id;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    roomPanel.style.setProperty('--zc', zone.color);
    const links = (r.links || [])
      .map((lid) => {
        const lr = ROOM_MAP[lid];
        if (!lr) return '';
        return '<button type="button" class="room-link" data-link="' + lr.id + '">' + lr.name + '</button>';
      })
      .join('');

    roomPanel.innerHTML =
      '<p class="room-zone">' +
      zone.label +
      '</p>' +
      '<h3 class="room-name">' +
      r.name +
      '</h3>' +
      '<p class="room-pos">' +
      r.pos +
      '</p>' +
      '<p class="room-desc">' +
      r.desc +
      '</p>' +
      (links ? '<div class="room-links"><span>이어짐</span>' + links + '</div>' : '');

    roomPanel.style.animation = 'none';
    void roomPanel.offsetWidth;
    roomPanel.style.animation = '';

    centerMapOnEnter();
    if (window.matchMedia('(max-width: 959px)').matches) {
      roomPanel.scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth', block: 'nearest' });
    }
  }

  roomPanel.addEventListener('click', (event) => {
    const link = event.target.closest('[data-link]');
    if (!link) return;
    selectRoom(link.dataset.link);
    roomPanel.tabIndex = -1;
    roomPanel.focus({ preventScroll: true });
  });
  buildMap();

  /* ───────────────────────── 5. 축제 · 명소 ───────────────────────── */

  const SEASONS = {
    spring: {
      label: '봄',
      hanja: '春',
      color: '#8fe3a8',
      items: [
        {
          date: '3월 3일',
          name: '새물맞이',
          tag: '치어 방류',
          desc: '치어를 방류하며 풍요를 비는 봄맞이 행사',
        },
        { date: '4월 12일', name: '산호꽃밤', tag: '산호꽃', desc: '산호가 꽃처럼 피어나는 밤의 등불 축제' },
        {
          date: '5월 5일',
          name: '아기해마 나들이',
          tag: '해초밭',
          desc: '어린 해마들과 해초밭을 걷는 봄 나들이',
        },
      ],
    },
    summer: {
      label: '여름',
      hanja: '夏',
      color: '#6fd6b8',
      items: [
        {
          date: '6월 8일',
          name: '가오리 물살타기',
          tag: '물살타기',
          desc: '가오리 떼의 물살타기를 보는 여름 축제',
        },
        { date: '7월 15일', name: '등해파리의 밤', tag: '밤 물길', desc: '등해파리 빛으로 밤 물길을 걷는 날' },
        { date: '8월 18일', name: '진주 여는 날', tag: '진주', desc: '한 해 가장 고운 진주를 여는 날' },
      ],
    },
    autumn: {
      label: '가을',
      hanja: '秋',
      color: '#e8c77a',
      items: [
        {
          date: '9월 9일',
          name: '고래 노래맞이',
          tag: '고래 노래',
          desc: '큰고래 노래를 들으며 가을을 맞는 날',
        },
        { date: '10월 20일', name: '개해절', tag: '건국일', desc: '일곱 물길을 이어 나라를 연 것을 기리는 날' },
        {
          date: '11월 11일',
          name: '잠류 무예제',
          tag: '물속 무예',
          desc: '수군과 젊은이가 물속 무예를 겨루는 날',
        },
      ],
    },
    winter: {
      label: '겨울',
      hanja: '冬',
      color: '#a9d4ff',
      items: [
        { date: '12월 15일', name: '온류 나눔제', tag: '나눔', desc: '곡식과 온기를 이웃에게 나누는 날' },
        { date: '1월 1일', name: '첫숨 올림', tag: '새해', desc: '새해 첫 맑은 물을 길어 올리는 의식' },
        {
          date: '2월 15일',
          name: '보름물 소라합주',
          tag: '소라합주',
          desc: '소라와 조개껍데기로 합주를 펼치는 날',
        },
      ],
    },
  };

  const SPOTS = [
    {
      id: 'haemun-square',
      cat: 'sight',
      glyph: '門',
      name: '이중 해문 너머 수중시장·거주구',
      short: '해문 밖 바다 마을',
      desc: '수중시장과 백성들의 거주지',
    },
    {
      id: 'pearl-litter',
      cat: 'sight',
      glyph: '珠',
      name: '공기 품은 진주가마와 유리통로',
      short: '물속을 지나는 길',
      desc: '진주가마와 유리통로로 이어진 물속 길',
    },
    {
      id: 'light-ring',
      cat: 'sight',
      glyph: '光',
      name: '유리돔 위 빛고리',
      short: '개해절의 빛',
      desc: '개해절 밤 유리돔 위에 걸리는 빛고리',
    },
    {
      id: 'seahorse-race',
      cat: 'play',
      glyph: '馬',
      name: '해마 경마',
      short: '해마 타고 물길 달리기',
      desc: '해마를 타고 달리는 경주',
    },
    {
      id: 'octopus-ball',
      cat: 'play',
      glyph: '球',
      name: '문어들의 문어축구',
      short: '여덟 다리 공 다루기',
      desc: '문어 여덟 다리로 공을 다루는 경기',
    },
    {
      id: 'ray-race',
      cat: 'play',
      glyph: '鳐',
      name: '가오리 경주',
      short: '물살 가르는 가오리 경주',
      desc: '가오리를 타고 물살을 가르는 경주',
    },
    {
      id: 'dolphin-singer',
      cat: 'play',
      glyph: '歌',
      name: '돌고래 수인 가수 공연',
      short: '물빛 무대 노래 공연',
      desc: '돌고래 수인 가수의 노래 공연',
    },
    {
      id: 'shell-theatre',
      cat: 'play',
      glyph: '劇',
      name: '조개극장 연극',
      short: '조개 모양 극장',
      desc: '조개 껍데기 극장에서 펼치는 연극',
    },
    {
      id: 'seaweed-puppet',
      cat: 'play',
      glyph: '戱',
      name: '해초인형극',
      short: '해초로 만든 인형극',
      desc: '해초 인형들이 등장하는 인형극',
    },
  ];

  const seasonTabs = $$('.season-tab');
  const seasonStage = $('#seasonStage');
  const spotTabs = $$('.spot-tab');
  const spotGrid = $('#spotGrid');

  function renderSeason(key) {
    const s = SEASONS[key];
    if (!s || !seasonStage) return;
    seasonTabs.forEach((t) => {
      const on = t.dataset.season === key;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    seasonStage.style.setProperty('--sc', s.color);
    seasonStage.innerHTML =
      '<div class="season-cards">' +
      s.items
        .map(
          (it, i) =>
            '<article class="fest-card" style="animation-delay:' +
            i * 0.08 +
            's">' +
            '<p class="fest-date">' +
            it.date +
            '</p>' +
            '<h4 class="fest-name">' +
            it.name +
            '</h4>' +
            '<span class="fest-tag">' +
            it.tag +
            '</span>' +
            '<p class="fest-desc">' +
            it.desc +
            '</p>' +
            '</article>',
        )
        .join('') +
      '</div>';
  }

  function renderSpots(cat) {
    if (!spotGrid) return;
    spotTabs.forEach((t) => {
      const on = t.dataset.cat === cat;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    spotGrid.innerHTML = SPOTS.filter((sp) => sp.cat === cat)
      .map(
        (sp) =>
          '<button type="button" class="spot-card" aria-expanded="false" data-spot="' +
          sp.id +
          '">' +
          '<span class="spot-top">' +
          '<span class="spot-glyph" aria-hidden="true">' +
          sp.glyph +
          '</span>' +
          '<span class="spot-titles"><span class="spot-name">' +
          sp.name +
          '</span><span class="spot-short">' +
          sp.short +
          '</span></span>' +
          '</span>' +
          '<span class="spot-desc" hidden>' +
          sp.desc +
          '</span>' +
          '</button>',
      )
      .join('');
    $$('.spot-card', spotGrid).forEach((card) => {
      card.addEventListener('click', () => {
        const wasOpen = card.getAttribute('aria-expanded') === 'true';
        $$('.spot-card', spotGrid).forEach((c) => {
          const on = c === card && !wasOpen;
          c.setAttribute('aria-expanded', on ? 'true' : 'false');
          const d = $('.spot-desc', c);
          if (d) d.hidden = !on;
        });
      });
    });
  }

  seasonTabs.forEach((t) => t.addEventListener('click', () => renderSeason(t.dataset.season)));
  spotTabs.forEach((t) => t.addEventListener('click', () => renderSpots(t.dataset.cat)));
  renderSeason('spring');
  renderSpots('sight');

  // 공통 탭 키보드 탐색과 선택 상태
  function bindTabs(tabs, panelId) {
    const panel = document.getElementById(panelId);
    panel.setAttribute('role', 'tabpanel');
    function sync(active) {
      tabs.forEach((tab) => (tab.tabIndex = tab === active ? 0 : -1));
      panel.setAttribute('aria-labelledby', active.id);
    }
    tabs.forEach((tab, index) => {
      tab.id = panelId + '-tab-' + index;
      tab.setAttribute('aria-controls', panelId);
      tab.addEventListener('click', () => sync(tab));
      tab.addEventListener('keydown', (event) => {
        const keys = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 };
        if (!Object.hasOwn(keys, event.key)) return;
        event.preventDefault();
        const next = tabs[(keys[event.key] + tabs.length) % tabs.length];
        next.focus();
        next.click();
      });
    });
    sync(tabs[0]);
  }
  bindTabs(charTabs, 'characterPanel');
  bindTabs(seasonTabs, 'seasonStage');
  bindTabs(spotTabs, 'spotGrid');

  /* ───────────────────────── 이미지 미리 불러오기 ───────────────────────── */

  window.addEventListener('load', () => {
    const srcs = SIM_STAGES.map((s) => s.img).concat([CHARS.ju.img, CHARS.bae.img]);
    srcs.forEach((src) => {
      const im = new Image();
      im.src = src;
    });
  });

  /* ───────────────────────── 시작 ───────────────────────── */

  const initial = (location.hash || '').replace('#', '');
  setScene(SCENES.includes(initial) ? initial : 'gate', { push: false });
  renderChar();
})();
