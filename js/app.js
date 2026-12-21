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
  const burstFns = [];
  (function initBubbles() {
    if (!bubbleCanvas || !bubbleCanvas.getContext) return;
    const ctx = bubbleCanvas.getContext('2d');
    const TAU = Math.PI * 2;
    let W = 0, H = 0, dpr = 1;
    let bubbles = [], motes = [];
    const rand = (a, b) => a + Math.random() * (b - a);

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
        life: 0
      };
    }
    function makeMote() {
      return {
        x: rand(0, W), y: rand(0, H),
        r: rand(0.7, 2.1),
        speed: rand(0.12, 0.5),
        phase: rand(0, TAU),
        alpha: rand(0.15, 0.55)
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
          baseX: x + rand(-26, 26)
        });
        if (r > 5) bubbles[bubbles.length - 1].speed *= 0.7;
      }
    }
    burstFns.push(burst);

    function draw() {
      ctx.clearRect(0, 0, W, H);

      // 발광 입자
      for (const m of motes) {
        if (!reduceMotion) {
          m.y -= m.speed;
          m.phase += 0.008;
          m.x += Math.sin(m.phase) * 0.25;
          if (m.y < -6) { m.y = H + 6; m.x = rand(0, W); }
        }
        ctx.beginPath();
        ctx.fillStyle = 'rgba(150,235,230,' + (m.alpha * 0.18).toFixed(3) + ')';
        ctx.arc(m.x, m.y, m.r * 3.2, 0, TAU);
        ctx.fill();
        ctx.beginPath();
        ctx.fillStyle = 'rgba(225,250,246,' + m.alpha.toFixed(3) + ')';
        ctx.arc(m.x, m.y, m.r, 0, TAU);
        ctx.fill();
      }

      // 물방울
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        if (!reduceMotion) {
          b.y -= b.speed;
          b.phase += b.phaseSpeed;
          if (b.life > 0) {
            b.life -= 1;
            b.x += Math.sin(b.phase) * 0.9;
            if (b.life <= 0) { bubbles.splice(i, 1); continue; }
          }
        }
        const drawX = b.x + Math.sin(b.phase) * b.wob * (reduceMotion ? 0 : 0.35);
        if (b.y < -b.r - 20) {
          if (b.life > 0) { bubbles.splice(i, 1); continue; }
          Object.assign(b, makeBubble(false));
        }
        if (b.x < -40) b.x = W + 40;
        if (b.x > W + 40) b.x = -40;

        // 몸통
        const grad = ctx.createRadialGradient(drawX - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.1, drawX, b.y, b.r);
        grad.addColorStop(0, 'rgba(230,252,250,' + (b.alpha * 0.38).toFixed(3) + ')');
        grad.addColorStop(0.55, 'rgba(143,231,225,' + (b.alpha * 0.1).toFixed(3) + ')');
        grad.addColorStop(1, 'rgba(143,231,225,' + (b.alpha * 0.03).toFixed(3) + ')');
        ctx.beginPath();
        ctx.arc(drawX, b.y, b.r, 0, TAU);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(190,243,238,' + (b.alpha * 0.55).toFixed(3) + ')';
        ctx.stroke();
        // 하이라이트
        ctx.beginPath();
        ctx.fillStyle = 'rgba(255,255,255,' + (b.alpha * 0.7).toFixed(3) + ')';
        ctx.arc(drawX - b.r * 0.34, b.y - b.r * 0.34, Math.max(0.6, b.r * 0.2), 0, TAU);
        ctx.fill();
      }

      if (!reduceMotion) requestAnimationFrame(draw);
    }

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    });
    resize();
    draw();

    window.addEventListener('pointerdown', (e) => {
      if (reduceMotion) return;
      burst(e.clientX, e.clientY, 4);
    }, { passive: true });
  })();

  function bigBurst(x, y, n) {
    burstFns.forEach(fn => fn(x, y, n));
  }

  /* ───────────────────────── 장면 전환 & 해시 라우팅 ───────────────────────── */

  const dockButtons = $$('#dock button');
  let currentScene = null;

  function updateDock(name) {
    dockButtons.forEach(btn => {
      const active = btn.dataset.go === name;
      btn.classList.toggle('active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  function centerMapOnEnter() {
    const scroller = $('#mapScroll');
    if (!scroller) return;
    if (window.innerWidth < 960) {
      requestAnimationFrame(() => {
        scroller.scrollLeft = Math.max(0, (scroller.scrollWidth - scroller.clientWidth) / 2);
      });
    } else {
      scroller.scrollLeft = 0;
    }
  }

  function setScene(name, opts) {
    opts = opts || {};
    if (!SCENES.includes(name)) name = 'gate';
    if (name === currentScene) return;
    const prev = currentScene;
    currentScene = name;

    $$('.scene').forEach(sec => sec.classList.remove('active'));
    const el = $('#scene-' + name);
    if (el) el.classList.add('active');
    document.body.dataset.scene = name;
    window.scrollTo(0, 0);
    updateDock(name);

    if (prev === 'gate' || name !== 'gate') {
      document.body.classList.remove('gate-opening');
      const gb = $('#gateBtn');
      if (gb) gb.disabled = false;
    }
    if (opts.push && location.hash !== '#' + name) {
      try { history.pushState(null, '', '#' + name); }
      catch (err) { location.hash = name; }
    }
    if (name === 'palace') centerMapOnEnter();
  }

  // 해문 열림 — 거대한 두 문짝이 좌우로 열리며 뒤편 허브가 드러난다
  const gateBtn = $('#gateBtn');
  const gateWrap = $('.gate-wrap');
  const gateHub = $('#scene-hub');
  let gateBusy = false;

  function openGate() {
    if (gateBusy || document.body.classList.contains('gate-opening')) return;
    gateBusy = true;
    if (gateBtn) gateBtn.disabled = true;
    document.body.classList.add('gate-opening');
    if (gateHub) gateHub.classList.add('active'); // 문 뒤편의 수중궁전 허브
    bigBurst(window.innerWidth / 2, window.innerHeight * 0.5, 44);
    const delay = reduceMotion ? 250 : 1650;
    setTimeout(() => {
      gateBusy = false;
      document.body.classList.remove('gate-opening');
      if (gateBtn) gateBtn.disabled = false;
      if (gateHub) gateHub.classList.remove('active');
      setScene('hub', { push: true });
    }, delay);
  }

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

  /* ───────────────────────── 2. 세계관 ───────────────────────── */

  const WORLDS = {
    pado: {
      name: '파도 왕국',
      badge: '동쪽 바다 아래',
      color: '#7fe0c4',
      paras: [
        '동쪽 바다 밑의 강국. 산호 기둥과 진주, 유리벽으로 지은 마법의 수중궁전이 자리해요. 궁전은 스스로 공기와 물의 무게를 지켜 내지요. 유리벽 너머로는 물고기 떼와 거대한 바다 생물이 오갑니다.',
        '진주와 산호, 해초와 광물, 조선과 수군, 무역이 발달했어요. 인간과 바다 수인이 함께 살며, 육지의 곡식과 약재를 들여옵니다.'
      ],
      tags: ['인간 · 바다 수인', '수중궁전', '조선과 수군', '진주와 산호']
    },
    feather: {
      name: '깃털',
      badge: '동쪽의 하늘',
      color: '#a9d4ff',
      paras: [
        '동쪽에 자리한 인간과 새 수인의 무역국. 날아서 정찰하고 전령을 보내는 데 능하며, 비단과 약재를 다루지요.',
        '멸망하기 전의 흰털과는 오랜 친구 나라였다고 전해집니다.'
      ],
      tags: ['인간 · 새 수인', '비단과 약재', '하늘의 전령']
    },
    fang: {
      name: '송곳니',
      badge: '서쪽의 군사 강국',
      color: '#f0a486',
      paras: [
        '서쪽에 자리한 인간과 육식 수인의 군사 강국. 광물과 기병, 보병이 강하고 통상과 외교로 힘을 뻗어 나갑니다.',
        '지금은 파도 왕국과 팽팽한 긴장을 이어 가고 있어요.'
      ],
      tags: ['인간 · 육식 수인', '기병과 광물', '파도와 긴장']
    },
    white: {
      name: '흰털',
      badge: '사라진 나라',
      color: '#f1ead9',
      paras: [
        '두 나라 사이에 있던 인간과 초식 수인의 농경 국가. 한옥과 기와 궁궐, 논밭과 목공이 발달했어요.',
        '그러나 지금은 — 사라졌습니다. 그 이름만이 이야기 속에 남아 있어요.'
      ],
      tags: ['사라진 나라', '한옥과 논밭', '인간 · 초식 수인']
    }
  };

  const worldDetail = $('#worldDetail');
  const worldOrbs = $$('.world-orb');
  let openWorld = null;

  function renderWorld(id) {
    openWorld = (openWorld === id) ? null : id;
    worldOrbs.forEach(btn => {
      const on = btn.dataset.world === openWorld;
      btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    if (!openWorld) {
      worldDetail.innerHTML = '<p class="wd-empty">진주를 눌러 나라 이야기를 펼쳐 보세요.</p>';
      return;
    }
    const w = WORLDS[openWorld];
    worldDetail.style.setProperty('--oc', w.color);
    worldDetail.innerHTML =
      '<div class="wd-head"><span class="wd-badge">' + w.badge + '</span></div>' +
      '<h3>' + w.name + '</h3>' +
      w.paras.map(p => '<p class="wd-text">' + p + '</p>').join('') +
      '<div class="wd-tags">' + w.tags.map(t => '<span>' + t + '</span>').join('') + '</div>';
    // 재등장 애니메이션
    worldDetail.style.animation = 'none';
    void worldDetail.offsetWidth;
    worldDetail.style.animation = '';
  }

  worldOrbs.forEach(btn => {
    btn.addEventListener('click', () => renderWorld(btn.dataset.world));
  });

  /* ───────────────────────── 3. 인물 ───────────────────────── */

  const SIM_STAGES = [
    {
      label: '영아기', sub: '생후 10개월 무렵',
      img: 'assets/simcheong-infant.png',
      alt: '어른의 손바닥 위에 앉아 환하게 웃는 아기 토끼 수인 심청',
      chips: ['생후 10개월 무렵', '은발 · 군청빛 눈', '호기심 많음'],
      look: '은빛 머리카락 끝이 점점 검게 물들고, 길고 복슬한 은빛 토끼 귀와 까만 끝의 솜꼬리가 보여요. 눈처럼 흰 살결에 발그레한 뺨, 크고 맑은 군청색 눈동자와 길다란 속눈썹. 웃을 때 보이는 작은 앞니가 위아래로 하나씩 있어요.',
      heart: '호기심이 많고 천진난만해요. 좋아하는 사람에게는 두 팔을 벌려 아낌없이 애정을 표현하지요. 포근한 품과 햇살, 그림, 작은 생물을 좋아하고 낯선 곳과 큰 소리에는 놀라기도 해요.'
    },
    {
      label: '유아기', sub: '만 1~5세 무렵',
      img: 'assets/simcheong-toddler.png',
      alt: '두 주먹을 볼에 대고 환하게 웃는 유아기 심청',
      chips: ['만 1~5세 무렵', '남색 한복', '장난기 한 뼘'],
      look: '머리카락이 한결 길어져 양쪽 끝을 남색 끈으로 묶었어요. 깃과 소매에 은은한 무늬가 들어간 남색 한복이 잘 어울리고, 커다란 군청빛 눈과 길게 늘어진 토끼 귀는 그대로예요.',
      heart: '아장아장 걷고 말을 배우며 세상이 넓어지는 시기. 귀를 만지며 장난을 치거나 비눗방울을 불며 노는 것을 좋아해요. 웃음이 많아졌지만, 마음에 안 들면 입을 삐죽이고 고개를 젓는 고집도 한 뼘 자랐답니다.'
    },
    {
      label: '소년기', sub: '만 6~12세 무렵',
      img: 'assets/simcheong-boy.png',
      alt: '궁궐에서 두 손을 모으고 서 있는 소년기 심청',
      chips: ['만 6~12세 무렵', '남색 도포', '옳고 그름을 따짐'],
      look: '이목구비가 또렷해지고, 흰 속옷 위에 짙은 남색 도포를 곱게 입어요. 길어진 토끼 귀와 양갈래로 묶은 은발, 까맣게 물든 귀 끝이 인상적이지요.',
      heart: '옳고 그름을 따지기 시작하고, 호기심이 많은 만큼 장난도 늘었어요. 서운하면 팔짱을 끼고 시무룩해지지만 금세 풀리고, 글과 그림, 작은 물고기와 해마를 오래 들여다보는 아이로 자랐어요.'
    },
    {
      label: '청소년기', sub: '만 13~17세 무렵',
      img: 'assets/simcheong-teen.png',
      alt: '흰 한복을 입고 단정하게 서 있는 청소년기 심청',
      chips: ['만 13~17세 무렵', '흰 한복', '대금 · 활쏘기'],
      look: '어른의 키에 가까워지고, 흰 한복을 단정하게 차려입어요. 은빛 장발과 길게 뻗은 토끼 귀, 맑은 군청빛 눈빛이 한결 깊어졌지요.',
      heart: '자기 것을 스스로 정하려 하고, 마음을 나눌 친구를 가려요. 마음을 숨기려 애쓰지만, 대금을 불거나 활시위를 당길 때는 누구보다 진지한 얼굴이랍니다.'
    },
    {
      label: '청년기', sub: '성인이 된 뒤',
      img: 'assets/simcheong-adult.png',
      alt: '두 손을 모으고 부드럽게 미소 짓는 청년기 심청',
      chips: ['성인이 된 뒤', '차분한 미소', '다정하고 신중함'],
      look: '어깨까지 흐르는 은빛 머리와 검은 끝의 귀, 남색과 흰빛이 어우러진 성인 도포. 눈매는 차분하고, 웃을 때의 미소는 한결 부드러워요.',
      heart: '예의가 바르고 다정하며, 한번 마음을 준 사람에게는 오래 곁을 지켜요. 책임을 무겁게 여기고 결정을 내릴 때 신중하지만, 손끝에 옥구슬을 올리고 빛에 비춰 보는 다정한 면도 그대로랍니다.'
    }
  ];

  const CHARS = {
    sim: {
      name: '심청', role: '토끼 수인', kind: 'sim'
    },
    ju: {
      name: '주자헌', role: '수달 수인 · 궁중 신하', kind: 'ju',
      img: 'assets/jujaheon.png',
      alt: '둥근 안경을 고쳐 쓰고 미소 짓는 수달 수인 주자헌의 전신',
      chips: ['25세', '182cm', '가는 동그란 안경'],
      look: '연갈색 머리와 눈, 가느다란 눈매에 가는 둥근 안경이 잘 어울려요. 작고 둥근 수달 귀와 길고 매끈한 꼬리, 단정한 군청색 관복을 차려입지요.',
      heart: '능글맞고 사교적이며 눈치가 빨라요. 분위기를 바꾸는 데 능하고, 농담 섞인 다정한 말투로 상대를 편안하게 만들지요. 먹고 마시고 노는 것과 낮잠을 좋아하고, 상대가 원하는 말과 꼭 필요한 말을 구분해서 전하는 유능한 신하예요.',
      quote: '“도련님, 약과가 발이 달려 도망이라도 갔습니까?”',
      quoteCite: '— 주자헌의 말버릇'
    },
    bae: {
      name: '배석교', role: '거북이 수인 · 파도 왕국 장군', kind: 'bae',
      img: 'assets/baeseokgyo.png',
      alt: '초록 두건과 무복을 갖춰 입은 거북이 수인 배석교',
      chips: ['42세', '198cm', '초록 두건 · 붉은 어깨 장식'],
      look: '두툼한 골격과 굵은 근육, 구릿빛 피부. 검은 초록빛 머리와 짙은 눈썹, 수염 자국이 남아 있어요. 짧고 단단한 꼬리는 바닥에 닿을 뿐 감기지 않고, 붉은 어깨 장식이 달린 군청색 무복을 입지요.',
      heart: '과묵하고 표현이 서툴지만 책임감이 누구보다 깊어요. 군무와 훈련에서는 빈틈없이 엄정하고, 말보다 행동으로 보여 주지요. 마음을 표현하는 자리에서는 한 박자 늦고 서툴지만, 그만큼 진심이 묵직해요.',
      quote: '“소장이 하겠습니다. 물러서십시오.”',
      quoteCite: '— 배석교의 말버릇'
    }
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
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    b.dataset.stage = String(i);
    b.textContent = st.label;
    stageRail.appendChild(b);
  });
  const stagePills = $$('.stage-pill', stageRail);

  function swapImage(src, alt) {
    const token = ++imgToken;
    charImg.classList.add('swap');
    setTimeout(() => {
      if (token !== imgToken) return;
      charImg.src = src;
      charImg.alt = alt;
      const reveal = () => {
        if (token !== imgToken) return;
        requestAnimationFrame(() => requestAnimationFrame(() => charImg.classList.remove('swap')));
      };
      if (charImg.complete) reveal();
      else {
        charImg.onload = () => { charImg.onload = null; reveal(); };
        charImg.onerror = () => { charImg.onerror = null; reveal(); };
      }
    }, 110);
  }

  function renderChar(animate) {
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

    if (animate && charImg.getAttribute('src') !== data.img) swapImage(data.img, data.alt);
    else { charImg.src = data.img; charImg.alt = data.alt; }

    charChips.innerHTML = data.chips.map(t => '<span class="chip">' + t + '</span>').join('');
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
        p.setAttribute('aria-selected', on ? 'true' : 'false');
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

  charTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const next = tab.dataset.char;
      if (next === curChar) return;
      curChar = next;
      charTabs.forEach(t => {
        const on = t === tab;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      renderChar(true);
      // 인물 바뀌면 정보 패널 살짝 등장
      const info = $('#charInfo');
      info.style.animation = 'none';
      void info.offsetWidth;
      info.style.animation = 'detailIn .4s ease both';
    });
  });

  stagePills.forEach(p => {
    p.addEventListener('click', () => {
      const idx = Number(p.dataset.stage);
      if (idx === curStage) return;
      curStage = idx;
      renderChar(true);
    });
  });

  function stepStage(dir) {
    if (curChar !== 'sim') return;
    curStage = (curStage + dir + SIM_STAGES.length) % SIM_STAGES.length;
    renderChar(true);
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
    secret: { label: '이름 없는 자리', color: '#d9b3ff' }
  };

  const ROOMS = [
    {
      id: 'haemun', name: '이중 해문', zone: 'center', x: 500, y: 920, kind: 'gate', w: 16.8, double: true,
      pos: '궁전의 맨 남쪽 · 바깥 바다와 맞닿은 곳',
      desc: '바깥 바다와 궁궐을 가르는 두 겹의 해문. 문 밖으로는 수중 시장과 거주구가 펼쳐지고, 이 두 문을 지나야 궁 안으로 들 수 있어요.',
      links: ['jeongjeon']
    },
    {
      id: 'jeongjeon', name: '정전', zone: 'center', x: 500, y: 760, kind: 'grand', w: 19.6,
      pos: '중앙 축 · 외전 한가운데',
      desc: '조회와 포상이 열리는 궁의 으뜸 건물. 궁중의 큰 의식이 열리고, 공이 있는 이들에게 상을 내리는 자리입니다.',
      links: ['haemun', 'jungmun', 'suguncheong', 'naeuiwon']
    },
    {
      id: 'jungmun', name: '중문', zone: 'center', x: 500, y: 620, kind: 'gate', w: 10.4,
      pos: '진주마당 남쪽 · 정전 북쪽',
      desc: '궁 안으로 드는 이를 확인하는 문. 출입하는 사람의 이름과 용건을 여기서 살핍니다.',
      links: ['jeongjeon', 'jinju']
    },
    {
      id: 'jinju', name: '진주마당', zone: 'center', x: 500, y: 480, kind: 'plaza', w: 17.4,
      pos: '중앙 축 한가운데 · 동서 길이 만나는 곳',
      desc: '놀이와 행사가 열리는 넓은 마당. 아이들의 웃음소리와 발소리가 가장 자주 들리는 곳이에요.',
      links: ['jungmun', 'byeoljeon', 'sanho', 'yunseul']
    },
    {
      id: 'byeoljeon', name: '별전', zone: 'center', x: 500, y: 340, kind: 'hall', w: 14,
      pos: '진주마당 북쪽 · 내전문 남쪽',
      desc: '내전문 밖에서 보고하고 손님을 맞으며 아이를 돌보는 곳. 안쪽 내전은 왕족만 들어갈 수 있어, 이야기를 주고받는 자리는 대개 이 별전입니다.',
      links: ['jinju', 'naejeonmun', 'daltokki']
    },
    {
      id: 'naejeonmun', name: '내전문', zone: 'center', x: 500, y: 225, kind: 'gate', w: 9.2,
      pos: '별전 북쪽 · 내전으로 드는 문',
      desc: '내전으로 드는 문. 이 문 안쪽은 파도 왕국의 왕족만 들어갈 수 있습니다.',
      links: ['byeoljeon', 'chimjeon']
    },
    {
      id: 'chimjeon', name: '침전', zone: 'inner', x: 500, y: 115, kind: 'grand', w: 19,
      pos: '내전 한가운데 · 어서재와 수라헌 사이',
      desc: '황제의 잠자리. 내전의 한가운데에 자리하고, 서쪽 어서재와 동쪽 수라헌과 길로 이어져 있습니다.',
      links: ['naejeonmun', 'eoseojae', 'suraheon']
    },
    {
      id: 'eoseojae', name: '어서재', zone: 'inner', x: 330, y: 115, kind: 'house', w: 11,
      pos: '내전 서쪽 · 침전 서쪽',
      desc: '장계와 해도, 글과 그림을 다루는 작업실. 바다 지도와 문서가 조용히 쌓여 있는 곳입니다.',
      links: ['chimjeon']
    },
    {
      id: 'suraheon', name: '수라헌', zone: 'inner', x: 670, y: 115, kind: 'house', w: 11,
      pos: '내전 동쪽 · 침전 동쪽',
      desc: '황제가 식사하고 차를 마시는 곳. 음식은 문 밖에서 전달받습니다.',
      links: ['chimjeon']
    },
    {
      id: 'hyeonmujae', name: '현무재', zone: 'outer', x: 160, y: 760, kind: 'house', w: 10.4,
      pos: '외전 맨 서쪽 · 수군청 옆',
      desc: '장군 배석교의 숙소. 정전 서쪽, 수군청 옆에 자리하고 있습니다.',
      links: ['suguncheong']
    },
    {
      id: 'suguncheong', name: '수군청', zone: 'outer', x: 330, y: 760, kind: 'hall', w: 12.6,
      pos: '외전 서쪽 · 정전 서쪽',
      desc: '군무를 보고 숙직이 서는 곳. 장교들의 짧은 발걸음이 하루 종일 오가는 곳이에요.',
      links: ['hyeonmujae', 'jeongjeon']
    },
    {
      id: 'naeuiwon', name: '내의원', zone: 'outer', x: 670, y: 760, kind: 'house', w: 11,
      pos: '외전 동쪽 · 정전 동쪽',
      desc: '궁중의 진찰과 약을 맡는 곳. 약초 냄새가 은은히 배어 있습니다.',
      links: ['jeongjeon', 'yeongbingwan']
    },
    {
      id: 'yeongbingwan', name: '영빈관', zone: 'outer', x: 840, y: 760, kind: 'hall', w: 15,
      pos: '외전 맨 동쪽 · 내의원 옆',
      desc: '다른 나라에서 온 사신이 머무는 곳. 손님을 맞이하는 자리가 마련되어 있습니다.',
      links: ['naeuiwon']
    },
    {
      id: 'geune', name: '그네마당', zone: 'road', x: 140, y: 480, kind: 'swing', w: 12.4,
      pos: '동서 길 맨 서쪽 · 산호정원 서쪽',
      desc: '모래밭과 나무 그네가 있는 놀이터. 아이들이 가장 좋아하는 길목입니다.',
      links: ['sanho']
    },
    {
      id: 'sanho', name: '산호정원', zone: 'road', x: 320, y: 480, kind: 'garden', w: 13.6,
      pos: '동서 길 서쪽 · 진주마당 서쪽',
      desc: '산책하기 좋은 산호 정원. 동서 길의 한가운데이면서, 남서쪽의 연못과 북서쪽의 산호담 모퉁이로도 이어집니다.',
      links: ['geune', 'jinju', 'sanhodam', 'yeonmot']
    },
    {
      id: 'yunseul', name: '윤슬재', zone: 'road', x: 680, y: 480, kind: 'house', w: 11,
      pos: '동서 길 동쪽 · 진주마당 동쪽',
      desc: '주자헌의 숙소. 진주마당 동쪽, 유리회랑으로 가는 길목에 있습니다.',
      links: ['jinju', 'yuri', 'daltokki', 'soban']
    },
    {
      id: 'yuri', name: '유리회랑', zone: 'road', x: 815, y: 480, kind: 'corridor', w: 14.4,
      pos: '동서 길 동쪽 · 윤슬재 동쪽',
      desc: '긴 걸상을 두고 고래가 헤엄치는 것을 바라보는 유리 복도. 물빛이 바닥에 일렁입니다.',
      links: ['yunseul', 'baewung']
    },
    {
      id: 'baewung', name: '배웅창', zone: 'road', x: 938, y: 480, kind: 'window', w: 7.4,
      pos: '유리회랑의 끝',
      desc: '유리회랑 끝에서 편지 상자가 보이는 구간. 달마다 상자가 떠오르는 것을 이곳에서 끝까지 배웅합니다.',
      links: ['yuri']
    },
    {
      id: 'daltokki', name: '달토끼방', zone: 'east', x: 695, y: 340, kind: 'house', w: 11.4, special: 'moon',
      pos: '별전 동쪽 · 윤슬재 위쪽',
      desc: '심청이 머무는 방. 낮은 요와 따뜻한 물로 씻는 자리, 물고기가 보이는 낮은 창이 있습니다. 자라면서 책상과 옷궤가 놓였어요.',
      links: ['byeoljeon', 'yunseul']
    },
    {
      id: 'soban', name: '소반채', zone: 'east', x: 835, y: 600, kind: 'annex', w: 8.6,
      pos: '윤슬재 동쪽 · 수라간 옆',
      desc: '심청과 궁인들이 함께 밥과 간식을 먹는 곳입니다.',
      links: ['yunseul', 'suragan']
    },
    {
      id: 'suragan', name: '수라간', zone: 'east', x: 940, y: 600, kind: 'annex', w: 8.6, steam: true,
      pos: '동쪽 맨 끝 · 소반채 옆',
      desc: '음식을 만들고 차리는 조리간. 따뜻한 김이 늘 피어 있습니다.',
      links: ['soban']
    },
    {
      id: 'sanhodam', name: '산호담 모퉁이', zone: 'west', x: 140, y: 330, kind: 'wall', w: 12.4,
      pos: '큰길에서 잘 보이지 않는 궁궐 구석',
      desc: '큰길에서는 잘 보이지 않는 궁궐의 구석. 약과를 나눠 먹기 좋은 자리이고, 가까이 오는 발소리는 또렷이 들립니다.',
      links: ['sanho']
    },
    {
      id: 'yeonmot', name: '연못', zone: 'west', x: 120, y: 595, kind: 'pond', w: 12.8,
      pos: '산호정원 남서쪽',
      desc: '산호정원 서쪽의 연못. 돌다리를 건너면 물빛정이 나옵니다.',
      links: ['sanho', 'mulbit']
    },
    {
      id: 'mulbit', name: '물빛정', zone: 'west', x: 255, y: 690, kind: 'pavilion', w: 8.2,
      pos: '연못가 돌다리를 건넌 곳',
      desc: '연못가 돌다리를 건너 도착하는 정자. 낮잠을 자거나 차를 마시기 좋습니다.',
      links: ['yeonmot']
    },
    {
      id: 'secret', name: '산호담 모퉁이 너머…?', zone: 'secret', x: 62, y: 250, kind: 'secret', w: 9, secret: true,
      pos: '산호담 모퉁이 너머…?',
      desc: '산호담 모퉁이를 지나면 큰길에서는 보이지 않는 무언가가 더 있다는 이야기. 그곳에 무엇이 있는지는 아무도 말해 주지 않아요.',
      links: ['sanhodam']
    }
  ];

  const ROOM_MAP = Object.fromEntries(ROOMS.map(r => [r.id, r]));
  const mapEl = $('#palaceMap');
  const mapEdges = $('#mapEdges');
  const roomPanel = $('#roomPanel');
  const SVG_NS = 'http://www.w3.org/2000/svg';
  let activeRoom = null;

  /* ── 규모·성격별 궁궐 건물 그림 (SVG) ── */

  const BLD_VB = {
    grand: [200, 150], hall: [160, 120], house: [120, 90], annex: [100, 70], gate: [140, 100],
    corridor: [240, 70], window: [90, 90], plaza: [180, 150], garden: [170, 120], swing: [150, 110],
    pond: [160, 110], pavilion: [110, 110], wall: [160, 110], secret: [110, 64]
  };

  function tileLines(n, xt0, xt1, xb0, xb1, yt, yb, ctrl) {
    let s = '';
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const xt = xt0 + (xt1 - xt0) * t;
      const xb = xb0 + (xb1 - xb0) * t;
      const cx = xt + ctrl * (xb - xt);
      const cy = yt + 0.5 * (yb - yt);
      s += '<path d="M' + xt.toFixed(1) + ' ' + (yt - 5).toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + xb.toFixed(1) + ' ' + (yb + 3).toFixed(1) + '"/>';
    }
    return s;
  }
  function eaveDots(n, x0, x1, yFn, r) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * (i / (n - 1));
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + yFn(x).toFixed(1) + '" r="' + r + '"/>';
    }
    return s;
  }
  function roofGrads(u, silver) {
    const a = silver ? ['#86acd9', '#315e8a', '#142c4a'] : ['#2f8398', '#134d63', '#062436'];
    const g = silver ? ['#f6faff', '#c9d8ef', '#8296b6'] : ['#fbecc0', '#dcb36a', '#8d6a2e'];
    return '<linearGradient id="' + u + 'r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a[0] + '"/><stop offset=".5" stop-color="' + a[1] + '"/><stop offset="1" stop-color="' + a[2] + '"/></linearGradient>' +
      '<linearGradient id="' + u + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + g[0] + '"/><stop offset=".55" stop-color="' + g[1] + '"/><stop offset="1" stop-color="' + g[2] + '"/></linearGradient>' +
      '<linearGradient id="' + u + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (silver ? '#3a6491' : '#1a6379') + '"/><stop offset="1" stop-color="' + (silver ? '#162f4d' : '#082a3c') + '"/></linearGradient>' +
      '<linearGradient id="' + u + 'd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + (silver ? '#dfe9f8' : '#e9c06c') + '"/><stop offset=".5" stop-color="' + (silver ? '#a9bddb' : '#c9963f') + '"/><stop offset="1" stop-color="' + (silver ? '#6e83a5' : '#8a5f22') + '"/></linearGradient>';
  }
  function dancheong(x, y, w, h) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#17645d" stroke="#c9a15a" stroke-width=".8"/>' +
      '<path d="M' + x + ' ' + (y + h * 0.4).toFixed(1) + ' H' + (x + w) + '" stroke="#e8c77a" stroke-width="' + (h * 0.36).toFixed(1) + '" stroke-dasharray="3 4" opacity=".85"/>' +
      '<path d="M' + x + ' ' + (y + h * 0.4).toFixed(1) + ' H' + (x + w) + '" stroke="#a33a2a" stroke-width="' + (h * 0.36).toFixed(1) + '" stroke-dasharray="3 4" stroke-dashoffset="3.5" opacity=".85"/>';
  }

  function bldGrand(u) {
    const roofP = 'M4 90 C 24 74 46 58 64 46 L 136 46 C 154 58 176 74 196 90 C 160 84 122 82 100 82 C 78 82 40 84 4 90 Z';
    const roofU = 'M48 46 C 60 36 70 28 80 24 L 120 24 C 130 28 140 36 152 46 C 130 52 116 54 100 54 C 84 54 70 52 48 46 Z';
    const eaveLow = x => 82 + 8 * Math.pow((x - 100) / 96, 2);
    const eaveUp = x => 50 + 4 * Math.pow((x - 100) / 52, 2);
    let s = '<svg class="bld" viewBox="0 0 200 150" focusable="false" aria-hidden="true"><defs>' + roofGrads(u, false);
    s += '<clipPath id="' + u + 'c1"><path d="' + roofP + '"/></clipPath><clipPath id="' + u + 'c2"><path d="' + roofU + '"/></clipPath></defs>';
    s += '<ellipse cx="100" cy="140" rx="96" ry="9" fill="var(--zc)" opacity=".14"/>';
    // platform & steps
    s += '<rect x="8" y="128" width="184" height="16" rx="2" fill="#12394c" stroke="#c9a15a" stroke-width="1"/>';
    s += '<path d="M8 128 H192" stroke="#f0d794" stroke-width="1.4" opacity=".85"/>';
    s += '<path d="M86 128 h28 v16 h-28 z" fill="#1d4e64" stroke="#c9a15a" stroke-width=".8"/>';
    s += '<path d="M86 134 h28 M86 139.5 h28" stroke="#c9a15a" stroke-width=".8" opacity=".7"/>';
    // body
    s += '<rect x="30" y="88" width="140" height="42" fill="url(#' + u + 'b)" stroke="#c9a15a" stroke-width="1"/>';
    for (const x of [34, 57, 80, 103, 126, 149]) s += '<rect x="' + x + '" y="88" width="5" height="42" fill="url(#' + u + 'd)" stroke="#5c431c" stroke-width=".6"/>';
    for (const x of [43, 66, 89, 112, 135]) {
      s += '<rect x="' + x + '" y="97" width="16" height="25" fill="#06202f" stroke="#e8c77a" stroke-width=".9"/>';
      s += '<path d="M' + (x + 8) + ' 97 V122 M' + x + ' 106 H' + (x + 16) + ' M' + x + ' 113.5 H' + (x + 16) + '" stroke="#e8c77a" stroke-width=".55" opacity=".8"/>';
    }
    // dancheong
    s += dancheong(26, 82, 148, 9);
    // lower roof
    s += '<g clip-path="url(#' + u + 'c1)"><rect x="0" y="40" width="200" height="60" fill="url(#' + u + 'r)"/>';
    s += '<g fill="none" stroke="#3b93a8" stroke-width="1.1" stroke-linecap="round" opacity=".9">' + tileLines(12, 64, 136, 12, 188, 46, 86, .62) + '</g>';
    s += '<rect x="0" y="40" width="200" height="60" fill="#021019" opacity=".12"/></g>';
    s += '<path d="' + roofP + '" fill="none" stroke="#e8c77a" stroke-width="1.6" stroke-linejoin="round"/>';
    s += '<path d="M4 90 C 40 84 78 82 100 82 C 122 82 160 84 196 90" fill="none" stroke="url(#' + u + 'g)" stroke-width="2.6" stroke-linecap="round"/>';
    s += '<g fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".5">' + eaveDots(9, 16, 184, x => eaveLow(x) - 1, 2.5) + '</g>';
    // upper roof
    s += '<g clip-path="url(#' + u + 'c2)"><rect x="40" y="20" width="120" height="40" fill="url(#' + u + 'r)"/>';
    s += '<g fill="none" stroke="#3b93a8" stroke-width=".9" stroke-linecap="round" opacity=".9">' + tileLines(8, 80, 120, 56, 144, 24, 50, .6) + '</g></g>';
    s += '<path d="' + roofU + '" fill="none" stroke="#e8c77a" stroke-width="1.3" stroke-linejoin="round"/>';
    s += '<path d="M48 46 C 70 52 84 54 100 54 C 116 54 130 52 152 46" fill="none" stroke="url(#' + u + 'g)" stroke-width="2.2" stroke-linecap="round"/>';
    s += '<g fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".4">' + eaveDots(6, 60, 140, x => eaveUp(x) - 1, 1.9) + '</g>';
    // ridge & chimi
    s += '<rect x="76" y="18" width="48" height="9" rx="3" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".8"/>';
    s += '<path d="M76 27 C 68 25 62 20 59 12 C 67 16 73 18 80 19 Z" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".6"/>';
    s += '<path d="M124 27 C 132 25 138 20 141 12 C 133 16 127 18 120 19 Z" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".6"/>';
    s += '</svg>';
    return s;
  }

  function bldHall(u) {
    const roofP = 'M2 72 C 18 58 36 44 52 32 L 108 32 C 124 44 142 58 158 72 C 128 66 100 64 80 64 C 60 64 32 66 2 72 Z';
    const eave = x => 64 + 8 * Math.pow((x - 80) / 78, 2);
    let s = '<svg class="bld" viewBox="0 0 160 120" focusable="false" aria-hidden="true"><defs>' + roofGrads(u, false);
    s += '<clipPath id="' + u + 'c1"><path d="' + roofP + '"/></clipPath></defs>';
    s += '<ellipse cx="80" cy="113" rx="76" ry="7" fill="var(--zc)" opacity=".14"/>';
    s += '<rect x="8" y="104" width="144" height="12" rx="2" fill="#12394c" stroke="#c9a15a" stroke-width=".9"/>';
    s += '<path d="M8 104 H152" stroke="#f0d794" stroke-width="1.2" opacity=".8"/>';
    s += '<path d="M70 104 h20 v12 h-20 z" fill="#1d4e64" stroke="#c9a15a" stroke-width=".7"/>';
    s += '<rect x="24" y="64" width="112" height="42" fill="url(#' + u + 'b)" stroke="#c9a15a" stroke-width=".9"/>';
    for (const x of [28, 61, 94, 127]) s += '<rect x="' + x + '" y="66" width="5" height="40" fill="url(#' + u + 'd)" stroke="#5c431c" stroke-width=".5"/>';
    for (const x of [38, 70, 102]) {
      s += '<rect x="' + x + '" y="76" width="20" height="24" fill="#06202f" stroke="#e8c77a" stroke-width=".8"/>';
      s += '<path d="M' + (x + 10) + ' 76 V100 M' + x + ' 88 H' + (x + 20) + '" stroke="#e8c77a" stroke-width=".5" opacity=".8"/>';
    }
    s += dancheong(20, 62, 120, 8);
    s += '<g clip-path="url(#' + u + 'c1)"><rect x="0" y="26" width="160" height="50" fill="url(#' + u + 'r)"/>';
    s += '<g fill="none" stroke="#3b93a8" stroke-width="1" stroke-linecap="round" opacity=".9">' + tileLines(10, 52, 108, 8, 152, 32, 66, .62) + '</g>';
    s += '<rect x="0" y="26" width="160" height="50" fill="#021019" opacity=".12"/></g>';
    s += '<path d="' + roofP + '" fill="none" stroke="#e8c77a" stroke-width="1.4" stroke-linejoin="round"/>';
    s += '<path d="M2 72 C 32 66 60 64 80 64 C 100 64 128 66 158 72" fill="none" stroke="url(#' + u + 'g)" stroke-width="2.3" stroke-linecap="round"/>';
    s += '<g fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".45">' + eaveDots(7, 14, 146, x => eave(x) - 1, 2.1) + '</g>';
    s += '<rect x="50" y="26" width="60" height="8" rx="3" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".7"/>';
    s += '<path d="M50 34 C 44 32 40 28 38 22 C 44 25 48 27 53 27 Z" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".5"/>';
    s += '<path d="M110 34 C 116 32 120 28 122 22 C 116 25 112 27 107 27 Z" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".5"/>';
    s += '</svg>';
    return s;
  }

  function bldHouse(u, opt) {
    opt = opt || {};
    const silver = !!opt.silver;
    const roofP = 'M2 56 C 14 46 28 34 40 26 L 80 26 C 92 34 106 46 118 56 C 94 50 72 48 60 48 C 48 48 26 50 2 56 Z';
    const eave = x => 48 + 8 * Math.pow((x - 60) / 58, 2);
    const line = silver ? '#4a6f9c' : '#3b93a8';
    let s = '<svg class="bld" viewBox="0 0 120 90" focusable="false" aria-hidden="true"><defs>' + roofGrads(u, silver);
    s += '<clipPath id="' + u + 'c1"><path d="' + roofP + '"/></clipPath></defs>';
    s += '<ellipse cx="60" cy="84" rx="56" ry="6" fill="var(--zc)" opacity=".14"/>';
    s += '<rect x="6" y="78" width="108" height="9" rx="2" fill="#12394c" stroke="#c9a15a" stroke-width=".8"/>';
    s += '<path d="M6 78 H114" stroke="#f0d794" stroke-width="1" opacity=".8"/>';
    s += '<rect x="20" y="52" width="80" height="28" fill="url(#' + u + 'b)" stroke="#c9a15a" stroke-width=".8"/>';
    for (const x of [23, 57, 93]) s += '<rect x="' + x + '" y="53" width="4" height="27" fill="url(#' + u + 'd)" stroke="#5c431c" stroke-width=".4"/>';
    for (const x of [31, 68]) {
      s += '<rect x="' + x + '" y="58" width="20" height="16" fill="#06202f" stroke="#e8c77a" stroke-width=".7"/>';
      s += '<path d="M' + (x + 10) + ' 58 V74 M' + x + ' 66 H' + (x + 20) + '" stroke="#e8c77a" stroke-width=".45" opacity=".8"/>';
    }
    s += dancheong(16, 48, 88, 7);
    s += '<g clip-path="url(#' + u + 'c1)"><rect x="0" y="22" width="120" height="38" fill="url(#' + u + 'r)"/>';
    s += '<g fill="none" stroke="' + line + '" stroke-width=".9" stroke-linecap="round" opacity=".9">' + tileLines(8, 40, 80, 8, 112, 26, 50, .62) + '</g>';
    s += '<rect x="0" y="22" width="120" height="38" fill="#021019" opacity=".12"/></g>';
    s += '<path d="' + roofP + '" fill="none" stroke="#e8c77a" stroke-width="1.3" stroke-linejoin="round"/>';
    s += '<path d="M2 56 C 26 50 48 48 60 48 C 72 48 94 50 118 56" fill="none" stroke="url(#' + u + 'g)" stroke-width="2" stroke-linecap="round"/>';
    s += '<g fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".4">' + eaveDots(6, 14, 106, x => eave(x) - 1, 1.8) + '</g>';
    s += '<rect x="38" y="20" width="44" height="7" rx="3" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".6"/>';
    if (silver) {
      // 초승달과 토끼
      s += '<path d="M99 4 A 9.5 9.5 0 1 0 112 19 A 7.4 7.4 0 1 1 99 4 Z" fill="#f6faff" stroke="#8296b6" stroke-width=".7"/>';
      s += '<g stroke="#7f93b4" stroke-width=".7">';
      s += '<ellipse cx="15.5" cy="15" rx="2" ry="6" fill="#f6faff" transform="rotate(-14 15.5 15)"/>';
      s += '<ellipse cx="21" cy="14.5" rx="2" ry="6" fill="#f6faff" transform="rotate(10 21 14.5)"/>';
      s += '<circle cx="18" cy="23" r="5" fill="#f6faff"/>';
      s += '</g>';
      s += '<circle cx="16.4" cy="22.6" r=".9" fill="#315e8a"/><circle cx="19.8" cy="22.6" r=".9" fill="#315e8a"/>';
    }
    s += '</svg>';
    return s;
  }

  function bldAnnex(u, opt) {
    opt = opt || {};
    const roofP = 'M2 44 C 12 36 24 26 34 20 L 66 20 C 76 26 88 36 98 44 C 78 39 60 37 50 37 C 40 37 22 39 2 44 Z';
    const eave = x => 37 + 7 * Math.pow((x - 50) / 48, 2);
    let s = '<svg class="bld" viewBox="0 0 100 70" focusable="false" aria-hidden="true"><defs>' + roofGrads(u, false);
    s += '<clipPath id="' + u + 'c1"><path d="' + roofP + '"/></clipPath></defs>';
    s += '<ellipse cx="50" cy="65" rx="46" ry="5" fill="var(--zc)" opacity=".14"/>';
    s += '<rect x="5" y="60" width="90" height="7" rx="1.5" fill="#12394c" stroke="#c9a15a" stroke-width=".7"/>';
    s += '<rect x="18" y="42" width="64" height="20" fill="url(#' + u + 'b)" stroke="#c9a15a" stroke-width=".7"/>';
    for (const x of [21, 48, 77]) s += '<rect x="' + x + '" y="43" width="3.5" height="19" fill="url(#' + u + 'd)"/>';
    for (const x of [27, 56]) s += '<rect x="' + x + '" y="47" width="17" height="11" fill="#06202f" stroke="#e8c77a" stroke-width=".6"/>';
    s += dancheong(14, 39, 72, 6);
    s += '<g clip-path="url(#' + u + 'c1)"><rect x="0" y="16" width="100" height="32" fill="url(#' + u + 'r)"/>';
    s += '<g fill="none" stroke="#3b93a8" stroke-width=".8" stroke-linecap="round" opacity=".9">' + tileLines(6, 34, 66, 8, 92, 20, 40, .62) + '</g>';
    s += '<rect x="0" y="16" width="100" height="32" fill="#021019" opacity=".12"/></g>';
    s += '<path d="' + roofP + '" fill="none" stroke="#e8c77a" stroke-width="1.2" stroke-linejoin="round"/>';
    s += '<path d="M2 44 C 22 39 40 37 50 37 C 60 37 78 39 98 44" fill="none" stroke="url(#' + u + 'g)" stroke-width="1.8" stroke-linecap="round"/>';
    s += '<g fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".35">' + eaveDots(5, 12, 88, x => eave(x) - 1, 1.6) + '</g>';
    s += '<rect x="32" y="15" width="36" height="6" rx="2.5" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".5"/>';
    if (opt.steam) {
      s += '<g fill="none" stroke="#dff3ee" stroke-width="2" stroke-linecap="round" opacity=".62">';
      s += '<path d="M36 13 C 31 9 39 6 35 1"/><path d="M50 11 C 45 7 53 4 49 -1"/><path d="M64 13 C 59 9 67 6 63 1"/>';
      s += '</g>';
    }
    s += '</svg>';
    return s;
  }

  function bldGate(u, opt) {
    opt = opt || {};
    const roofP = 'M2 42 C 16 32 34 20 48 14 L 92 14 C 106 20 124 32 138 42 C 110 36 84 34 70 34 C 56 34 30 36 2 42 Z';
    const eave = x => 34 + 8 * Math.pow((x - 70) / 68, 2);
    let s = '<svg class="bld" viewBox="0 0 140 100" focusable="false" aria-hidden="true"><defs>' + roofGrads(u, false);
    s += '<clipPath id="' + u + 'c1"><path d="' + roofP + '"/></clipPath></defs>';
    s += '<ellipse cx="70" cy="93" rx="66" ry="6" fill="var(--zc)" opacity=".14"/>';
    s += '<rect x="4" y="82" width="132" height="14" rx="1.5" fill="#1b4256" stroke="#c9a15a" stroke-width=".9"/>';
    s += '<path d="M4 89 H136" stroke="#c9a15a" stroke-width=".6" opacity=".6"/>';
    s += '<path d="M30 82 V96 M56 82 V96 M84 82 V96 M110 82 V96" stroke="#c9a15a" stroke-width=".6" opacity=".45"/>';
    s += '<rect x="12" y="44" width="116" height="40" fill="url(#' + u + 'b)" stroke="#c9a15a" stroke-width=".9"/>';
    s += '<rect x="14" y="46" width="5" height="38" fill="url(#' + u + 'd)"/>';
    s += '<rect x="121" y="46" width="5" height="38" fill="url(#' + u + 'd)"/>';
    const arch = (ax) => {
      let a = '<path d="M' + ax + ' 84 V65 A16 16 0 0 1 ' + (ax + 32) + ' 65 V84 Z" fill="#04141f" stroke="#f0d794" stroke-width="1.6"/>';
      a += '<rect x="' + (ax + 3) + '" y="69" width="12" height="15" fill="#0f3f55" stroke="#c9a15a" stroke-width=".7"/>';
      a += '<rect x="' + (ax + 17) + '" y="69" width="12" height="15" fill="#0f3f55" stroke="#c9a15a" stroke-width=".7"/>';
      a += '<circle cx="' + (ax + 16) + '" cy="77" r="3.4" fill="#f7e2a6" opacity=".9"/>';
      return a;
    };
    if (opt.double) {
      s += arch(30) + arch(78);
    } else {
      s += arch(54);
    }
    s += dancheong(8, 39, 124, 8);
    s += '<g clip-path="url(#' + u + 'c1)"><rect x="0" y="8" width="140" height="38" fill="url(#' + u + 'r)"/>';
    s += '<g fill="none" stroke="#3b93a8" stroke-width=".9" stroke-linecap="round" opacity=".9">' + tileLines(8, 48, 92, 8, 132, 14, 38, .62) + '</g>';
    s += '<rect x="0" y="8" width="140" height="38" fill="#021019" opacity=".12"/></g>';
    s += '<path d="' + roofP + '" fill="none" stroke="#e8c77a" stroke-width="1.3" stroke-linejoin="round"/>';
    s += '<path d="M2 42 C 30 36 56 34 70 34 C 84 34 110 36 138 42" fill="none" stroke="url(#' + u + 'g)" stroke-width="2.1" stroke-linecap="round"/>';
    s += '<g fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".4">' + eaveDots(7, 14, 126, x => eave(x) - 1, 1.9) + '</g>';
    s += '<rect x="46" y="8" width="48" height="8" rx="3" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".7"/>';
    s += '<path d="M46 16 C 40 14 36 10 34 4 C 40 7 44 9 49 9 Z" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".5"/>';
    s += '<path d="M94 16 C 100 14 104 10 106 4 C 100 7 96 9 91 9 Z" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".5"/>';
    s += '</svg>';
    return s;
  }

  function bldCorridor(u) {
    const roofP = 'M2 42 C 14 32 28 22 42 16 L 198 16 C 212 22 226 32 238 42 C 200 34 160 32 120 32 C 80 32 40 34 2 42 Z';
    const eave = x => 32 + 10 * Math.pow((x - 120) / 118, 2);
    let s = '<svg class="bld" viewBox="0 0 240 70" focusable="false" aria-hidden="true"><defs>' + roofGrads(u, false);
    s += '<linearGradient id="' + u + 'gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8f2f2"/><stop offset=".55" stop-color="#4aa5b8"/><stop offset="1" stop-color="#155a72"/></linearGradient>';
    s += '<clipPath id="' + u + 'c1"><path d="' + roofP + '"/></clipPath></defs>';
    s += '<ellipse cx="120" cy="66" rx="114" ry="4" fill="var(--zc)" opacity=".14"/>';
    s += '<rect x="4" y="58" width="232" height="8" rx="1.5" fill="#12394c" stroke="#c9a15a" stroke-width=".8"/>';
    s += '<rect x="14" y="44" width="212" height="15" fill="url(#' + u + 'gl)" stroke="#c9a15a" stroke-width=".9" opacity=".92"/>';
    s += '<path d="M22 57 L44 46 M52 57 L74 46 M92 57 L114 46 M132 57 L154 46 M172 57 L194 46" stroke="#eafcfa" stroke-width="1.2" opacity=".4"/>';
    for (let i = 0; i < 9; i++) {
      const x = 15.5 + i * 26.1;
      s += '<rect x="' + (x - 1.7).toFixed(1) + '" y="43" width="3.4" height="17" fill="url(#' + u + 'd)"/>';
    }
    s += dancheong(10, 39, 220, 5);
    s += '<g clip-path="url(#' + u + 'c1)"><rect x="0" y="10" width="240" height="34" fill="url(#' + u + 'r)"/>';
    s += '<g fill="none" stroke="#3b93a8" stroke-width=".9" stroke-linecap="round" opacity=".9">' + tileLines(18, 42, 198, 8, 232, 16, 36, .66) + '</g>';
    s += '<rect x="0" y="10" width="240" height="34" fill="#021019" opacity=".12"/></g>';
    s += '<path d="' + roofP + '" fill="none" stroke="#e8c77a" stroke-width="1.3" stroke-linejoin="round"/>';
    s += '<path d="M2 42 C 40 34 80 32 120 32 C 160 32 200 34 238 42" fill="none" stroke="url(#' + u + 'g)" stroke-width="2.1" stroke-linecap="round"/>';
    s += '<g fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".4">' + eaveDots(14, 14, 226, x => eave(x) - 1, 1.8) + '</g>';
    s += '<rect x="58" y="10" width="124" height="7" rx="3" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".6"/>';
    s += '<path d="M58 17 C 50 15 44 10 42 4 C 50 8 54 10 62 10 Z" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".5"/>';
    s += '<path d="M182 17 C 190 15 196 10 198 4 C 190 8 186 10 178 10 Z" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".5"/>';
    s += '</svg>';
    return s;
  }

  function bldWindow(u) {
    const roofP = 'M4 44 C 16 34 26 24 34 18 L 56 18 C 64 24 74 34 86 44 C 66 38 54 36 45 36 C 36 36 24 38 4 44 Z';
    const eave = x => 36 + 8 * Math.pow((x - 45) / 42, 2);
    let s = '<svg class="bld" viewBox="0 0 90 90" focusable="false" aria-hidden="true"><defs>' + roofGrads(u, false);
    s += '<linearGradient id="' + u + 'gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6faf7"/><stop offset=".5" stop-color="#54b3c4"/><stop offset="1" stop-color="#12536a"/></linearGradient>';
    s += '<clipPath id="' + u + 'c1"><path d="' + roofP + '"/></clipPath></defs>';
    s += '<ellipse cx="45" cy="86" rx="40" ry="5" fill="var(--zc)" opacity=".16"/>';
    s += '<rect x="18" y="44" width="54" height="38" fill="url(#' + u + 'b)" stroke="#c9a15a" stroke-width=".9"/>';
    s += '<circle cx="45" cy="58" r="21" fill="url(#' + u + 'gl)" stroke="#f0d794" stroke-width="2.6"/>';
    s += '<circle cx="45" cy="58" r="21" fill="none" stroke="#f7e2a6" stroke-width=".8" opacity=".8"/>';
    s += '<path d="M45 37 V79 M24 58 H66" stroke="#0b3547" stroke-width="1.4" opacity=".7"/>';
    s += '<circle cx="45" cy="58" r="12" fill="none" stroke="#0b3547" stroke-width="1.1" opacity=".6"/>';
    s += '<circle cx="40" cy="51" r="4" fill="#fff" opacity=".65"/>';
    s += '<rect x="10" y="80" width="70" height="8" rx="1.5" fill="#12394c" stroke="#c9a15a" stroke-width=".8"/>';
    s += '<path d="M38 80 h14 v8 h-14 z" fill="#1d4e64" stroke="#c9a15a" stroke-width=".6"/>';
    s += '<g clip-path="url(#' + u + 'c1)"><rect x="0" y="12" width="90" height="34" fill="url(#' + u + 'r)"/>';
    s += '<g fill="none" stroke="#3b93a8" stroke-width=".8" stroke-linecap="round" opacity=".9">' + tileLines(6, 34, 56, 10, 80, 18, 40, .62) + '</g>';
    s += '<rect x="0" y="12" width="90" height="34" fill="#021019" opacity=".12"/></g>';
    s += '<path d="' + roofP + '" fill="none" stroke="#e8c77a" stroke-width="1.2" stroke-linejoin="round"/>';
    s += '<path d="M4 44 C 24 38 36 36 45 36 C 54 36 66 38 86 44" fill="none" stroke="url(#' + u + 'g)" stroke-width="1.9" stroke-linecap="round"/>';
    s += '<g fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".35">' + eaveDots(5, 12, 78, x => eave(x) - 1, 1.7) + '</g>';
    s += '<rect x="32" y="12" width="26" height="6.5" rx="2.5" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".5"/>';
    s += '</svg>';
    return s;
  }

  function bldPlaza(u) {
    const cx = 90, cy = 75;
    const ring = (R) => {
      const pts = [];
      for (let k = 0; k < 8; k++) {
        const a = Math.PI / 8 + k * Math.PI / 4;
        pts.push((cx + R * Math.cos(a)).toFixed(1) + ',' + (cy + R * Math.sin(a)).toFixed(1));
      }
      return pts.join(' ');
    };
    let s = '<svg class="bld" viewBox="0 0 180 150" focusable="false" aria-hidden="true"><defs>';
    s += '<radialGradient id="' + u + 'p" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#f7e2a6" stop-opacity=".34"/><stop offset=".55" stop-color="#6fd6b8" stop-opacity=".16"/><stop offset="1" stop-color="#6fd6b8" stop-opacity=".05"/></radialGradient></defs>';
    s += '<polygon points="' + ring(74) + '" fill="url(#' + u + 'p)" stroke="#f7e6c0" stroke-width="2.2" stroke-linejoin="round"/>';
    s += '<polygon points="' + ring(62) + '" fill="none" stroke="#f7e6c0" stroke-width="1" stroke-dasharray="4 4" opacity=".7"/>';
    for (let k = 0; k < 8; k++) {
      const a = Math.PI / 8 + k * Math.PI / 4;
      const x = cx + 74 * Math.cos(a), y = cy + 74 * Math.sin(a);
      s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="#f7e6c0" stroke-width=".8" opacity=".2"/>';
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.4" fill="#f7e2a6" stroke="#8d6a2e" stroke-width=".6"/>';
    }
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="40" fill="none" stroke="#f7e6c0" stroke-width="1" opacity=".38"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="26" fill="none" stroke="#6fd6b8" stroke-width="1" opacity=".4" stroke-dasharray="2 5"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="15" fill="#f7e2a6" opacity=".95"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="9" fill="#fffdf2"/>';
    s += '<circle cx="' + (cx - 4) + '" cy="' + (cy - 4) + '" r="3" fill="#fff"/>';
    s += '</svg>';
    return s;
  }

  function bldGarden(u) {
    const blob = 'M18 68 C 10 38 40 16 80 14 C 118 12 152 26 158 56 C 162 86 132 106 94 108 C 54 110 24 98 18 68 Z';
    const coral = (x, y, k, col) => {
      let c = '<g stroke="' + col + '" stroke-width="' + (2.4 * k).toFixed(1) + '" stroke-linecap="round" fill="none">';
      c += '<path d="M' + x + ' ' + y + ' C' + (x - 2 * k) + ' ' + (y - 10 * k) + ' ' + (x - 8 * k) + ' ' + (y - 22 * k) + ' ' + (x - 4 * k) + ' ' + (y - 34 * k) + '"/>';
      c += '<path d="M' + (x - 1 * k) + ' ' + (y - 14 * k) + ' C' + (x + 6 * k) + ' ' + (y - 18 * k) + ' ' + (x + 9 * k) + ' ' + (y - 26 * k) + ' ' + (x + 15 * k) + ' ' + (y - 28 * k) + '"/>';
      c += '<path d="M' + (x - 5 * k) + ' ' + (y - 24 * k) + ' C' + (x - 11 * k) + ' ' + (y - 30 * k) + ' ' + (x - 15 * k) + ' ' + (y - 36 * k) + ' ' + (x - 17 * k) + ' ' + (y - 42 * k) + '"/>';
      c += '</g><g fill="' + col + '">';
      c += '<circle cx="' + (x - 4 * k) + '" cy="' + (y - 35 * k) + '" r="' + (2 * k).toFixed(1) + '"/><circle cx="' + (x + 15 * k) + '" cy="' + (y - 29 * k) + '" r="' + (2 * k).toFixed(1) + '"/><circle cx="' + (x - 17 * k) + '" cy="' + (y - 43 * k) + '" r="' + (1.8 * k).toFixed(1) + '"/>';
      c += '</g>';
      return c;
    };
    let s = '<svg class="bld" viewBox="0 0 170 120" focusable="false" aria-hidden="true">';
    s += '<path d="' + blob + '" fill="rgba(127,217,164,.12)" stroke="#7fd9a4" stroke-width="1.8"/>';
    s += '<path d="M30 66 C 26 46 48 28 80 26 C 112 24 140 36 144 58" fill="none" stroke="#7fd9a4" stroke-width="1" stroke-dasharray="3 5" opacity=".55"/>';
    // 모래 점
    s += '<g fill="#e8c77a" opacity=".55"><circle cx="52" cy="92" r="1.4"/><circle cx="70" cy="98" r="1.2"/><circle cx="96" cy="88" r="1.4"/><circle cx="118" cy="96" r="1.2"/><circle cx="132" cy="80" r="1.3"/><circle cx="84" cy="104" r="1.1"/><circle cx="60" cy="76" r="1.1"/><circle cx="110" cy="72" r="1.1"/></g>';
    // 해초
    s += '<g stroke="#3aa88f" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".85"><path d="M118 86 C 114 76 120 70 116 62"/><path d="M126 88 C 124 78 130 74 128 66"/><path d="M62 62 C 58 54 64 50 60 44"/></g>';
    // 산호 군락
    s += coral(52, 84, 1.0, '#f08a6e');
    s += coral(98, 78, 0.62, '#f4a88c');
    s += coral(78, 46, 0.5, '#e07a5f');
    s += coral(134, 70, 0.7, '#f08a6e');
    s += '</svg>';
    return s;
  }

  function bldSwing(u) {
    let s = '<svg class="bld" viewBox="0 0 150 110" focusable="false" aria-hidden="true">';
    s += '<ellipse cx="75" cy="70" rx="66" ry="34" fill="#e8c77a" opacity=".12" stroke="#e8c77a" stroke-width="1.4" stroke-dasharray="5 5"/>';
    s += '<g fill="#e8c77a" opacity=".5"><circle cx="30" cy="82" r="1.3"/><circle cx="46" cy="92" r="1.2"/><circle cx="112" cy="86" r="1.3"/><circle cx="122" cy="72" r="1.1"/><circle cx="36" cy="62" r="1.1"/><circle cx="96" cy="96" r="1.1"/></g>';
    // 그네 틀
    s += '<path d="M44 92 L58 24 H92 L106 92" fill="none" stroke="#c9a15a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>';
    s += '<path d="M58 24 H92" stroke="#f7e2a6" stroke-width="3.6" stroke-linecap="round"/>';
    s += '<path d="M52 92 H40 M98 92 H110" stroke="#c9a15a" stroke-width="2.4" stroke-linecap="round"/>';
    // 줄 · 발판
    s += '<path d="M67 26 L69 68 M83 26 L81 68" fill="none" stroke="#bfeee0" stroke-width="1.7"/>';
    s += '<rect x="61" y="66" width="28" height="6" rx="2" fill="#e8c77a" stroke="#5c431c" stroke-width=".9"/>';
    // 흔들림 표현
    s += '<path d="M50 82 C 56 90 66 94 78 94" fill="none" stroke="#bfeee0" stroke-width="1.2" stroke-dasharray="2 4" opacity=".6"/>';
    s += '<path d="M100 82 C 94 90 84 94 72 94" fill="none" stroke="#bfeee0" stroke-width="1.2" stroke-dasharray="2 4" opacity=".6"/>';
    s += '</svg>';
    return s;
  }

  function bldPond(u) {
    const blob = 'M14 56 C 10 32 42 14 84 12 C 122 10 150 26 148 50 C 146 78 112 96 76 96 C 40 96 18 82 14 56 Z';
    let s = '<svg class="bld" viewBox="0 0 160 110" focusable="false" aria-hidden="true"><defs>';
    s += '<radialGradient id="' + u + 'w" cx="42%" cy="36%" r="70%"><stop offset="0" stop-color="#59c2d6"/><stop offset=".55" stop-color="#1c6f8a"/><stop offset="1" stop-color="#082f45"/></radialGradient></defs>';
    s += '<path d="' + blob + '" fill="url(#' + u + 'w)" stroke="#8fe1e8" stroke-width="1.8"/>';
    s += '<g fill="none" stroke="#c8f3ea" stroke-width="1.6" stroke-linecap="round" opacity=".55">';
    s += '<path d="M32 46 C 42 40 54 40 64 46"/><path d="M76 60 C 88 54 102 54 114 60"/><path d="M46 72 C 56 66 70 66 80 72"/><path d="M60 30 C 68 26 78 26 86 30"/><path d="M96 82 C 104 78 114 78 122 82"/>';
    s += '</g>';
    s += '<ellipse cx="110" cy="42" rx="11" ry="5.5" fill="#3aa88f" stroke="#1a6c62" stroke-width=".8"/>';
    s += '<path d="M110 42 L118 40" stroke="#1a6c62" stroke-width=".8"/>';
    s += '<g fill="#6b8291" stroke="#2a3f4b" stroke-width=".7"><ellipse cx="24" cy="70" rx="6" ry="4"/><ellipse cx="38" cy="84" rx="5" ry="3.4"/><ellipse cx="140" cy="60" rx="5" ry="3.6"/></g>';
    s += '<g fill="#eafcfa" opacity=".7"><circle cx="92" cy="44" r="1.6"/><circle cx="52" cy="58" r="1.3"/><circle cx="118" cy="72" r="1.4"/></g>';
    s += '</svg>';
    return s;
  }

  function bldPavilion(u) {
    const roofP = 'M55 12 C 70 18 86 32 98 48 C 80 42 66 40 55 40 C 44 40 30 42 12 48 C 24 32 40 18 55 12 Z';
    const eave = x => 40 + 8 * Math.pow((x - 55) / 44, 2);
    let s = '<svg class="bld" viewBox="0 0 110 110" focusable="false" aria-hidden="true"><defs>' + roofGrads(u, false);
    s += '<clipPath id="' + u + 'c1"><path d="' + roofP + '"/></clipPath></defs>';
    s += '<ellipse cx="55" cy="104" rx="46" ry="5" fill="rgba(111,214,184,.14)"/>';
    s += '<rect x="14" y="92" width="82" height="9" rx="2" fill="#143d50" stroke="#c9a15a" stroke-width=".9"/>';
    // 기둥 · 난간
    for (const x of [23, 39, 55, 71, 87]) s += '<rect x="' + (x - 2) + '" y="52" width="4" height="40" fill="url(#' + u + 'd)" stroke="#5c431c" stroke-width=".4"/>';
    s += '<path d="M20 80 H90 M20 86 H90" stroke="#e8c77a" stroke-width="1.3" opacity=".8"/>';
    s += '<path d="M24 80 V86 M36 80 V86 M46 80 V86 M64 80 V86 M74 80 V86 M86 80 V86" stroke="#e8c77a" stroke-width=".8" opacity=".7"/>';
    // 지붕
    s += '<g clip-path="url(#' + u + 'c1)"><rect x="8" y="8" width="94" height="44" fill="url(#' + u + 'r)"/>';
    s += '<g fill="none" stroke="#3b93a8" stroke-width=".9" stroke-linecap="round" opacity=".9">' + tileLines(8, 50, 60, 16, 94, 14, 44, .55) + '</g>';
    s += '<rect x="8" y="8" width="94" height="44" fill="#021019" opacity=".12"/></g>';
    s += '<path d="' + roofP + '" fill="none" stroke="#e8c77a" stroke-width="1.3" stroke-linejoin="round"/>';
    s += '<path d="M12 48 C 30 42 44 40 55 40 C 66 40 80 42 98 48" fill="none" stroke="url(#' + u + 'g)" stroke-width="2.1" stroke-linecap="round"/>';
    s += '<g fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".4">' + eaveDots(6, 18, 92, x => eave(x) - 1, 1.8) + '</g>';
    s += '<circle cx="55" cy="10" r="4.4" fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".6"/>';
    s += '<path d="M55 6 V1" stroke="#f7e2a6" stroke-width="1.6" stroke-linecap="round"/>';
    s += '</svg>';
    return s;
  }

  function bldWall(u) {
    let s = '<svg class="bld" viewBox="0 0 160 110" focusable="false" aria-hidden="true"><defs>' + roofGrads(u, false) +
      '<clipPath id="' + u + 'c1"><path d="M28 44 L152 44 L146 32 L34 32 Z"/></clipPath></defs>';
    s += '<ellipse cx="84" cy="98" rx="72" ry="7" fill="var(--zc)" opacity=".14"/>';
    // 뒤쪽 담장
    s += '<rect x="30" y="44" width="120" height="50" fill="url(#' + u + 'b)" stroke="#c9a15a" stroke-width=".9"/>';
    s += '<path d="M30 60 H150 M30 76 H150" stroke="#c9a15a" stroke-width=".6" opacity=".55"/>';
    s += '<path d="M52 44 V60 M78 44 V60 M104 44 V60 M130 44 V60 M64 60 V76 M90 60 V76 M116 60 V76 M76 76 V94 M102 76 V94 M128 76 V94" stroke="#c9a15a" stroke-width=".6" opacity=".4"/>';
    // 담장 기와 머리
    s += '<g clip-path="url(#' + u + 'c1)"><rect x="26" y="30" width="130" height="16" fill="url(#' + u + 'r)"/>';
    s += '<g fill="none" stroke="#3b93a8" stroke-width=".8" opacity=".9">' + tileLines(10, 38, 142, 30, 150, 32, 44, .1) + '</g></g>';
    s += '<path d="M28 44 L152 44 L146 32 L34 32 Z" fill="none" stroke="#e8c77a" stroke-width="1.2" stroke-linejoin="round"/>';
    s += '<path d="M28 44 H152" stroke="url(#' + u + 'g)" stroke-width="2" stroke-linecap="round"/>';
    s += '<g fill="url(#' + u + 'g)" stroke="#5c431c" stroke-width=".35">' + eaveDots(9, 34, 146, () => 45, 1.7) + '</g>';
    // 앞쪽 모퉁이 벽
    s += '<rect x="8" y="46" width="30" height="52" fill="#16465b" stroke="#c9a15a" stroke-width=".9"/>';
    s += '<path d="M8 64 H38 M8 82 H38" stroke="#c9a15a" stroke-width=".6" opacity=".55"/>';
    s += '<rect x="6" y="36" width="34" height="12" rx="1" fill="#1a5268" stroke="#e8c77a" stroke-width="1"/>';
    s += '<path d="M12 36 V48 M20 36 V48 M28 36 V48 M35 36 V48" stroke="#3b93a8" stroke-width=".8" opacity=".8"/>';
    s += '<path d="M6 36 H40" stroke="url(#' + u + 'g)" stroke-width="1.8"/>';
    // 모퉁이 산호
    s += '<g stroke="#f08a6e" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M16 98 C 14 88 20 82 16 74"/><path d="M18 88 C 24 86 26 80 30 78"/><path d="M15 82 C 10 78 9 72 6 68"/></g>';
    s += '<g fill="#f4a88c"><circle cx="16" cy="73" r="2"/><circle cx="30" cy="77" r="2"/><circle cx="6" cy="67" r="1.8"/></g>';
    s += '<g stroke="#3aa88f" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".8"><path d="M34 96 C 32 90 36 86 34 82"/></g>';
    s += '</svg>';
    return s;
  }

  function bldSecret(u) {
    let s = '<svg class="bld" viewBox="0 0 110 64" focusable="false" aria-hidden="true">';
    s += '<ellipse cx="55" cy="33" rx="48" ry="25" fill="rgba(201,166,232,.10)" stroke="#c9a6e8" stroke-width="1.3" stroke-dasharray="4 5"/>';
    s += '<path d="M45 46 V33 A10 10 0 0 1 65 33 V46 Z" fill="rgba(28,17,46,.78)" stroke="#c9a6e8" stroke-width="1.3" stroke-dasharray="2 3"/>';
    s += '<path d="M55 30 v8" stroke="#e4d4fa" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>';
    s += '<path d="M85 12 l2.2 5.4 5.4 2.2 -5.4 2.2 -2.2 5.4 -2.2 -5.4 -5.4 -2.2 5.4 -2.2 z" fill="#e4d4fa" opacity=".8"/>';
    s += '<path d="M20 14 l1.4 3.4 3.4 1.4 -3.4 1.4 -1.4 3.4 -1.4 -3.4 -3.4 -1.4 3.4 -1.4 z" fill="#e4d4fa" opacity=".55"/>';
    s += '</svg>';
    return s;
  }

  function buildingSvg(r) {
    const u = 'b-' + r.id + '-';
    switch (r.kind) {
      case 'grand': return bldGrand(u);
      case 'hall': return bldHall(u);
      case 'house': return bldHouse(u, { silver: r.special === 'moon' });
      case 'annex': return bldAnnex(u, { steam: !!r.steam });
      case 'gate': return bldGate(u, { double: !!r.double });
      case 'corridor': return bldCorridor(u);
      case 'window': return bldWindow(u);
      case 'plaza': return bldPlaza(u);
      case 'garden': return bldGarden(u);
      case 'swing': return bldSwing(u);
      case 'pond': return bldPond(u);
      case 'pavilion': return bldPavilion(u);
      case 'wall': return bldWall(u);
      case 'secret': return bldSecret(u);
      default: return '';
    }
  }

  function buildMap() {
    if (!mapEl || mapEl.dataset.built) return;
    mapEl.dataset.built = '1';

    // 길(연결선) — 한 번만 그린다
    const seen = new Set();
    ROOMS.forEach(r => {
      (r.links || []).forEach(to => {
        const key = [r.id, to].sort().join('|');
        if (seen.has(key)) return;
        seen.add(key);
        const t = ROOM_MAP[to];
        if (!t) return;
        const secret = r.secret || t.secret;
        const glow = document.createElementNS(SVG_NS, 'line');
        glow.setAttribute('x1', r.x); glow.setAttribute('y1', r.y);
        glow.setAttribute('x2', t.x); glow.setAttribute('y2', t.y);
        glow.setAttribute('class', 'edge-glow');
        const line = document.createElementNS(SVG_NS, 'line');
        line.setAttribute('x1', r.x); line.setAttribute('y1', r.y);
        line.setAttribute('x2', t.x); line.setAttribute('y2', t.y);
        line.setAttribute('class', 'edge' + (secret ? ' edge-secret' : ''));
        mapEdges.appendChild(glow);
        mapEdges.appendChild(line);
      });
    });

    // 방 버튼 — 규모·성격별 건물 그림과 크기
    ROOMS.forEach(r => {
      const vb = BLD_VB[r.kind] || BLD_VB.house;
      const w = r.w || 11;
      const h = +(w * vb[1] / vb[0]).toFixed(2);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'room kind-' + r.kind + (r.special ? ' special-' + r.special : '') + ' zone-' + r.zone + (r.secret ? ' secret' : '');
      btn.style.setProperty('--x', (r.x / 10) + '%');
      btn.style.setProperty('--y', (r.y / 9.8) + '%');
      btn.style.setProperty('--w', w);
      btn.style.setProperty('--h', h);
      btn.dataset.room = r.id;
      btn.innerHTML = buildingSvg(r) + '<span class="room-label">' + r.name + '</span>';
      btn.setAttribute('aria-label', r.name + ' — ' + ZONE[r.zone].label);
      btn.addEventListener('click', () => selectRoom(r.id));
      mapEl.appendChild(btn);
    });
  }

  function roomPanelDefault() {
    if (activeRoom) return;
    roomPanel.style.setProperty('--zc', '#6fd6b8');
    roomPanel.innerHTML =
      '<p class="room-zone" style="--zc:#6fd6b8">궁궐 안내도</p>' +
      '<h3 class="room-name">방을 골라 보세요</h3>' +
      '<p class="room-desc">방을 누르면 위치와 쓰임이 여기에 나타납니다. 점선으로 이어진, 이름 없는 작은 자리도 숨어 있답니다.</p>' +
      '<ul class="room-legend">' +
        '<li><i style="--zc:#6fd6b8"></i>중앙 축</li>' +
        '<li><i style="--zc:#e8c77a"></i>내전</li>' +
        '<li><i style="--zc:#e07a5f"></i>외전</li>' +
        '<li><i style="--zc:#8fb8e8"></i>동서길</li>' +
        '<li><i style="--zc:#7fd9a4"></i>동쪽</li>' +
        '<li><i style="--zc:#c9a6e8"></i>서쪽</li>' +
      '</ul>';
  }

  function selectRoom(id) {
    const r = ROOM_MAP[id];
    if (!r) return;
    activeRoom = id;
    const zone = ZONE[r.zone];

    $$('.room', mapEl).forEach(b => {
      const on = b.dataset.room === id;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    roomPanel.style.setProperty('--zc', zone.color);
    const links = (r.links || []).map(lid => {
      const lr = ROOM_MAP[lid];
      if (!lr) return '';
      return '<button type="button" class="room-link" data-link="' + lr.id + '">' + lr.name + '</button>';
    }).join('');

    roomPanel.innerHTML =
      '<p class="room-zone">' + zone.label + '</p>' +
      '<h3 class="room-name">' + r.name + '</h3>' +
      '<p class="room-pos">' + r.pos + '</p>' +
      '<p class="room-desc">' + r.desc + '</p>' +
      (links ? '<div class="room-links"><span>이어짐</span>' + links + '</div>' : '');

    roomPanel.style.animation = 'none';
    void roomPanel.offsetWidth;
    roomPanel.style.animation = '';

    $$('.room-link', roomPanel).forEach(btn => {
      btn.addEventListener('click', () => selectRoom(btn.dataset.link));
    });

    // 좁은 화면에서는 설명 패널이 보이도록 부드럽게 내려준다
    if (window.matchMedia('(max-width: 959px)').matches) {
      setTimeout(() => {
        roomPanel.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
      }, 60);
    }
  }

  // 안내도 초기 문구
  if (roomPanel) roomPanelDefault();
  buildMap();

  /* ───────────────────────── 5. 축제 · 명소 ───────────────────────── */

  const SEASONS = {
    spring: {
      label: '봄', hanja: '春', color: '#8fe3a8', line: '새 물이 들고 산호가 피어나는 계절',
      items: [
        { date: '3월 3일', name: '새물맞이', tag: '치어 방류', desc: '겨울이 물러가고 새 물이 드는 날. 어린 치어를 바다로 놓아주며 한 해의 풍요를 비는 봄의 첫 축제예요.' },
        { date: '4월 12일', name: '산호꽃밤', tag: '산호꽃', desc: '산호가 한밤에 꽃처럼 피어나는 밤. 궁과 거주구의 등불을 밝히고 산호빛 물결을 함께 누려요.' },
        { date: '5월 5일', name: '아기해마 나들이', tag: '해초밭', desc: '어린 해마들과 해초밭을 거니는 봄 끝의 나들이. 꼬리를 잇고 걷는 아이들의 행렬이 물길을 따라 이어져요.' }
      ]
    },
    summer: {
      label: '여름', hanja: '夏', color: '#6fd6b8', line: '물살이 가장 힘차게 흐르는 계절',
      items: [
        { date: '6월 8일', name: '가오리 물살타기', tag: '물살타기', desc: '가오리 떼가 물살을 타고 수로를 가르는 여름의 시작. 높이 뛰어오르는 가오리를 따라 물보라가 일어요.' },
        { date: '7월 15일', name: '등해파리의 밤', tag: '밤 물길', desc: '빛나는 등해파리들이 밤바다를 밝히는 날. 이 밤만은 등불을 들고 밤 물길을 거닐 수 있어요.' },
        { date: '8월 18일', name: '진주 여는 날', tag: '진주', desc: '양식장의 진주조개를 여는 날. 한 해 가장 고운 진주가 처음 모습을 드러내요.' }
      ]
    },
    autumn: {
      label: '가을', hanja: '秋', color: '#e8c77a', line: '긴 노래와 빛고리가 물결을 물들이는 계절',
      items: [
        { date: '9월 9일', name: '고래 노래맞이', tag: '고래 노래', desc: '큰고래들의 긴 노래를 들으며 가을을 맞는 날. 먼 물길로 나서는 고래 떼를 함께 배웅해요.' },
        { date: '10월 20일', name: '개해절', tag: '건국일 · 유리돔 위 빛고리', desc: '일곱 마을의 물길을 이어 나라를 연 것을 기리는 날. 유리돔 위에 빛고리가 걸리고, 이어 온 이들을 추모해요.' },
        { date: '11월 11일', name: '잠류 무예제', tag: '물속 무예', desc: '수군과 젊은이들이 물속 무예를 겨루는 날. 수군청 앞 물길에 함성과 물보라가 가득해요.' }
      ]
    },
    winter: {
      label: '겨울', hanja: '冬', color: '#a9d4ff', line: '찬물 속에 온기를 나누는 계절',
      items: [
        { date: '12월 15일', name: '온류 나눔제', tag: '나눔', desc: '찬물이 흐르는 겨울, 곡식과 온기를 어려운 이웃에게 나누는 날. 궁과 거주구 곳곳에서 나눔 상자가 오가요.' },
        { date: '1월 1일', name: '첫숨 올림', tag: '새해', desc: '새해 첫 아침 가장 맑은 물을 길어 올리며 한 해의 평안을 비는 조용한 의식이에요.' },
        { date: '2월 15일', name: '보름물 소라합주', tag: '소라합주', desc: '겨울의 마지막 보름물, 소라와 조개껍데기로 합주를 펼치는 날. 물결을 타고 맑은 소리가 퍼져요.' }
      ]
    }
  };

  const SPOTS = [
    { id: 'haemun-square', cat: 'sight', glyph: '門', name: '이중 해문 너머 수중시장·거주구', short: '해문 밖의 바다 마을', desc: '바깥 바다와 궁궐을 가르는 두 겹의 해문. 문 밖으로는 물고기 떼가 오가는 수중 시장과 사람·바다 수인이 모여 사는 거주구가 펼쳐져요.' },
    { id: 'pearl-litter', cat: 'sight', glyph: '珠', name: '공기 품은 진주가마와 유리통로', short: '물속을 지나는 길', desc: '물속에서는 숨을 쉴 수 없는 사람을 위해 공기를 품은 진주가마가 오가고, 유리통로를 따라 궁과 시장을 이어서 다닐 수 있어요.' },
    { id: 'light-ring', cat: 'sight', glyph: '光', name: '유리돔 위 빛고리', short: '개해절의 빛', desc: '개해절이 되면 유리돔 위에 걸리는 빛고리. 밤이 되면 바다 위로 고리처럼 빛이 걸려 궁과 거주구를 함께 비춰요.' },
    { id: 'seahorse-race', cat: 'play', glyph: '馬', name: '해마 경마', short: '해마를 타고 물길을 달린다', desc: '길들인 해마를 타고 물길을 달리는 경주. 결승선 앞에서 꼬리를 세우는 해마들을 응원하는 소리가 물길을 가득 채워요.' },
    { id: 'octopus-ball', cat: 'play', glyph: '球', name: '문어들의 문어축구', short: '여덟 다리로 공을 다룬다', desc: '문어들이 여덟 다리를 자유롭게 써서 공을 다루는 놀이 경기. 물살을 가르며 골대를 향해 공이 날아가요.' },
    { id: 'ray-race', cat: 'play', glyph: '鳐', name: '가오리 경주', short: '물살을 타고 나란히', desc: '가오리를 타고 물살을 타며 겨루는 경주. 넓은 날개를 펄럭이며 수로를 미끄러지듯 지나가요.' },
    { id: 'dolphin-singer', cat: 'play', glyph: '歌', name: '돌고래 수인 가수 공연', short: '물빛 무대의 노래', desc: '돌고래 수인 가수들의 노래 공연. 높은 소리와 낮은 소리가 물결을 타고 궁 전체에 퍼져요.' },
    { id: 'shell-theatre', cat: 'play', glyph: '劇', name: '조개극장 연극', short: '조개 모양 극장', desc: '조개 껍데기 모양으로 지은 극장에서 펼쳐지는 연극. 조개가 열리듯 막이 오르면 이야기가 시작돼요.' },
    { id: 'seaweed-puppet', cat: 'play', glyph: '戱', name: '해초인형극', short: '해초로 만든 인형들', desc: '해초를 엮어 만든 인형들이 등장하는 인형극. 물결에 흔들리는 인형들의 몸짓이 아이들에게 인기 만점이에요.' }
  ];

  const seasonTabs = $$('.season-tab');
  const seasonStage = $('#seasonStage');
  const spotTabs = $$('.spot-tab');
  const spotGrid = $('#spotGrid');

  function renderSeason(key) {
    const s = SEASONS[key];
    if (!s || !seasonStage) return;
    seasonTabs.forEach(t => {
      const on = t.dataset.season === key;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    seasonStage.style.setProperty('--sc', s.color);
    seasonStage.innerHTML =
      '<p class="season-line"><b>' + s.hanja + '</b>' + s.label + ' — ' + s.line + '</p>' +
      '<div class="season-cards">' +
      s.items.map((it, i) =>
        '<article class="fest-card" style="animation-delay:' + (i * 0.08) + 's">' +
          '<p class="fest-date">' + it.date + '</p>' +
          '<h4 class="fest-name">' + it.name + '</h4>' +
          '<span class="fest-tag">' + it.tag + '</span>' +
          '<p class="fest-desc">' + it.desc + '</p>' +
        '</article>').join('') +
      '</div>';
  }

  function renderSpots(cat) {
    if (!spotGrid) return;
    spotTabs.forEach(t => {
      const on = t.dataset.cat === cat;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    spotGrid.innerHTML = SPOTS.filter(sp => sp.cat === cat).map(sp =>
      '<button type="button" class="spot-card" aria-expanded="false" data-spot="' + sp.id + '">' +
        '<span class="spot-top">' +
          '<span class="spot-glyph" aria-hidden="true">' + sp.glyph + '</span>' +
          '<span class="spot-titles"><span class="spot-name">' + sp.name + '</span><span class="spot-short">' + sp.short + '</span></span>' +
        '</span>' +
        '<span class="spot-desc" hidden>' + sp.desc + '</span>' +
      '</button>').join('');
    $$('.spot-card', spotGrid).forEach(card => {
      card.addEventListener('click', () => {
        const wasOpen = card.getAttribute('aria-expanded') === 'true';
        $$('.spot-card', spotGrid).forEach(c => {
          const on = c === card && !wasOpen;
          c.setAttribute('aria-expanded', on ? 'true' : 'false');
          const d = $('.spot-desc', c);
          if (d) d.hidden = !on;
        });
      });
    });
  }

  seasonTabs.forEach(t => t.addEventListener('click', () => renderSeason(t.dataset.season)));
  spotTabs.forEach(t => t.addEventListener('click', () => renderSpots(t.dataset.cat)));
  renderSeason('spring');
  renderSpots('sight');

  /* ───────────────────────── 6. 플레이 포털 ───────────────────────── */

  /* ───────────────────────── 이미지 미리 불러오기 ───────────────────────── */

  window.addEventListener('load', () => {
    const srcs = SIM_STAGES.map(s => s.img).concat([CHARS.ju.img, CHARS.bae.img]);
    srcs.forEach(src => { const im = new Image(); im.src = src; });
  });

  /* ───────────────────────── 시작 ───────────────────────── */

  const initial = (location.hash || '').replace('#', '');
  setScene(SCENES.includes(initial) ? initial : 'gate', { push: false });
  renderChar(false);
})();
