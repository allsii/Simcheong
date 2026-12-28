/* ==========================================================================
   심청 · 수중궁전 이야기 — 인터랙션
   장면 전환 · 물방울 캔버스 · 세계관 · 인물(심청 5단계) · 궁궐 안내도
   ========================================================================== */
(function () {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const SCENES = ['gate', 'hub', 'world', 'nations', 'characters', 'palace', 'fest', 'play'];
  // 궁궐 지도 좌표계: 가로 1000 × 세로 1300. 궁궐 배치(y 0~980)는 세로 1.3배로 펼쳐
  // 위아래로도 이동할 여유를 두고, 가로 좌표는 그대로 쓴다.
  const MAP_W = 1000;
  const MAP_H = 1300;
  const MAP_SY = MAP_H / 1000; // 1.3
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 하위 경로(caveduck/ 등)에서도 루트 자산(assets/…)을 찾도록 페이지가 미리 window.SIM_ROOT를 정할 수 있다(루트 페이지는 '').
  const ROOT = typeof window.SIM_ROOT === 'string' ? window.SIM_ROOT : '';

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));

  // ── 다국어(i18n) 도우미 ────────────────────────────────────────────────
  // i18n.js가 먼저 언어를 정해 둔다(URL ?lang= → localStorage → 브라우저 언어 초안 → IP 국가 비동기 보정).
  const I18N = window.SIM_I18N || null;
  // 번역 문자열: 한국어(ko)거나 번역이 없으면 호출부의 한국어 원문을 그대로 쓴다
  const tr = (key, ko) => {
    const v = I18N && I18N.str(key);
    return v == null ? ko : v;
  };
  // 현재 언어의 데이터 번역 묶음 (en·ja·zh-CN·zh-TW) — 한국어면 null
  const tx = () => (I18N ? I18N.data() : null);
  const koClone = (o) => JSON.parse(JSON.stringify(o));
  // 실사 수중 촬영 같은 기포 스프라이트를 한 번 그려 재사용한다.
  // (맑은 유리 같은 몸통 + 가장자리 프레넬 테두리 + 위-왼쪽 스페큘러 하이라이트 + 빛 반대편의 굴절 반사광)
  // (잠수 중에는 세로로 살짝 길쭉한 타원형으로 늘려 그린다)
  function bubbleTexture() {
    const S = 256,
      cx = S / 2,
      cy = S / 2,
      R = S * 0.46;
    const tile = document.createElement('canvas');
    tile.width = tile.height = S;
    const c = tile.getContext('2d');
    if (!c) return tile;
    // 아주 옅은 바깥 광휘
    let gr = c.createRadialGradient(cx, cy, R * 0.82, cx, cy, R * 1.06);
    gr.addColorStop(0, 'rgba(190,240,255,0)');
    gr.addColorStop(0.6, 'rgba(180,236,255,0.1)');
    gr.addColorStop(1, 'rgba(170,230,255,0)');
    c.fillStyle = gr;
    c.beginPath();
    c.arc(cx, cy, R * 1.06, 0, Math.PI * 2);
    c.fill();

    c.save();
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.clip();
    // 몸통: 가운데는 맑고 가장자리로 갈수록 굴절로 밝아지는 물빛
    gr = c.createRadialGradient(cx - R * 0.12, cy - R * 0.12, R * 0.05, cx, cy, R);
    gr.addColorStop(0, 'rgba(205,244,255,0.02)');
    gr.addColorStop(0.52, 'rgba(150,220,245,0.06)');
    gr.addColorStop(0.78, 'rgba(150,222,246,0.16)');
    gr.addColorStop(0.91, 'rgba(198,240,253,0.38)');
    gr.addColorStop(0.965, 'rgba(238,252,255,0.66)');
    gr.addColorStop(1, 'rgba(255,255,255,0.34)');
    c.fillStyle = gr;
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.fill();
    // 빛 반대편(아래-오른쪽) 굴절 반사광 — 가장자리를 따라 밝아지는 초승달
    const ox = cx + R * 0.8,
      oy = cy + R * 0.86;
    const ref = c.createRadialGradient(ox, oy, R * 0.06, ox, oy, R * 1.22);
    ref.addColorStop(0, 'rgba(226,252,255,0.6)');
    ref.addColorStop(0.16, 'rgba(196,244,255,0.42)');
    ref.addColorStop(0.42, 'rgba(160,232,254,0.18)');
    ref.addColorStop(0.75, 'rgba(140,220,250,0.04)');
    ref.addColorStop(1, 'rgba(130,215,250,0)');
    c.fillStyle = ref;
    c.fillRect(cx - R, cy - R, S, S);
    // 내부 위쪽에 은은하게 비친 수면 빛 (끝단 없이 부드럽게 번지는 반사)
    const topRef = c.createRadialGradient(cx - R * 0.06, cy - R * 1.02, R * 0.1, cx - R * 0.06, cy - R * 0.92, R);
    topRef.addColorStop(0, 'rgba(235,252,255,0.05)');
    topRef.addColorStop(0.45, 'rgba(230,250,255,0.26)');
    topRef.addColorStop(0.78, 'rgba(225,250,255,0.12)');
    topRef.addColorStop(1, 'rgba(220,248,255,0)');
    c.fillStyle = topRef;
    c.fillRect(cx - R, cy - R, S, S);
    // 프레넬 테두리 — 전체 가는 테 + 위-왼쪽 주 하이라이트 아크 + 아래-오른쪽 반사 아크
    c.lineCap = 'round';
    const arc = (r, a0, a1, w, col) => {
      c.beginPath();
      c.strokeStyle = col;
      c.lineWidth = w;
      c.arc(cx, cy, r, a0, a1);
      c.stroke();
    };
    arc(R * 0.985, 0, Math.PI * 2, R * 0.02, 'rgba(200,242,255,0.34)');
    arc(R * 0.952, 3.02, 4.22, R * 0.1, 'rgba(205,246,255,0.24)');
    arc(R * 0.965, 3.14, 4.12, R * 0.048, 'rgba(252,255,255,0.95)');
    arc(R * 0.955, 0.28, 1.48, R * 0.075, 'rgba(190,242,255,0.34)');
    arc(R * 0.968, 0.5, 1.3, R * 0.034, 'rgba(240,253,255,0.8)');
    arc(R * 0.905, 0, Math.PI * 2, R * 0.035, 'rgba(190,226,255,0.12)');
    c.restore();
    // 스페큘러 하이라이트 (위-왼쪽) — 또렷한 타원 광점 + 작은 보조 광점
    c.save();
    c.translate(cx - R * 0.36, cy - R * 0.41);
    c.rotate(-0.62);
    const hg = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.25);
    hg.addColorStop(0, 'rgba(255,255,255,0.98)');
    hg.addColorStop(0.34, 'rgba(255,255,255,0.86)');
    hg.addColorStop(0.68, 'rgba(242,252,255,0.28)');
    hg.addColorStop(1, 'rgba(230,250,255,0)');
    c.scale(1, 0.6);
    c.fillStyle = hg;
    c.beginPath();
    c.arc(0, 0, R * 0.25, 0, Math.PI * 2);
    c.fill();
    c.restore();
    const g2 = c.createRadialGradient(cx - R * 0.08, cy - R * 0.6, 0, cx - R * 0.08, cy - R * 0.6, R * 0.1);
    g2.addColorStop(0, 'rgba(255,255,255,0.85)');
    g2.addColorStop(0.6, 'rgba(240,252,255,0.3)');
    g2.addColorStop(1, 'rgba(230,250,255,0)');
    c.fillStyle = g2;
    c.beginPath();
    c.arc(cx - R * 0.08, cy - R * 0.6, R * 0.1, 0, Math.PI * 2);
    c.fill();
    return tile;
  }
  const pearl = bubbleTexture();
  // 작은 기포용 미니 스프라이트 — 작게 줄여도 또렷한 유리 테두리와 하이라이트·반대편 반사광
  const pearlMini = (() => {
    const S = 48,
      cx = S / 2,
      cy = S / 2,
      R = S * 0.4;
    const c0 = document.createElement('canvas');
    c0.width = c0.height = S;
    const c = c0.getContext('2d');
    if (!c) return c0;
    const gr = c.createRadialGradient(cx, cy, R * 0.1, cx, cy, R);
    gr.addColorStop(0, 'rgba(210,245,255,0.03)');
    gr.addColorStop(0.62, 'rgba(175,232,250,0.1)');
    gr.addColorStop(0.88, 'rgba(225,248,255,0.42)');
    gr.addColorStop(0.97, 'rgba(248,255,255,0.78)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr;
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.fill();
    const rg = c.createRadialGradient(cx + R * 0.7, cy + R * 0.75, 0, cx + R * 0.7, cy + R * 0.75, R * 1.1);
    rg.addColorStop(0, 'rgba(230,252,255,0.34)');
    rg.addColorStop(0.5, 'rgba(190,240,255,0.12)');
    rg.addColorStop(1, 'rgba(170,232,255,0)');
    c.save();
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = rg;
    c.fillRect(0, 0, S, S);
    c.restore();
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(250,255,255,0.95)';
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(cx, cy, R * 0.86, 3.2, 4.25);
    c.stroke();
    c.strokeStyle = 'rgba(200,240,255,0.6)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(cx, cy, R * 0.86, 0.4, 1.4);
    c.stroke();
    return c0;
  })();
  // 아주 작은 미세 거품 입자 — 빛을 받아 반짝이는 물속 먼지 같은 기포점
  const speck = (() => {
    const S = 16,
      c0 = document.createElement('canvas');
    c0.width = c0.height = S;
    const c = c0.getContext('2d');
    if (!c) return c0;
    const grad = c.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.35, 'rgba(228,250,255,0.66)');
    grad.addColorStop(0.7, 'rgba(190,240,255,0.2)');
    grad.addColorStop(1, 'rgba(180,235,255,0)');
    c.fillStyle = grad;
    c.fillRect(0, 0, S, S);
    return c0;
  })();
  // 빠르게 솟는 기포 뒤에 은은하게 번지는 물살 잔상 — 가는 선이 아닌 부드러운 물빛 꼬리
  const trailTex = (() => {
    const c0 = document.createElement('canvas');
    c0.width = 32;
    c0.height = 96;
    const c = c0.getContext('2d');
    if (!c) return c0;
    const v = c.createLinearGradient(0, 0, 0, 96);
    v.addColorStop(0, 'rgba(210,248,255,0.55)');
    v.addColorStop(0.45, 'rgba(190,240,255,0.22)');
    v.addColorStop(1, 'rgba(170,230,250,0)');
    c.fillStyle = v;
    c.fillRect(0, 0, 32, 96);
    const h = c.createLinearGradient(0, 0, 32, 0);
    h.addColorStop(0, 'rgba(0,0,0,0)');
    h.addColorStop(0.28, 'rgba(0,0,0,0.45)');
    h.addColorStop(0.5, 'rgba(0,0,0,1)');
    h.addColorStop(0.72, 'rgba(0,0,0,0.45)');
    h.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalCompositeOperation = 'destination-in';
    c.fillStyle = h;
    c.fillRect(0, 0, 32, 96);
    return c0;
  })();
  const spray = [];
  function bigBurst(x, y, n) {
    if (reduceMotion) return;
    for (let i = 0; i < n; i++)
      spray.push({ x, y, start: performance.now(), vx: rand(-120, 120), vy: rand(30, 190), r: rand(2, 9) });
  }
  function surface(canvas) {
    const ctx = canvas.getContext('2d');
    function fit() {
      const d = Math.min(devicePixelRatio, 1.6);
      canvas.width = Math.round(innerWidth * d);
      canvas.height = Math.round(innerHeight * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }
    fit();
    addEventListener('resize', fit);
    return ctx;
  }
  const ambient = surface($('#bubbleCanvas'));
  const dust = Array.from({ length: 140 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    r: i % 8 ? rand(0.5, 1.8) : rand(2, 6),
    speed: rand(4, 25),
    phase: rand(0, 6.28),
  }));
  function drawWater(now) {
    if (document.body.dataset.scene === 'gate') {
      // 입구(해수면·잠수)는 전용 캔버스에 그린다
      drawGate(now);
    } else {
      const c = ambient,
        w = innerWidth,
        h = innerHeight;
      c.clearRect(0, 0, w, h);
      const t = now / 1000;
      for (const p of dust) {
        const x = p.x * w + 13 * Math.sin(p.phase + t * 0.45),
          y = h - ((p.y * h + p.speed * t) % (h + 20)) + 10;
        c.globalAlpha = 0.31 + 0.18 * Math.sin(t * 1.4 + p.phase);
        if (p.r > 2) c.drawImage(pearl, x - p.r, y - p.r, p.r * 2, p.r * 2);
        else {
          c.fillStyle = '#b3f6ff';
          c.beginPath();
          c.arc(x, y, p.r, 0, Math.PI * 2);
          c.fill();
        }
      }
      for (let i = spray.length - 1; i >= 0; i--) {
        const p = spray[i],
          a = (now - p.start) / 1000;
        if (a > 1) {
          spray.splice(i, 1);
          continue;
        }
        c.globalAlpha = 1 - a;
        c.drawImage(pearl, p.x + a * p.vx, p.y - a * p.vy, p.r * 2, p.r * 2);
      }
      c.globalAlpha = 1;
    }
    if (!reduceMotion) requestAnimationFrame(drawWater);
  }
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
    const fx = room ? room.x / MAP_W : 0.5;
    const fy = room ? (room.y * MAP_SY) / MAP_H : 0.5;
    scroller.scrollLeft = scroller.scrollWidth * fx - scroller.clientWidth / 2;
    scroller.scrollTop = scroller.scrollHeight * fy - scroller.clientHeight / 2;
  }

  function setScene(name, opts = {}) {
    if (!SCENES.includes(name)) name = 'gate';
    if (gateBusy) resetGate();
    if (name === currentScene) return;
    const prev = currentScene;
    if (prev === 'world') ending.open = false;
    currentScene = name;
    const el = $('#scene-' + name);
    $$('.scene').forEach((section) => section.classList.toggle('active', section === el));
    document.body.dataset.scene = name;
    $('#topbar').inert = $('#dock').inert = name === 'gate';
    updateDock(name);
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (prev) {
      const focus = name === 'gate' ? gateBtn : el;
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
    // 허브를 떠나면 작은 물방울을 비운다 — 수면으로 돌아갔다 재진입할 때 이전 물방울이 남아 있지 않고
    // 처음부터 다시 아래에서 솟아오르도록(큰 물방울의 등장 연출도 선택자가 풀리며 초기화된다).
    else if (prev === 'hub') $$('.mini-bubble, .bub-shard', bubbleField).forEach((n) => n.remove());
  }

  // 배경음과 효과음은 음량 슬라이더를 공유하되, 음악만 별도로 서서히 올린다.
  const track = $('#bgm'),
    toggle = $('#musicToggle'),
    power = $('#musicPower'),
    volume = $('#musicVolume'),
    volVal = $('#musicVolVal');
  const level = () => Number(volume.value) / 100;
  const entranceSeconds = 3.2;
  let musicChosen = false,
    silentEntry = false,
    audio = null,
    master = null,
    song = null,
    fadeFrame = 0;
  const activeFx = new Set();
  track.volume = level();

  function enableAudio() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    if (!audio) {
      try {
        audio = new Context();
        master = audio.createGain();
        master.gain.value = level();
        master.connect(audio.destination);
        song = audio.createGain();
        song.gain.value = 0;
        song.connect(master);
        audio.createMediaElementSource(track).connect(song);
        track.volume = 1;
      } catch {
        song = null;
        track.volume = level();
      }
    }
    if (audio && audio.state !== 'running') audio.resume().catch(() => {});
  }

  function syncMusic() {
    const playing = !track.paused;
    // 동그란 BGM 버튼: 재생 중이면 밝은 테두리·음파 아이콘·파동, 멈추면 차분한 음소거 아이콘
    toggle.classList.toggle('is-playing', playing);
    toggle.dataset.playing = String(playing);
    // 팝오버 안 ON/OFF 토글의 상태와 번역된 접근성 이름
    power.setAttribute('aria-pressed', String(playing));
    power.setAttribute('aria-label', playing ? tr('js.musicPause', '배경음악 일시정지') : tr('js.musicPlay', '배경음악 재생'));
  }
  function syncVolume() {
    volume.style.setProperty('--fill', volume.value + '%');
    if (volVal) volVal.textContent = volume.value;
  }
  syncVolume();
  // '소리없이 입장': 지금 나고 있던 소리(배경음악·입수음·효과음)를 모두 완전히 멈춘다.
  // 허브에서 듣던 배경음악이 켜진 채 수면으로 돌아와 '소리없이 입장'을 눌러도 소리가 새지 않도록,
  // 미디어 요소는 일시정지하고 Web Audio는 남은 음원을 끊은 뒤 컨텍스트 자체를 멈춰 둔다.
  function silenceAll() {
    cancelAnimationFrame(fadeFrame);
    fadeFrame = 0;
    if (audio && song) {
      song.gain.cancelScheduledValues(audio.currentTime);
      song.gain.setValueAtTime(0, audio.currentTime);
    }
    for (const stop of [...activeFx]) stop(true);
    activeFx.clear();
    if (!track.paused) track.pause();
    if (audio && audio.state === 'running') audio.suspend().catch(() => {});
    syncMusic();
  }
  function setLevel() {
    if (master) master.gain.setTargetAtTime(level(), audio.currentTime, 0.035);
    if (!song && !fadeFrame) track.volume = level();
  }
  async function playMusic(seconds = 0.65) {
    enableAudio();
    cancelAnimationFrame(fadeFrame);
    const fade = song?.gain;
    if (fade) {
      fade.cancelScheduledValues(audio.currentTime);
      fade.setValueAtTime(0.008, audio.currentTime);
    } else track.volume = 0.008 * level();
    try {
      await track.play();
      if (track.paused) return;
      if (fade) {
        // 실제 재생이 시작된 뒤에만 페이드가 진행되어 느린 연결에서도 소리가 튀지 않는다.
        const now = audio.currentTime;
        fade.setValueAtTime(0.008, now);
        for (let i = 1; i <= 32; i++)
          fade.linearRampToValueAtTime(0.008 + 0.992 * smooth(i / 32), now + (seconds * i) / 32);
      } else {
        const start = track.currentTime;
        function rise() {
          const progress = clamp((track.currentTime - start) / seconds);
          track.volume = level() * (0.008 + 0.992 * smooth(progress));
          fadeFrame = progress < 1 && !track.paused ? requestAnimationFrame(rise) : 0;
        }
        rise();
      }
    } catch {
      syncMusic();
    }
  }
  track.addEventListener('play', syncMusic);
  track.addEventListener('pause', syncMusic);
  power.addEventListener('click', () => {
    musicChosen = true;
    silentEntry = false;
    if (!track.paused) {
      track.pause();
      return;
    }
    if (!level()) {
      volume.value = '32';
      syncVolume();
      setLevel();
    }
    playMusic();
  });
  volume.addEventListener('input', () => {
    musicChosen = true;
    silentEntry = false;
    syncVolume();
    setLevel();
    if (!level()) track.pause();
    else if (track.paused) playMusic();
  });

  // 상단 오른쪽 HUD 팝오버 — 동그란 BGM·언어 버튼을 누르면 바로 아래 유리 패널이 열리고,
  // 바깥을 누르거나 Esc로 닫힌다. 한쪽을 열면 다른 쪽은 저절로 닫힌다.
  const hud = $('#hudRight'),
    musicPop = $('#musicPop'),
    langBtn = $('#langBtn'),
    langPop = $('#langSwitch');
  function setPop(pop, btn, open) {
    pop.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  }
  function closeHudPops() {
    setPop(musicPop, toggle, false);
    setPop(langPop, langBtn, false);
  }
  toggle.addEventListener('click', () => {
    const open = musicPop.hidden;
    closeHudPops();
    setPop(musicPop, toggle, open);
  });
  langBtn.addEventListener('click', () => {
    const open = langPop.hidden;
    closeHudPops();
    setPop(langPop, langBtn, open);
  });
  // 언어를 고르면 즉시 팝오버를 닫는다 (같은 클릭에서 i18n.js가 언어를 바꾼다)
  langPop.addEventListener('click', (e) => {
    if (e.target.closest('button[data-lang]')) closeHudPops();
  });
  // 바깥 영역 클릭·터치 또는 Esc로 닫기
  document.addEventListener('pointerdown', (e) => {
    if (hud.contains(e.target)) return;
    closeHudPops();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || (musicPop.hidden && langPop.hidden)) return;
    const fromLang = !langPop.hidden;
    closeHudPops();
    (fromLang ? langBtn : toggle).focus();
  });

  // 짧은 합성 음원을 메모리에 만들고, 재진입이나 장면 전환 시 남은 소리를 정리한다.
  const tau = 2 * Math.PI;
  // attack: 소리가 0에서 1로 올라오는 어택 램프 길이(초). 기본은 아주 짧고(6ms) 잠수 입수음만 길게(0.14s) 준다
  function effect(duration, paint, attack = 0.006) {
    if (!audio || !master || !level()) return null;
    const hz = 24000;
    const buffer = audio.createBuffer(1, Math.ceil(duration * hz), hz);
    const samples = buffer.getChannelData(0);
    function mix(start, length, fn) {
      const first = Math.round(start * hz),
        end = Math.min(samples.length, first + Math.ceil(length * hz));
      for (let i = first; i < end; i++) {
        const t = (i - first) / hz;
        samples[i] += fn(t) * Math.min(1, (end - i) / 240);
      }
    }
    paint(mix);
    const src = audio.createBufferSource(),
      gain = audio.createGain();
    src.buffer = buffer;
    src.connect(gain).connect(master);
    let stopped = false;
    const stop = (hard) => {
      if (stopped) return;
      stopped = true;
      activeFx.delete(stop);
      try {
        gain.gain.cancelScheduledValues(audio.currentTime);
        if (hard) {
          // '소리없이 입장'처럼 즉시 끊어야 할 때는 페이드 없이 바로 0으로
          gain.gain.setValueAtTime(0, audio.currentTime);
          src.stop(audio.currentTime + 0.02);
        } else {
          gain.gain.setTargetAtTime(0, audio.currentTime, 0.012);
          src.stop(audio.currentTime + 0.065);
        }
      } catch {}
    };
    activeFx.add(stop);
    src.onended = () => {
      stopped = true;
      activeFx.delete(stop);
      src.disconnect();
      gain.disconnect();
    };
    // 첫 순간 "확" 튀지 않도록 0.0001에서 부드럽게 올라오는 어택 램프
    const now0 = audio.currentTime;
    if (attack > 0.001) {
      gain.gain.setValueAtTime(0.0001, now0);
      gain.gain.linearRampToValueAtTime(1, now0 + attack);
    }
    src.start();
    return stop;
  }
  function bubble(mix, at, hz, amp, length) {
    mix(at, length, (t) => {
      const p = t / length;
      return amp * Math.sin(tau * hz * t * (1 + 0.37 * p)) * (1 - Math.exp(-90 * p)) * Math.exp(-5.8 * p);
    });
  }
  function popSound(size) {
    enableAudio();
    const pitch = (rand(540, 610) * 30) / size;
    effect(0.24, (mix) => {
      bubble(mix, 0, pitch, 0.097, 0.155);
      bubble(mix, 0.038, pitch * 1.46, 0.024, 0.127);
    });
  }
  // ── 급강하 잠수: 풍덩 입수음 → 쏴아아 물살 → 보글보글 기포 → 심해 울림 ──
  //   터치 순간 "첨벙!" 하고 갑자기 크게 터지지 않도록 — 전체 어택 0.14초 + 성분별 완만한 어택과
  //   낮은 피크, 로우패스로 고역 노이즈 스파이크를 눌러 부드럽게 잠긴다.
  function playDive() {
    return effect(
      DIVE_TOTAL + 0.3,
      (mix) => {
        // 풍덩 — 수면을 뚫는 낮고 묵직한 충격 (완만히 부풀었다가 잦아든다)
        mix(0, 0.6, (t) => {
          const f = 112 * Math.exp(-9.5 * t) + 36;
          const atk = Math.pow(1 - Math.exp(-t * 24), 1.7); // 약 60ms에 걸쳐 천천히 차오른다
          return 0.14 * Math.sin(tau * (f * t + 0.6 * (1 - Math.exp(-32 * t)))) * Math.exp(-5.2 * t) * atk;
        });
        // 쏴아아 — 거센 물살의 노이즈가 아래로 내려갈수록 먹먹해진다
        // (시작 컷오프를 0.42→0.16으로 낮춰 "촤!" 하는 고역 스파이크를 줄이고 0.15초에 걸쳐 부드럽게 차오른다)
        let n1 = 0,
          lp1 = 0,
          lp2 = 0;
        mix(0, 1.4, (t) => {
          n1 = Math.random() * 2 - 1;
          const cut = 0.16 * Math.exp(-2.6 * t) + 0.018;
          lp1 += cut * (n1 - lp1);
          lp2 += 0.055 * (lp1 - lp2);
          const a = Math.min(1, t / 0.15);
          const env = a * a * (3 - 2 * a) * Math.exp(-2.1 * t);
          return 0.22 * env * (lp1 * 0.65 + lp2 * 1.35);
        });
        // 화면을 감싸는 포말처럼 부글부글 터지는 기포 (작게, 조금 늦게 시작)
        bubble(mix, 0.05, 210, 0.03, 0.24);
        bubble(mix, 0.1, 320, 0.024, 0.2);
        for (let i = 0; i < 46; i++) {
          const at = rand(0.08, 1.42);
          bubble(mix, at, rand(270, 1400), rand(0.008, 0.03), rand(0.06, 0.19));
        }
        // 깊어질수록 묵직해지는 물결 울림
        mix(0.18, 1.75, (t) => {
          const env = Math.min(1, t / 0.35) * Math.min(1, Math.max(0, (1.75 - t) / 0.6));
          return 0.055 * env * Math.sin(tau * 52 * t + 0.7 * Math.sin(tau * 1.3 * t)) + 0.03 * env * Math.sin(tau * 38 * t);
        });
      },
      0.14
    );
  }

  const gateBtn = $('#gateBtn'),
    gateHub = $('#scene-hub'),
    gateSilent = $('#gateSilent'),
    surfaceCanvas = $('#surfaceCanvas'),
    sctx = surfaceCanvas.getContext('2d', { alpha: false });

  const HY = 0.6; // 수평선 높이(화면 비율)
  const DIVE_TOTAL = 1.78; // 수면 터치 → 허브 도착까지(초)
  const SINK_T = 0.34; // 수면을 뚫고 들어가는 구간(초)
  const FADE_T = DIVE_TOTAL - 0.36; // 잠수 화면이 서서히 걷히며 허브가 드러나는 시점

  const skyCv = document.createElement('canvas'),
    skyCtx = skyCv.getContext('2d');
  // 멸망한 왕국 실루엣(ruinCv) · 연기가 성벽 뒤로 숨도록 하는 알파 마스크(ruinMaskCv) · 반해상도 연기 캔버스(fxBackCv)
  const ruinCv = document.createElement('canvas'),
    ruinCtx = ruinCv.getContext('2d');
  const ruinMaskCv = document.createElement('canvas'),
    ruinMaskCtx = ruinMaskCv.getContext('2d');
  const fxBackCv = document.createElement('canvas'),
    fxBackCtx = fxBackCv.getContext('2d');
  // 수면선 접촉 띠(섬 밑동이 물에 잠긴 자리)를 그릴 임시 캔버스와 해안선 밀집도(섬 그림자 반사용)
  const contactCv = document.createElement('canvas');
  const SHORE_N = 512;
  let shoreProf = null;
  const seaBuf = document.createElement('canvas'),
    seaCtx = seaBuf.getContext('2d');
  let seaImg = null,
    seaBW = 0,
    seaBH = 0,
    seaScale = 2,
    surfW = 0,
    surfH = 0,
    surfDpr = 1;
  const underCv = document.createElement('canvas'),
    underCtx = underCv.getContext('2d');
  const rayCv = document.createElement('canvas'),
    rayCtx = rayCv.getContext('2d');

  let gateBusy = false,
    gateStart = 0;
  let gateSound = null;

  // 값 노이즈 — 구름·폐허 왕국 능선·암석 결에 쓴다 (정수 해시로 빠르게)
  function ihash(x, y) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function hashN(x, y) {
    if ((x | 0) === x && (y | 0) === y && Math.abs(x) < 1e9 && Math.abs(y) < 1e9) return ihash(x, y);
    return ihash(Math.floor(x * 4096), Math.floor(y * 4096));
  }
  function valueNoise(x, y) {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      xf = x - xi,
      yf = y - yi;
    const u = xf * xf * (3 - 2 * xf),
      v = yf * yf * (3 - 2 * yf);
    const a = hashN(xi, yi),
      b = hashN(xi + 1, yi),
      c = hashN(xi, yi + 1),
      d = hashN(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, oct) {
    let sum = 0,
      amp = 0.5,
      norm = 0;
    for (let i = 0; i < oct; i++) {
      sum += amp * valueNoise(x, y);
      norm += amp;
      x = x * 2.03 + 11.7;
      y = y * 2.03 + 5.3;
      amp *= 0.5;
    }
    return sum / norm;
  }
  function mixStops(stops, k) {
    for (let i = 1; i < stops.length; i++) {
      if (k <= stops[i][0]) {
        const a = stops[i - 1],
          b = stops[i];
        const f = clamp((k - a[0]) / (b[0] - a[0]));
        return [a[1][0] + (b[1][0] - a[1][0]) * f, a[1][1] + (b[1][1] - a[1][1]) * f, a[1][2] + (b[1][2] - a[1][2]) * f];
      }
    }
    return stops[stops.length - 1][1].slice();
  }

  // ── 멸망한 왕국 실사 폐허 실루엣 v2 ─────────────────────────────────────
  //   실제 폐허 사진의 실루엣처럼, 뜯겨 나간 지붕 사이로 드러난 서까래·목조 뼈대, 거칠게 부서진 석재 단면,
  //   기울어 갈라진 탑, 부러진 기둥과 잔해 더미, 바위 능선을 먼 능선 → 본섬 → 앞 잔해의 원근 레이어로 겹쳐 그린다.
  //   창틈·무너진 틈은 실루엣에 뚫은 구멍이라 그 너머 노을 하늘이 그대로 비친다.
  //   (ruinCtx 캔버스 좌표계 · 구조물 크기 K = min(sh, sw*0.86), 높이는 수평선 위로 올라가는 K 배율)
  function paintRuinedKingdom(c, sw, sh, hy) {
    const K = Math.min(sh, sw * 0.86);
    const mx = sw * (sw < sh ? 0.6 : 0.66);
    // 위(꼭대기)는 옅은 청회색 안개 그림자, 아래로 갈수록 수평선 물안개에 녹아드는 빛깔
    // (아득한 원경처럼 대비와 불투명도를 낮춰 하늘의 옅은 청회·노을 안개톤 속으로 스며든다)
    const gradMain = (() => {
      const g = c.createLinearGradient(0, hy - K * 0.24, 0, hy + 2);
      g.addColorStop(0, 'rgba(54, 76, 104, 0.72)');
      g.addColorStop(0.28, 'rgba(74, 98, 124, 0.66)');
      g.addColorStop(0.58, 'rgba(106, 126, 148, 0.56)');
      g.addColorStop(0.84, 'rgba(128, 143, 160, 0.5)');
      g.addColorStop(1, 'rgba(158, 164, 172, 0.4)');
      return g;
    })();
    const gradFar = (() => {
      const g = c.createLinearGradient(0, hy - K * 0.16, 0, hy + 2);
      g.addColorStop(0, 'rgba(84, 104, 128, 0.36)');
      g.addColorStop(0.5, 'rgba(120, 136, 154, 0.3)');
      g.addColorStop(1, 'rgba(182, 182, 180, 0.2)');
      return g;
    })();

    // ── 경로 도우미 ────────────────────────────────────────────────────────
    // 점 목록을 화면 시계 방향으로 맞춰 넣는다 — 겹치는 조각도 구멍 없이 한 덩어리로 합쳐진다(nonzero)
    const addPoly = (pts) => {
      let a = 0;
      for (let i = 0, n = pts.length; i < n; i++) {
        const p = pts[i], q = pts[(i + 1) % n];
        a += p[0] * q[1] - q[0] * p[1];
      }
      const n = pts.length;
      if (a < 0) {
        c.moveTo(pts[n - 1][0], pts[n - 1][1]);
        for (let i = n - 2; i >= 0; i--) c.lineTo(pts[i][0], pts[i][1]);
      } else {
        c.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < n; i++) c.lineTo(pts[i][0], pts[i][1]);
      }
      c.closePath();
    };
    // 구멍은 반대 방향 — nonzero 규칙에서 단단한 실루엣 안에 뚫린 틈이 된다
    const addHole = (pts) => {
      let a = 0;
      for (let i = 0, n = pts.length; i < n; i++) {
        const p = pts[i], q = pts[(i + 1) % n];
        a += p[0] * q[1] - q[0] * p[1];
      }
      const n = pts.length;
      if (a > 0) {
        c.moveTo(pts[n - 1][0], pts[n - 1][1]);
        for (let i = n - 2; i >= 0; i--) c.lineTo(pts[i][0], pts[i][1]);
      } else {
        c.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < n; i++) c.lineTo(pts[i][0], pts[i][1]);
      }
      c.closePath();
    };

    // 노이즈로 거칠게 이어지는 바위 능선 — anchors(꺾인 꼭짓점) 사이를 두 겹 요철로 잇는다
    const ridgePts = (X, Y, anchors, seed, rough) => {
      const pts = [[X(anchors[0][0]), Y(0) + 3]];
      let first = true;
      for (let i = 0; i < anchors.length - 1; i++) {
        const a = anchors[i], b = anchors[i + 1];
        const n = Math.max(1, Math.round((Math.abs(b[0] - a[0]) * K) / 2.4));
        for (let k = first ? 0 : 1; k <= n; k++) {
          first = false;
          const p = k / n, x = a[0] + (b[0] - a[0]) * p, y = a[1] + (b[1] - a[1]) * p;
          const amp = rough * Math.min(1, y * 55 + 0.15);
          const nz = (fbm(x * 46 + seed * 4.7, seed * 2.3, 2) - 0.5) * amp;
          const nz2 = (fbm(x * 150 + seed * 1.3, seed * 0.9 + 4.2, 2) - 0.5) * amp * 0.45;
          pts.push([X(x), Y(Math.max(0, y + nz + nz2))]);
        }
      }
      const e = anchors[anchors.length - 1];
      pts.push([X(e[0]), Y(0) + 3]);
      return pts;
    };

    // 잔해 더미 — 뾰족하게 부서진 각진 돌 조각들이 쌓인 무더기
    const debrisPts = (X, Y, x, y0, w, h, seed) => {
      const n = Math.max(6, Math.round((w * K) / 3.2));
      const pts = [[X(x - w / 2), Y(y0 - 0.002)]];
      for (let i = 0; i <= n; i++) {
        const p = i / n;
        const env = Math.pow(Math.sin(Math.PI * p), 0.62);
        const nz = Math.abs(fbm(p * 7 + seed * 1.9, seed, 2) - 0.5) * 2;
        const nz2 = hashN(i * 3 + 1, Math.floor(seed * 11)) * 0.4;
        pts.push([X(x - w / 2 + p * w), Y(y0 + h * env * (0.3 + 0.7 * (nz * 0.68 + nz2)))]);
      }
      pts.push([X(x + w / 2), Y(y0 - 0.002)]);
      return pts;
    };

    // 부러진 돌기둥 — 주춧돌, 홈결이 살아 있는 몸통, 거칠게 꺾여 나간 윗면 (cap: 남은 머리)
    const column = (X, Y, x, y0, w, h, lean, o) => {
      o = o || {};
      const seed = o.seed || 1.1;
      const cutL = o.cutL == null ? 1 : o.cutL, cutR = o.cutR == null ? cutL : o.cutR;
      const pl = o.plinth == null ? 0.13 : o.plinth;
      const cs = Math.cos(lean || 0), sn = Math.sin(lean || 0);
      const cx = X(x), cy = Y(y0);
      const P = (lx, ly) => [cx + (lx * cs + ly * sn) * K, cy - (-lx * sn + ly * cs) * K];
      const wp = w, hp = h;
      if (pl > 0) {
        addPoly([
          P(-wp * 0.96, 0), P(-wp * 0.96, hp * pl * 0.45), P(-wp * 0.78, hp * pl * 0.45), P(-wp * 0.78, hp * pl),
          P(wp * 0.78, hp * pl), P(wp * 0.78, hp * pl * 0.45), P(wp * 0.96, hp * pl * 0.45), P(wp * 0.96, 0),
        ]);
      }
      const base = pl > 0 ? hp * (pl + 0.018) : 0;
      const cap = o.cap ? 1 : 0;
      const topL = cap ? hp * (cutL - 0.034) : hp * cutL, topR = cap ? hp * (cutR - 0.02) : hp * cutR;
      const pts = [];
      const eN = Math.max(4, Math.round(h * 85));
      // 왼쪽 모서리: 홈결(세로 골)과 미세한 요철
      for (let i = 0; i <= eN; i++) {
        const s = i / eN;
        const fl = (fbm(s * 9 + seed * 3, seed, 2) - 0.5) * wp * 0.14;
        pts.push(P(-wp * (0.47 - 0.04 * s) + fl, base + (topL - base) * s));
      }
      if (cap) {
        // 남아 있는 머리(주두) — 밖으로 퍼진 돌 + 윗면 마구리
        pts.push(P(-wp * 0.68, hp * (cutL - 0.036)));
        pts.push(P(-wp * 0.68, hp * cutL));
        pts.push(P(wp * 0.68, hp * cutR));
        pts.push(P(wp * 0.68, hp * (cutR - 0.036)));
      } else {
        // 꺾여 나간 윗면 — 들쭉날쭉한 단면
        const nT = Math.max(3, Math.round(w * 1100));
        for (let i = 1; i <= nT; i++) {
          const p = i / nT;
          const jt = (hashN(i * 5 + 2, Math.floor(seed * 13)) - 0.5) * hp * 0.075;
          pts.push(P(-wp * 0.43 + wp * 0.86 * p, topL + (topR - topL) * p + jt));
        }
      }
      // 오른쪽 모서리
      for (let i = eN; i >= 0; i--) {
        const s = i / eN;
        const fl = (fbm(s * 9 + seed * 3 + 7.7, seed + 1.9, 2) - 0.5) * wp * 0.14;
        pts.push(P(wp * (0.47 - 0.04 * s) + fl, base + (topR - base) * s));
      }
      addPoly(pts);
    };

    // 목재(서까래·들보) — 가느다란 막대, jag면 끝이 거칠게 꺾여 나간다
    const stick = (X, Y, x0, y0, x1, y1, th, jag) => {
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1e-6;
      const nx = (-dy / len) * th * 0.5, ny = (dx / len) * th * 0.5;
      if (jag) {
        // 거칠게 꺾여 나간 끝 — 바늘처럼 길게 늘어지지 않고 두께만큼만 뾰족하게 남는다
        addPoly([
          [X(x0 + nx), Y(y0 + ny)], [X(x1 + nx * 0.7), Y(y1 + ny * 0.7)],
          [X(x1 + dx * 0.0045 / len), Y(y1 + dy * 0.0045 / len)],
          [X(x1 - nx * 0.5), Y(y1 - ny * 0.5)], [X(x0 - nx), Y(y0 - ny)],
        ]);
      } else {
        addPoly([[X(x0 + nx), Y(y0 + ny)], [X(x1 + nx), Y(y1 + ny)], [X(x1 - nx), Y(y1 - ny)], [X(x0 - nx), Y(y0 - ny)]]);
      }
    };

    // 기와지붕 — 용마루에서 처마로 흐르는 오목한 곡선과 위로 젖힌 처마 끝, 들쭉날쭉한 기와 끝단
    //   tear: 오른쪽이 뜯겨 나간 지붕 { xr, xe, teeth } — 용마루 끝에서 톱니처럼 계단져 내려앉은 단면
    const roof = (X, Y, x, eave, W, rise, up, rh, tear, o) => {
      o = o || {};
      const tile = o.tile == null ? 0.0019 : o.tile;
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const p = i / 12;
        pts.push([X(x - W + (W - rh) * p), Y(eave + up + (rise - up) * Math.pow(p, 2.1))]);
      }
      if (tear) {
        const span = tear.xe - tear.xr, teeth = tear.teeth || 4;
        for (let i = 0; i < teeth; i++) {
          const f0 = i / teeth, f1 = (i + 1) / teeth;
          const yT = 1 - f0 * 0.95;
          pts.push([X(tear.xr + span * (f0 + 0.34 / teeth)), Y(eave + rise * (yT - 0.015))]);
          pts.push([X(tear.xr + span * (f0 + 0.52 / teeth)), Y(eave + rise * Math.max(0.03, yT - 0.27 - 0.05 * Math.sin(i * 2.1 + 1)))]);
          pts.push([X(tear.xr + span * f1), Y(eave + rise * (yT - 0.2))]);
        }
        pts.push([X(tear.xe), Y(eave - rise * 0.05)]);
        const n = o.tiles || Math.max(8, Math.round(W * 640));
        for (let i = 1; i <= n; i++) {
          const t = i / n;
          const xx = tear.xe + (x - W - tear.xe) * t;
          const rel = Math.min(1, Math.abs((xx - x) / W));
          const yy = eave + up * Math.pow(rel, 2.7) - (i < n ? (i % 2 ? tile : 0) : 0);
          pts.push([X(xx), Y(yy)]);
        }
      } else {
        for (let i = 1; i <= 12; i++) {
          const p = i / 12;
          pts.push([X(x + rh + (W - rh) * p), Y(eave + up + (rise - up) * Math.pow(1 - p, 2.1))]);
        }
        const n = o.tiles || Math.max(8, Math.round(W * 640));
        for (let i = 1; i <= n; i++) {
          const t = i / n;
          const q = 1 - 2 * t;
          const xx = x + W * q;
          const yy = eave + up * Math.pow(Math.abs(q), 2.7) - (i < n ? (i % 2 ? tile : 0) : 0);
          pts.push([X(xx), Y(yy)]);
        }
      }
      addPoly(pts);
    };

    // 성가퀴(총안) 성벽 — 돌덩이 칸마다 높이가 들쭉날쭉, breach 구간은 낮게 부서져 내린다
    const wall = (X, Y, x0, x1, yTop, yBot, o) => {
      o = o || {};
      const bw = o.bw || 0.0078, mh = o.mh || 0.0072, notch = o.notch || 0.004;
      const seed = o.seed || 1.3, jag = o.jag || 0.0013;
      const pts = [[X(x0), Y(yBot)], [X(x0), Y(yTop)]];
      let i = 0, x = x0;
      while (x < x1 - 1e-6) {
        const xe = Math.min(x1, x + bw);
        const h = hashN(i * 7 + 3, Math.floor(seed * 17));
        let top;
        if (o.breach && (x + xe) / 2 > o.breach[0] && (x + xe) / 2 < o.breach[1]) top = yTop - (o.bh || 0.016) * (0.72 + h * 0.5);
        else if (i % 2 === 0) top = yTop + mh * (0.74 + h * 0.26);
        else top = yTop - notch * (0.2 + h * 0.75);
        const j1 = (hashN(i * 5 + 1, Math.floor(seed * 31)) - 0.5) * jag;
        const j2 = (hashN(i * 5 + 9, Math.floor(seed * 31)) - 0.5) * jag;
        pts.push([X(x + 0.0004), Y(top + j1)]);
        pts.push([X(xe - 0.0004), Y(top + j2)]);
        x = xe;
        i++;
      }
      pts.push([X(x1), Y(yTop)], [X(x1), Y(yBot)]);
      addPoly(pts);
    };

    // 아치 창틈 — 밑은 수평, 위는 둥근(또는 뾰족한) 아치 (P: 로컬K좌표→화면px, cy: 밑변 높이, hh: 전체 높이)
    const archHole = (P, cx, cy, hw, hh, pointed) => {
      const sh0 = cy + hh * (pointed ? 0.56 : 0.6);
      const pts = [P(cx - hw, cy), P(cx + hw, cy), P(cx + hw, sh0)];
      const n = pointed ? 6 : 8;
      for (let i = 1; i < n; i++) {
        const a = Math.PI * (i / n);
        const px = Math.cos(a) * hw;
        const py = pointed ? sh0 + hh * 0.44 * Math.pow(Math.sin(a), 0.86) : sh0 + hh * 0.4 * Math.sin(a);
        pts.push(P(cx + px, py));
      }
      pts.push(P(cx - hw, sh0));
      return pts;
    };

    // 기울어 갈라진 석탑 — 돌켜마다 들쭉날쭉한 모서리, 옆이 뜯겨 나간 홈, 톱니처럼 부러진 꼭대기, 아치 창틈
    const stoneTower = (X, Y, o) => {
      const w = o.w, h = o.h, lean = o.lean || 0, seed = o.seed || 4.4;
      const cs = Math.cos(lean), sn = Math.sin(lean);
      const cx = X(o.x), cy = Y(o.y0);
      const P = (lx, ly) => [cx + (lx * cs + ly * sn) * K, cy - (-lx * sn + ly * cs) * K];
      const top = o.top;
      const topL = top[0][1], topR = top[top.length - 1][1];
      const ph = o.plinth == null ? 0.011 : o.plinth;
      const pts = [P(-w * 0.63, 0), P(-w * 0.63, ph * 0.45), P(-w * 0.57, ph * 0.45), P(-w * 0.57, ph), P(-w * 0.5, ph)];
      const rows = Math.max(10, Math.round(h * 230));
      const sd = Math.floor(seed * 13);
      for (let i = 0; i <= rows; i++) {
        const s = i / rows;
        const ly = ph + (topL - ph) * s;
        let lx = -w * 0.5 * (1 - 0.06 * s) - ((i % 2 ? 0.0011 : -0.0005) + (hashN(i * 3 + 1, sd) - 0.5) * 0.0036);
        if (o.gougeL && s > o.gougeL[0] && s < o.gougeL[1]) {
          const g = Math.sin(Math.PI * ((s - o.gougeL[0]) / (o.gougeL[1] - o.gougeL[0])));
          lx += o.gougeL[2] * Math.pow(g, 0.45);
        }
        pts.push(P(lx, ly));
      }
      for (let i = 1; i < top.length - 1; i++) pts.push(P(top[i][0] * w, top[i][1]));
      for (let i = rows; i >= 0; i--) {
        const s = i / rows;
        const ly = ph + (topR - ph) * s;
        let lx = w * 0.5 * (1 - 0.06 * s) + ((i % 2 ? 0.0011 : -0.0005) + (hashN(i * 3 + 7, sd) - 0.5) * 0.0036);
        if (o.gougeR && s > o.gougeR[0] && s < o.gougeR[1]) {
          const g = Math.sin(Math.PI * ((s - o.gougeR[0]) / (o.gougeR[1] - o.gougeR[0])));
          lx -= o.gougeR[2] * Math.pow(g, 0.45);
        }
        pts.push(P(lx, ly));
      }
      pts.push(P(w * 0.5, ph), P(w * 0.57, ph), P(w * 0.57, ph * 0.45), P(w * 0.63, ph * 0.45), P(w * 0.63, 0));
      return { pts, P };
    };

    // ── 0. 본섬 뒤로 아득히 겹친 먼 능선 (옅은 물안개 겹) ──
    {
      const X = (x) => mx + K * 0.05 + x * K;
      const Y = (y) => hy - y * K;
      c.save();
      c.globalAlpha = 0.82;
      c.fillStyle = gradFar;
      c.beginPath();
      addPoly(
        ridgePts(
          X, Y,
          [
            [-0.4, 0], [-0.36, 0.014], [-0.33, 0.026], [-0.305, 0.024], [-0.275, 0.044], [-0.25, 0.042], [-0.215, 0.06], [-0.19, 0.056],
            [-0.155, 0.075], [-0.12, 0.066], [-0.085, 0.083], [-0.05, 0.07], [-0.01, 0.088], [0.03, 0.072], [0.07, 0.082], [0.105, 0.066],
            [0.14, 0.076], [0.17, 0.06], [0.2, 0.068], [0.235, 0.052], [0.27, 0.058], [0.3, 0.04], [0.335, 0.046], [0.37, 0.026], [0.4, 0],
          ],
          3.9,
          0.012
        )
      );
      // 먼 능선 위 아득한 망루 단 둘 — 아주 옅지만 밑동은 능선 몸체 속에 깊이 박아 허공에 뜨지 않게
      stick(X, Y, -0.064, 0.02, -0.062, 0.112, 0.007, 0);
      stick(X, Y, 0.222, 0.02, 0.225, 0.086, 0.006, 0);
      c.fill();
      c.restore();
    }

    // ── 1. 오른쪽 끝 섬: 기운 탑 하나와 부러진 성벽이 남은 폐허 ──
    {
      const X = (x) => sw * 0.945 + x * K;
      const Y = (y) => hy - y * K;
      c.save();
      c.globalAlpha = 0.76;
      c.fillStyle = gradMain;
      c.beginPath();
      addPoly(
        ridgePts(
          X, Y,
          [
            [-0.125, 0], [-0.112, 0.014], [-0.1, 0.009], [-0.088, 0.026], [-0.076, 0.022], [-0.062, 0.036], [-0.05, 0.03], [-0.036, 0.042],
            [-0.02, 0.036], [0.0, 0.04], [0.02, 0.036], [0.04, 0.042], [0.055, 0.034], [0.07, 0.038], [0.082, 0.022], [0.094, 0.026], [0.108, 0.01], [0.125, 0],
          ],
          12.3,
          0.0045
        )
      );
      const tw = stoneTower(X, Y, {
        x: 0.026, y0: 0.036, w: 0.03, h: 0.066, lean: -0.1, seed: 4.4,
        top: [[-0.38, 0.05], [-0.3, 0.062], [-0.16, 0.058], [-0.04, 0.066], [0.1, 0.044], [0.24, 0.048], [0.38, 0.03]],
        gougeR: [0.42, 0.7, 0.004],
      });
      addPoly(tw.pts);
      wall(X, Y, -0.05, -0.008, 0.03, 0.03, { bw: 0.0068, mh: 0.0055, notch: 0.003, seed: 5.6, breach: [-0.03, -0.018] });
      column(X, Y, -0.066, 0.03, 0.0052, 0.026, -0.04, { seed: 2.9, cutL: 0.8, cutR: 0.55 });
      column(X, Y, 0.064, 0.034, 0.005, 0.022, 0.1, { seed: 3.7, cutL: 0.72, cutR: 0.92 });
      addPoly(debrisPts(X, Y, -0.024, 0.028, 0.03, 0.008, 2.2));
      // 탑 꼭대기 봉우리 안에 밑동이 박힌 깃대
      stick(X, Y, 0.019, 0.093, 0.030, 0.132, 0.003, 0);
      c.fill();
      c.restore();
    }

    // ── 2. 가운데 먼 섬: 물안개에 거의 잠긴 낮은 폐허 능선과 무너진 홍예문 ──
    {
      const X = (x) => sw * 0.445 + x * K;
      const Y = (y) => hy - y * K;
      c.save();
      c.globalAlpha = 0.66;
      c.fillStyle = gradMain;
      c.beginPath();
      addPoly(
        ridgePts(
          X, Y,
          [
            [-0.075, 0], [-0.062, 0.011], [-0.05, 0.007], [-0.036, 0.02], [-0.022, 0.014], [-0.006, 0.022], [0.008, 0.017], [0.022, 0.023],
            [0.036, 0.013], [0.052, 0.01], [0.064, 0.004], [0.075, 0],
          ],
          5.2,
          0.003
        )
      );
      // 무너진 홍예문 — 기둥 두 개에 아치가 반만 남았다 (아래는 뚫린 문)
      column(X, Y, 0.0, 0.017, 0.005, 0.026, 0, { seed: 1.9, cutL: 1, cutR: 0.94, plinth: 0 });
      column(X, Y, 0.02, 0.017, 0.005, 0.022, 0.03, { seed: 2.4, cutL: 1, cutR: 0.9, plinth: 0 });
      stick(X, Y, -0.003, 0.038, 0.022, 0.038, 0.0044, 1);
      // 밑동을 능선 속에 깊이 박아 뜨지 않게 (능선 요철이 움푹해도 기둥 밑이 떠 보이지 않는다)
      column(X, Y, -0.026, 0.01, 0.0048, 0.029, 0.08, { seed: 3.1, cutL: 0.7, cutR: 0.95, plinth: 0 });
      addPoly(debrisPts(X, Y, 0.012, 0.017, 0.03, 0.007, 4.1));
      c.fill();
      c.restore();
    }

    // ── 3. 왼편 섬: 잔벽만 남은 망루와 기운 기둥들, 찢어진 깃발 ──
    {
      const X = (x) => sw * 0.155 + x * K;
      const Y = (y) => hy - y * K;
      c.save();
      c.globalAlpha = 0.8;
      c.fillStyle = gradMain;
      c.beginPath();
      addPoly(
        ridgePts(
          X, Y,
          [
            [-0.175, 0], [-0.162, 0.012], [-0.15, 0.008], [-0.136, 0.025], [-0.122, 0.019], [-0.108, 0.033], [-0.094, 0.028], [-0.078, 0.038],
            [-0.05, 0.038], [-0.02, 0.04], [0.02, 0.038], [0.045, 0.04], [0.066, 0.037], [0.08, 0.041], [0.094, 0.026], [0.108, 0.03],
            [0.122, 0.012], [0.136, 0.015], [0.152, 0.006], [0.175, 0],
          ],
          7.4,
          0.0048
        )
      );
      const G = 0.038;
      // 잔벽만 남은 망루 — 위가 무너져 내린 단면
      const tw = stoneTower(X, Y, {
        x: -0.052, y0: G, w: 0.03, h: 0.055, lean: -0.11, seed: 9.2,
        top: [[-0.38, 0.046], [-0.22, 0.055], [-0.08, 0.04], [0.06, 0.046], [0.2, 0.03], [0.38, 0.022]],
        gougeL: [0.3, 0.62, 0.0035],
      });
      addPoly(tw.pts);
      // 기둥 세 개 — 하나는 꺾이고 하나는 기울고 하나는 부러져 짧다
      column(X, Y, 0.008, G, 0.0055, 0.028, 0, { seed: 1.4, cutL: 1, cutR: 0.92 });
      column(X, Y, 0.024, G, 0.0055, 0.026, 0.16, { seed: 2.2, cutL: 1, cutR: 0.62 });
      column(X, Y, 0.04, G, 0.0055, 0.018, 0.02, { seed: 3.3, cutL: 0.62, cutR: 0.95 });
      wall(X, Y, 0.052, 0.104, G + 0.011, G - 0.004, { bw: 0.0076, mh: 0.006, notch: 0.0036, seed: 7.1, breach: [0.066, 0.084] });
      addPoly(debrisPts(X, Y, 0.075, G - 0.002, 0.028, 0.008, 5.3));
      addPoly(debrisPts(X, Y, -0.02, G - 0.002, 0.03, 0.008, 6.6));
      // 망루 꼭대기에서 첫 기둥머리로 걸쳐 내려앉은 부러진 들보 (양 끝이 망루·기둥에 붙는다)
      stick(X, Y, -0.0645, G + 0.048, 0.008, G + 0.03, 0.0038, 1);
      // 망루 꼭대기 안에 밑동이 박힌 채 기운 깃대
      stick(X, Y, -0.0615, G + 0.042, -0.062, G + 0.088, 0.0032, 0);
      c.fill();
      c.restore();
    }

    // ── 4. 본섬: 폐허가 된 왕국의 중심 성채 ──
    {
      const X = (x) => mx + x * K;
      const Y = (y) => hy - y * K;
      c.save();
      c.fillStyle = gradMain;
      c.beginPath();

      // 4-1. 뾰족하게 솟은 바위와 깎여 나간 절벽이 이어지는 폐허 능선
      addPoly(
        ridgePts(
          X, Y,
          [
            [-0.362, 0], [-0.354, 0.01], [-0.347, 0.018], [-0.341, 0.013], [-0.333, 0.026], [-0.326, 0.022], [-0.318, 0.035], [-0.311, 0.03],
            [-0.303, 0.044], [-0.296, 0.04], [-0.288, 0.052], [-0.28, 0.056], [-0.24, 0.055], [-0.2, 0.057], [-0.16, 0.056], [-0.12, 0.057],
            [-0.08, 0.055], [-0.04, 0.057], [0.0, 0.056], [0.04, 0.057], [0.08, 0.055], [0.12, 0.056], [0.16, 0.057], [0.2, 0.055],
            [0.232, 0.056], [0.244, 0.048], [0.252, 0.051], [0.258, 0.04], [0.266, 0.044], [0.272, 0.03], [0.281, 0.033], [0.288, 0.02],
            [0.297, 0.024], [0.304, 0.012], [0.315, 0.016], [0.323, 0.007], [0.335, 0.009], [0.345, 0], [0.362, 0],
          ],
          2.3,
          0.005
        )
      );
      const G = 0.056; // 성채가 앉은 고원 높이

      // 4-2. 왼편 회랑 터 — 부러지고 기울어진 돌기둥들, 쓰러진 기둥 조각, 남은 들보
      column(X, Y, -0.287, G, 0.0072, 0.04, -0.02, { seed: 1.3, cap: 1, cutL: 0.94, cutR: 0.9 });
      column(X, Y, -0.271, G, 0.0072, 0.023, 0.02, { seed: 2.1, cutL: 0.86, cutR: 0.52 });
      column(X, Y, -0.256, G, 0.0076, 0.054, 0, { seed: 3.4, cap: 1, cutL: 1, cutR: 0.96 });
      // 두 기둥 머리(주두)에 걸쳐진 낡은 들보(인방) — 양 끝이 기둥머리 위에 얹혀 있다
      stick(X, Y, -0.2915, G + 0.0355, -0.254, G + 0.0475, 0.0058, 1);
      column(X, Y, -0.24, G, 0.0072, 0.034, 0.08, { seed: 4.7, cutL: 0.8, cutR: 0.98 });
      // 쓰러진 기둥 — 땅에 누운 원통이 옆 기둥 밑동에 걸쳐 있다
      stick(X, Y, -0.229, G + 0.0015, -0.196, G + 0.006, 0.0085, 1);
      column(X, Y, -0.212, G, 0.007, 0.026, 0.03, { seed: 5.2, cutL: 0.92, cutR: 0.6 });
      column(X, Y, -0.196, G, 0.007, 0.037, -0.03, { seed: 6.1, cutL: 1, cutR: 0.72 });
      column(X, Y, -0.181, G, 0.007, 0.019, 0.04, { seed: 7.3, cutL: 0.74, cutR: 0.9 });
      addPoly(debrisPts(X, Y, -0.245, G - 0.002, 0.1, 0.011, 3.3));

      // 4-3. 무너진 대전각 — 기단·몸체·뜯겨 나간 팔작지붕, 드러난 서까래와 목조 뼈대
      const hx = -0.075;
      // 기단(2단 돌대)과 앞 계단
      addPoly([[X(hx - 0.09), Y(G - 0.004)], [X(hx - 0.09), Y(G + 0.008)], [X(hx + 0.097), Y(G + 0.008)], [X(hx + 0.097), Y(G - 0.004)]]);
      addPoly([[X(hx - 0.082), Y(G + 0.006)], [X(hx - 0.082), Y(G + 0.016)], [X(hx + 0.088), Y(G + 0.016)], [X(hx + 0.082), Y(G + 0.006)]]);
      addPoly([[X(hx - 0.108), Y(G - 0.002)], [X(hx - 0.108), Y(G + 0.005)], [X(hx - 0.09), Y(G + 0.005)], [X(hx - 0.09), Y(G - 0.002)]]);
      addPoly([[X(hx - 0.1), Y(G + 0.003)], [X(hx - 0.1), Y(G + 0.011)], [X(hx - 0.084), Y(G + 0.011)], [X(hx - 0.084), Y(G + 0.003)]]);
      // 몸체 벽 — 왼쪽은 서 있고 오른쪽은 터져 내려앉았다 (계단진 부서진 윗면)
      addPoly([
        [X(hx - 0.078), Y(G + 0.014)], [X(hx - 0.078), Y(G + 0.06)],
        [X(hx - 0.046), Y(G + 0.06)], [X(hx - 0.043), Y(G + 0.052)], [X(hx - 0.03), Y(G + 0.054)], [X(hx - 0.028), Y(G + 0.042)],
        [X(hx - 0.014), Y(G + 0.045)], [X(hx - 0.011), Y(G + 0.036)], [X(hx + 0.006), Y(G + 0.039)], [X(hx + 0.01), Y(G + 0.028)],
        [X(hx + 0.026), Y(G + 0.031)], [X(hx + 0.03), Y(G + 0.022)], [X(hx + 0.058), Y(G + 0.025)], [X(hx + 0.078), Y(G + 0.018)],
        [X(hx + 0.08), Y(G + 0.014)],
      ]);
      // 남아 있는 왼쪽 지붕 — 용마루에서 오른쪽이 뜯겨 나가 톱니처럼 내려앉았다
      roof(X, Y, hx - 0.014, G + 0.058, 0.077, 0.044, 0.009, 0.031, { xr: hx - 0.004, xe: hx + 0.03, teeth: 4 });
      // 용마루 위 부러진 치미(망와) — 꼬리처럼 말린 장식 하나
      addPoly([[X(hx - 0.043), Y(G + 0.102)], [X(hx - 0.046), Y(G + 0.112)], [X(hx - 0.041), Y(G + 0.118)], [X(hx - 0.038), Y(G + 0.111)], [X(hx - 0.038), Y(G + 0.103)]]);
      // 용마루에 비스듬히 꽂혀 부러진 깃대 — 밑동이 용마루 기와 속으로 깊이 박혀 있고 끝에 찢어진 큰 깃발이 걸려 있다
      stick(X, Y, -0.111, 0.146, -0.1055, 0.2045, 0.0034, 0);
      // 뜯겨 나간 지붕 단면 — 지붕 몸체 안쪽에서 시작해 뜯긴 가장자리 밖으로만 자투리처럼 뻗어 나온 부러진 서까래들
      stick(X, Y, -0.085, 0.151, -0.062, 0.141, 0.0024, 1);
      stick(X, Y, -0.078, 0.14, -0.056, 0.132, 0.0022, 1);
      stick(X, Y, -0.072, 0.13, -0.049, 0.122, 0.0022, 1);
      stick(X, Y, -0.063, 0.12, -0.041, 0.114, 0.0024, 1);
      stick(X, Y, -0.058, 0.118, -0.042, 0.111, 0.002, 1);
      // 뜯긴 지붕 몸체 안쪽에서 안쪽 기둥머리로 내려앉은 도리와 들보 — 지붕과 기둥을 잇는다
      stick(X, Y, -0.086, 0.15, -0.0075, 0.112, 0.0042, 0);
      stick(X, Y, -0.07, 0.14, -0.0225, 0.087, 0.0036, 1);
      // 부러진 몸체 벽 위쪽 단에서 짧은 기둥머리로 기대어 걸친 들보
      stick(X, Y, -0.045, G + 0.021, -0.0225, 0.087, 0.004, 1);
      // 안쪽까지 남은 기둥들 — 몇 개는 부러져 반만 남았다
      column(X, Y, hx + 0.018, G + 0.014, 0.0062, 0.05, 0.02, { seed: 8.1, cutL: 0.9, cutR: 0.66, plinth: 0 });
      column(X, Y, hx + 0.034, G + 0.014, 0.0062, 0.034, 0.04, { seed: 8.8, cutL: 0.6, cutR: 0.9, plinth: 0 });
      column(X, Y, hx + 0.052, G + 0.012, 0.006, 0.028, 0.02, { seed: 9.4, cutL: 0.8, cutR: 0.5, plinth: 0 });
      column(X, Y, hx + 0.068, G + 0.01, 0.006, 0.05, -0.015, { seed: 9.9, cutL: 0.95, cutR: 0.85, plinth: 0 });
      // 앞쪽에 서 있던 기둥 — 지붕을 잃고 홀로 남은 것
      column(X, Y, hx - 0.052, G + 0.014, 0.0064, 0.046, 0, { seed: 10.6, cap: 1, cutL: 0.98, cutR: 0.95, plinth: 0 });
      column(X, Y, hx - 0.03, G + 0.014, 0.0064, 0.044, 0.01, { seed: 11.2, cutL: 0.86, cutR: 0.7, plinth: 0 });
      // 무너진 기와·돌 잔해 더미
      addPoly(debrisPts(X, Y, hx + 0.045, G + 0.012, 0.06, 0.02, 4.6));
      addPoly(debrisPts(X, Y, hx + 0.01, G + 0.014, 0.03, 0.01, 6.2));
      // 뚫린 창틈(무너진 벽 구멍)과 노을빛 창 — 실루엣에 뚫는다
      const hallSlit = [[X(hx - 0.068), Y(G + 0.046)], [X(hx - 0.056), Y(G + 0.046)], [X(hx - 0.057), Y(G + 0.04)], [X(hx - 0.059), Y(G + 0.032)], [X(hx - 0.069), Y(G + 0.034)], [X(hx - 0.068), Y(G + 0.04)]];
      const hallA1 = archHole((lx, ly) => [X(hx + lx), Y(G + ly)], 0.0, 0.018, 0.0085, 0.02, true);
      const hallA2 = archHole((lx, ly) => [X(hx + lx), Y(G + ly)], 0.02, 0.018, 0.0075, 0.016, true);
      addHole(hallSlit);
      addHole(hallA1);
      addHole(hallA2);

      // 4-4. 기울어 갈라진 성채 탑 — 꼭대기는 톱니처럼 부러지고, 옆벽이 뜯겨 나가 홈이 패었다
      const tx = 0.052, tLean = 0.095, tG = G;
      const tower = stoneTower(X, Y, {
        x: tx, y0: tG, w: 0.06, h: 0.15, lean: tLean, seed: 4.4,
        top: [[-0.5, 0.129], [-0.43, 0.14], [-0.36, 0.126], [-0.28, 0.131], [-0.2, 0.114], [-0.11, 0.119], [-0.02, 0.101], [0.07, 0.106], [0.16, 0.09], [0.25, 0.095], [0.34, 0.077], [0.43, 0.082], [0.5, 0.062]],
        gougeL: [0.3, 0.46, 0.0038],
        gougeR: [0.62, 0.78, 0.0034],
      });
      addPoly(tower.pts);
      const TP = tower.P;
      // 탑의 아치 창틈 두 개 — 위 창은 온전하고, 아래 창은 살짝 무너진 모양
      const twWin = archHole(TP, -0.005, 0.062, 0.0055, 0.028, true);
      addHole(twWin);
      const twLow = archHole(TP, 0.007, 0.026, 0.0048, 0.022, true);
      addHole(twLow);
      // 탑에 붙은 작은 부벽(곁탑) — 꼭대기가 부러져 낮다
      const twx = tx - 0.036;
      addPoly([[X(twx - 0.011), Y(G - 0.002)], [X(twx - 0.01), Y(G + 0.04)], [X(twx - 0.006), Y(G + 0.05)], [X(twx - 0.002), Y(G + 0.036)], [X(twx + 0.003), Y(G + 0.042)], [X(twx + 0.006), Y(G + 0.016)], [X(twx + 0.012), Y(G + 0.012)], [X(twx + 0.014), Y(G - 0.002)]]);
      addPoly(debrisPts(X, Y, tx - 0.04, G - 0.002, 0.045, 0.014, 7.7));
      addPoly(debrisPts(X, Y, tx + 0.03, G - 0.002, 0.04, 0.012, 8.4));

      // 4-5. 탑과 문루를 잇는 부서진 성벽 — 성가퀴가 들쭉날쭉, 한 곳은 무너져 틈이 났다
      // 뒤쪽의 더 높은 잔벽(원근 겹)
      wall(X, Y, 0.078, 0.116, G + 0.036, G, { bw: 0.008, mh: 0.0075, notch: 0.0045, seed: 3.1, jag: 0.0022, breach: [0.088, 0.102] });
      wall(X, Y, 0.078, 0.132, G + 0.02, G - 0.006, { bw: 0.008, mh: 0.0072, notch: 0.0042, seed: 3.6, breach: [0.094, 0.112] });
      addPoly(debrisPts(X, Y, 0.103, G - 0.002, 0.034, 0.013, 3.9));
      wall(X, Y, 0.174, 0.19, G + 0.015, G - 0.004, { bw: 0.0076, mh: 0.006, notch: 0.0036, seed: 5.1, breach: [0.183, 0.19] });
      wall(X, Y, -0.253, -0.23, G + 0.012, G - 0.004, { bw: 0.0074, mh: 0.0062, notch: 0.0036, seed: 6.4, breach: [-0.246, -0.236] });

      // 4-6. 문루 터 — 두 겹 기와지붕이 뜯겨 날아가 기둥과 창방 뼈대만 남은 문대, 아래 홍예문으로 노을이 비친다
      const gx = 0.146;
      // 돌로 쌓은 문대(성문 기단)
      addPoly([[X(gx - 0.037), Y(G - 0.006)], [X(gx - 0.037), Y(G + 0.017)], [X(gx - 0.033), Y(G + 0.021)], [X(gx + 0.033), Y(G + 0.021)], [X(gx + 0.037), Y(G + 0.017)], [X(gx + 0.037), Y(G - 0.006)]]);
      const gateArch = archHole((lx, ly) => [X(gx + lx), Y(G + ly)], 0, 0.003, 0.0125, 0.017, true);
      addHole(gateArch);
      // 문루 기둥 네 개 — 지붕을 잃고 부러진 기둥 끝만 남았다 (오른쪽 기둥은 살짝 기울어 있다)
      column(X, Y, gx - 0.028, G + 0.02, 0.0052, 0.026, 0, { seed: 1.6, plinth: 0, cutL: 0.97, cutR: 0.9 });
      column(X, Y, gx - 0.01, G + 0.02, 0.0052, 0.025, 0, { seed: 2.6, plinth: 0, cutL: 0.95, cutR: 0.78 });
      column(X, Y, gx + 0.01, G + 0.02, 0.0052, 0.025, 0, { seed: 3.6, plinth: 0, cutL: 0.9, cutR: 0.7 });
      column(X, Y, gx + 0.028, G + 0.02, 0.0052, 0.027, 0.035, { seed: 4.6, plinth: 0, cutL: 0.98, cutR: 0.9 });
      // 기둥머리에 걸쳐진 낡은 창방(들보) — 지붕 대신 남은 뼈대, 오른쪽 마디가 부러져 꺾여 내려앉았다
      stick(X, Y, gx - 0.0345, G + 0.0435, gx + 0.012, G + 0.0435, 0.0054, 1);
      stick(X, Y, gx + 0.01, G + 0.0445, gx + 0.032, G + 0.0435, 0.0048, 1);
      // 지붕이 뜯겨 나간 자리 — 창방 위로 뻗다 부러진 서까래·도리 토막들
      stick(X, Y, gx - 0.025, G + 0.043, gx - 0.029, G + 0.062, 0.0022, 1);
      stick(X, Y, gx - 0.016, G + 0.044, gx - 0.009, G + 0.058, 0.0022, 1);
      stick(X, Y, gx - 0.005, G + 0.044, gx + 0.002, G + 0.066, 0.0024, 1);
      stick(X, Y, gx + 0.005, G + 0.044, gx + 0.013, G + 0.056, 0.0022, 1);
      // 부러진 창방에서 기둥 사이로 비스듬히 내려앉은 서까래 하나
      stick(X, Y, gx + 0.0125, G + 0.044, gx + 0.024, G + 0.0205, 0.0024, 1);
      // 문대 위에 떨어진 기와·돌 잔해와 부러진 목재 조각
      addPoly(debrisPts(X, Y, gx + 0.012, G + 0.02, 0.032, 0.009, 12.6));
      stick(X, Y, gx - 0.031, G + 0.0225, gx - 0.013, G + 0.027, 0.0038, 1);

      // 4-7. 오른쪽 성채 — 무너진 모퉁이 망루와 잔벽, 부러진 기둥, 바람에 기운 깃대
      const sx0 = 0.203;
      const stump = stoneTower(X, Y, {
        x: sx0, y0: G, w: 0.036, h: 0.062, lean: -0.055, seed: 6.8,
        top: [[-0.4, 0.048], [-0.28, 0.056], [-0.14, 0.046], [0.0, 0.05], [0.14, 0.034], [0.28, 0.038], [0.4, 0.024]],
        gougeL: [0.25, 0.52, 0.0045],
      });
      addPoly(stump.pts);
      wall(X, Y, 0.223, 0.243, G + 0.014, G - 0.004, { bw: 0.0074, mh: 0.0062, notch: 0.0036, seed: 8.8, breach: [0.231, 0.239] });
      column(X, Y, 0.225, G, 0.0064, 0.03, 0.06, { seed: 12.1, cutL: 0.92, cutR: 0.6 });
      column(X, Y, 0.238, G, 0.0064, 0.02, -0.03, { seed: 13.4, cutL: 0.66, cutR: 0.9 });
      wall(X, Y, 0.243, 0.261, G + 0.011, G - 0.004, { bw: 0.0072, mh: 0.0056, notch: 0.0034, seed: 9.6, breach: [0.25, 0.261] });
      addPoly(debrisPts(X, Y, 0.252, G - 0.002, 0.026, 0.01, 11.3));
      // 망루 꼭대기 안에 밑동이 박힌 채 오른쪽으로 꺾여 기운 부러진 깃대 — 꺾인 관절도 맞물려 이어진다
      stick(X, Y, 0.191, 0.1, 0.2026, 0.15, 0.0034, 0);
      stick(X, Y, 0.2008, 0.147, 0.2115, 0.162, 0.0032, 0);

      c.fill();

      // 노을빛이 스며드는 창틈 — 뚫린 아치·창 모양 그대로 따뜻한 노을빛을 채운다
      c.save();
      const warmFill = (pts, aTop, aBot) => {
        let y0 = 1e9, y1 = -1e9;
        for (const p of pts) {
          if (p[1] < y0) y0 = p[1];
          if (p[1] > y1) y1 = p[1];
        }
        const wg = c.createLinearGradient(0, y0, 0, y1);
        wg.addColorStop(0, `rgba(249, 216, 172, ${aTop})`);
        wg.addColorStop(1, `rgba(255, 226, 178, ${aBot})`);
        c.fillStyle = wg;
        c.beginPath();
        addPoly(pts);
        c.fill();
      };
      warmFill(twWin, 0.14, 0.32);
      warmFill(twLow, 0.09, 0.24);
      warmFill(gateArch, 0.18, 0.5);
      warmFill(hallSlit, 0.24, 0.36);
      warmFill(hallA1, 0.1, 0.28);
      warmFill(hallA2, 0.08, 0.24);
      c.restore();
    }
  }

  // ── 폐허의 살아 있는 부분: 피어오르는 연기와 바람에 펄럭이는 찢어진 천 ─────────
  //   연기는 반해상도 fxBackCv에 그린 뒤 ruinMaskCv(실루엣 알파)로 destination-out — 성벽 뒤에서 피어오른다.
  //   천은 해상도 손실 없이 sctx에 바로 그린다 (하늘 좌표계 = skyCv 픽셀 좌표계).
  function makeSmokeTex(seed) {
    const S = 128;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const c = cv.getContext('2d');
    if (!c) return cv;
    const im = c.createImageData(S, S), d = im.data;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const nx = ((x + 0.5) / S) * 2 - 1, ny = ((y + 0.5) / S) * 2 - 1;
        const r = Math.sqrt(nx * nx + ny * ny);
        const n = fbm(nx * 2.2 + seed * 2.7, ny * 2.2 + seed * 1.3, 4);
        const n2 = fbm(nx * 5.5 + seed * 4.1 + 3.3, ny * 5.5 + seed, 3);
        const fall = Math.max(0, 1 - r * (0.86 + 0.3 * (n2 - 0.5)));
        let a = fall * fall * (0.3 + 1.05 * n) + n2 * 0.22 * fall * fall;
        // 가장자리를 부드럽게 풀어 공기 중에 옅게 번지는 연기처럼
        a = clamp((a - 0.045) * 1.42);
        a = a * a * (3 - 2 * a) * 0.86;
        // 옅은 안갯빛 연기 — 아래(노을 쪽)는 살짝 따뜻하게 물들고 위는 푸른 그늘
        const lit = clamp(0.2 + 0.55 * (ny * 0.6 + 0.5) * (0.35 + 0.95 * n2) + (n - 0.5) * 0.55);
        const o = (y * S + x) * 4;
        d[o] = 104 + (174 - 104) * lit;
        d[o + 1] = 118 + (172 - 118) * lit;
        d[o + 2] = 136 + (178 - 136) * lit;
        d[o + 3] = a * 255;
      }
    }
    c.putImageData(im, 0, 0);
    return cv;
  }
  const SMOKE_TEX = [makeSmokeTex(1.7), makeSmokeTex(4.2), makeSmokeTex(9.8)];

  // 연기 기둥 — f: 0 본섬(mx 기준) · 1 왼편 섬(sw*0.155 기준) · 2 가운데 섬 · 3 오른쪽 끝 섬
  //   x·y: 발생 지점(K 배율) · rise: 솟는 높이 · drift: 바람에 실려 오른쪽으로 흩어지는 거리 · r: 덩어리 기본 반지름 · T: 한 덩어리가 솟아 흩어지는 주기(초)
  const SMOKE_COLS = [
    { f: 0, x: -0.04, y: 0.1, rise: 0.19, drift: 0.085, w: 0.026, r: 0.02, n: 30, a: 0.34, T: 15, ph: 0.0, seed: 1.3 },
    { f: 0, x: 0.05, y: 0.09, rise: 0.25, drift: 0.12, w: 0.022, r: 0.016, n: 24, a: 0.28, T: 19, ph: 0.38, seed: 4.2 },
    { f: 0, x: 0.146, y: 0.085, rise: 0.17, drift: 0.05, w: 0.017, r: 0.012, n: 18, a: 0.24, T: 17, ph: 0.64, seed: 9.8 },
    { f: 1, x: -0.05, y: 0.08, rise: 0.1, drift: 0.03, w: 0.013, r: 0.01, n: 12, a: 0.24, T: 14, ph: 0.2, seed: 2.9 },
  ];

  // 연기가 그려지는(그리고 합성되는) 반해상도 사각형들 — 하늘 전체를 매 프레임 훑지 않고 연기 기둥 주변만 다룬다
  function smokeRects(sw, sh, hy, K, mx) {
    return [
      // 본섬 연기 기둥 세 개를 모두 덮는 영역
      { x0: mx - 0.16 * K, x1: mx + 0.36 * K, y0: hy - 0.44 * K, y1: hy + 0.025 * K },
      // 왼편 섬의 작은 연기 기둥
      { x0: sw * 0.155 - 0.12 * K, x1: sw * 0.155 + 0.085 * K, y0: hy - 0.23 * K, y1: hy + 0.025 * K },
    ].map((r) => {
      const mw = Math.max(0, fxBackCv.width), mh = Math.max(0, fxBackCv.height);
      const rx = Math.max(0, Math.floor(r.x0 * 0.5) - 2), ry = Math.max(0, Math.floor(r.y0 * 0.5) - 2);
      const rw = Math.min(mw, Math.ceil(r.x1 * 0.5) + 2) - rx, rh = Math.min(mh, Math.ceil(r.y1 * 0.5) + 2) - ry;
      return { rx, ry, rw, rh };
    });
  }

  function renderSmoke(t, sw, sh, hy, rects) {
    const K = Math.min(sh, sw * 0.86), mx = sw * (sw < sh ? 0.6 : 0.66);
    const mw = fxBackCv.width, mh = fxBackCv.height;
    if (!mw || !mh) return;
    const g = fxBackCtx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    for (const r of rects) if (r.rw > 0 && r.rh > 0) g.clearRect(r.rx, r.ry, r.rw, r.rh);
    g.setTransform(mw / sw, 0, 0, mh / sh, 0, 0); // 하늘 좌표계(skyCv 픽셀)
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'low';
    for (const s of SMOKE_COLS) {
      const ox = s.f === 0 ? mx : s.f === 1 ? sw * 0.155 : s.f === 2 ? sw * 0.445 : sw * 0.945;
      const bx = ox + s.x * K, by = hy - s.y * K;
      for (let j = 0; j < s.n; j++) {
        let u = (t / s.T + j / s.n + s.ph) % 1;
        if (u < 0) u += 1;
        const uu = Math.pow(u, 0.85);
        const wob = Math.sin(u * 8.5 + j * 1.7 + s.seed) * s.w * K * (0.2 + 0.95 * u);
        const x = bx + s.drift * K * Math.pow(u, 1.4) + wob;
        const y = by - s.rise * K * uu;
        const rad = s.r * K * (0.42 + 2.9 * Math.pow(u, 0.86));
        const fadeIn = smooth(u / 0.09);
        const fadeOut = 1 - smooth((u - 0.42) / 0.58);
        const a = s.a * fadeIn * fadeOut * (0.74 + 0.26 * Math.sin(u * 21 + j * 2.3 + s.seed));
        if (a < 0.012) continue;
        g.save();
        g.translate(x, y);
        g.rotate(j * 2.399 + s.seed + u * 0.9);
        g.globalAlpha = a;
        g.drawImage(SMOKE_TEX[j % 3], -rad, -rad, rad * 2, rad * 2);
        g.restore();
      }
    }
    // 성벽·탑 뒤로 지나가는 연기 — 실루엣 자리를 지워 뒤에 숨긴다 (창틈·무너진 틈으로는 비친다)
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'destination-out';
    for (const r of rects) if (r.rw > 0 && r.rh > 0) g.drawImage(ruinMaskCv, r.rx, r.ry, r.rw, r.rh, r.rx, r.ry, r.rw, r.rh);
    g.globalCompositeOperation = 'source-over';
  }

  // 찢어진 천(깃발·천 자락) — 부러지거나 기운 깃대·처마 끝에 반쯤 뜯겨 나간 해진 천 조각만 매달려
  //   바람에 힘없이 펄럭인다. 아득한 폐허 위에서 하늘의 청회빛에 녹아들 듯 아주 희미하게.
  //   f: 연기와 같은 섬 기준 · ax·ay: 걸린 지점(K 배율) · rot: 천이 뻗는 기본 방향(0=오른쪽, 1.1쯤=아래로 처짐)
  //   L: 가장 긴 자락 길이 · W: 걸린 밑변 폭
  //   tails: 폭 방향(-1 위 ~ +1 아래)을 따라 남은 길이 비율 — 중간에 깊게 떨어진 틈이 뜯겨 나간 자리(찢긴 갈래)
  //   holes: 천에 뚫린 구멍 [{ s, v, rs, rv }] (s: 길이 비율, v: 폭 -1~1) · taper: 끝으로 갈수록 해져 가늘어지는 정도
  //   droop: 아래로 처지는 정도 · amp: 펄럭임 진폭 · waves: 자락을 가로지르는 물결 수 · freq: 초당 펄럭임 주기
  //   col: [r,g,b, 밑변 alpha, 끝 alpha] — 본섬 폐허 상단(alpha 0.72)보다 한참 옅은 안갯빛
  const TATTERS = [
    // 대전각 용마루 깃대 끝 — 반 넘게 뜯겨 나가고 한쪽 자락만 너덜하게 매달린 깃발
    { f: 0, ax: -0.1055, ay: 0.204, rot: 0.3, L: 0.05, W: 0.03, tails: [0.55, 0.74, 0.95, 0.7, 0.5, 0.86, 0.24, 0.18, 0.72, 0.93, 0.66, 0.46], holes: [{ s: 0.32, v: -0.45, rs: 0.085, rv: 0.3 }, { s: 0.4, v: 0.6, rs: 0.08, rv: 0.25 }], taper: 0.42, droop: 0.28, amp: 0.12, waves: 0.8, freq: 0.5, lean: 0.055, lf: 0.4, col: [92, 114, 138, 0.46, 0.2], seed: 1.7 },
    // 대전각 왼쪽 처마 끝에 해져 매달린 작은 천 조각
    { f: 0, ax: -0.166, ay: 0.124, rot: 1.02, L: 0.028, W: 0.012, tails: [0.5, 0.85, 0.62, 0.95, 0.4, 0.22, 0.6, 0.88, 0.52, 0.7, 0.34], holes: [{ s: 0.3, v: -0.5, rs: 0.07, rv: 0.22 }], taper: 0.5, droop: 0.14, amp: 0.14, waves: 0.9, freq: 0.62, lean: 0.07, lf: 0.5, col: [94, 116, 140, 0.44, 0.19], seed: 2.4 },
    // 기운 성채 탑 꼭대기에 걸려 한쪽이 뜯겨 나간 천
    { f: 0, ax: 0.0385, ay: 0.196, rot: 0.3, L: 0.032, W: 0.018, tails: [0.45, 0.72, 0.95, 0.58, 0.28, 0.16, 0.4, 0.82, 0.66, 0.38, 0.3], holes: [{ s: 0.3, v: -0.65, rs: 0.07, rv: 0.2 }], taper: 0.45, droop: 0.3, amp: 0.13, waves: 0.85, freq: 0.56, lean: 0.06, lf: 0.46, col: [92, 114, 138, 0.45, 0.19], seed: 3.1 },
    // 문루 터 왼쪽 창방(들보) 부러진 끝에 해져 내려온 찢어진 천 조각
    { f: 0, ax: 0.117, ay: 0.1005, rot: 1.08, L: 0.03, W: 0.012, tails: [0.4, 0.7, 0.95, 0.55, 0.85, 0.25, 0.18, 0.5, 0.78, 0.44, 0.62], holes: [{ s: 0.3, v: -0.55, rs: 0.07, rv: 0.2 }, { s: 0.26, v: 0.65, rs: 0.06, rv: 0.18 }], taper: 0.5, droop: 0.12, amp: 0.14, waves: 0.9, freq: 0.66, lean: 0.075, lf: 0.52, col: [94, 116, 140, 0.44, 0.19], seed: 4.4 },
    // 오른쪽 모퉁이 망루 위 부러진 깃대에 걸린 반쯤 뜯긴 깃발
    { f: 0, ax: 0.2115, ay: 0.162, rot: 0.3, L: 0.036, W: 0.02, tails: [0.5, 0.8, 0.96, 0.7, 0.86, 0.3, 0.16, 0.55, 0.82, 0.6, 0.34], holes: [{ s: 0.32, v: -0.45, rs: 0.075, rv: 0.25 }, { s: 0.3, v: 0.68, rs: 0.065, rv: 0.16 }], taper: 0.45, droop: 0.3, amp: 0.13, waves: 0.85, freq: 0.52, lean: 0.06, lf: 0.42, col: [92, 114, 138, 0.45, 0.19], seed: 5.6 },
    // 왼편 섬 망루 위 기운 깃대의 작은 해진 천
    { f: 1, ax: -0.062, ay: 0.1255, rot: 0.32, L: 0.026, W: 0.013, tails: [0.45, 0.75, 0.5, 0.95, 0.55, 0.22, 0.4, 0.8, 0.6, 0.35, 0.5], holes: [{ s: 0.3, v: -0.45, rs: 0.07, rv: 0.22 }], taper: 0.45, droop: 0.28, amp: 0.13, waves: 0.85, freq: 0.56, lean: 0.06, lf: 0.46, col: [104, 126, 148, 0.4, 0.17], seed: 6.3 },
    // 오른쪽 끝 섬 기운 탑 위의 작은 너덜한 천
    { f: 3, ax: 0.030, ay: 0.1315, rot: 0.34, L: 0.02, W: 0.01, tails: [0.4, 0.7, 0.95, 0.6, 0.3, 0.16, 0.5, 0.78, 0.44, 0.62, 0.36], holes: [{ s: 0.28, v: -0.5, rs: 0.07, rv: 0.2 }], taper: 0.45, droop: 0.28, amp: 0.13, waves: 0.85, freq: 0.6, lean: 0.05, lf: 0.5, col: [112, 132, 152, 0.36, 0.15], seed: 7.2 },
  ];

  function drawTatters(t, sw, sh, hy) {
    const K = Math.min(sh, sw * 0.86), mx = sw * (sw < sh ? 0.6 : 0.66);
    // 폐허보다도 한 겹 더 부드럽게 흐려 — 멀리서 어렴풋이 흔들리는 천 조각처럼
    const soft = `blur(${Math.max(0.65, K * 0.0017).toFixed(2)}px)`;
    for (let ci = 0; ci < TATTERS.length; ci++) {
      const cf = TATTERS[ci];
      const ox = cf.f === 0 ? mx : cf.f === 1 ? sw * 0.155 : cf.f === 2 ? sw * 0.445 : sw * 0.945;
      const ax = ox + cf.ax * K, ay = hy - cf.ay * K;
      const W = cf.W * K, L = cf.L * K;
      const A = cf.tails, TN = A.length - 1;
      const tailAt = (v) => {
        const p = clamp((v + 1) * 0.5) * TN;
        const i = Math.min(TN - 1, Math.floor(p));
        return A[i] + (A[i + 1] - A[i]) * (p - i);
      };
      sctx.save();
      sctx.filter = soft;
      sctx.translate(ax, ay);
      sctx.rotate(cf.rot + (cf.lean || 0) * Math.sin(t * (cf.lf || 0.5) + cf.seed) + 0.035 * Math.sin(t * 1.55 + cf.seed * 2.1));
      const g = sctx.createLinearGradient(0, 0, L, 0);
      g.addColorStop(0, `rgba(${cf.col[0]},${cf.col[1]},${cf.col[2]},${cf.col[3]})`);
      g.addColorStop(0.5, `rgba(${cf.col[0] + 10},${cf.col[1] + 9},${cf.col[2] + 8},${(cf.col[3] + cf.col[4]) * 0.5})`);
      g.addColorStop(1, `rgba(${cf.col[0] + 20},${cf.col[1] + 17},${cf.col[2] + 14},${cf.col[4]})`);
      sctx.fillStyle = g;

      // 천 위의 점 — s: 밑변에서 자란 길이(0~1) · v: 폭 방향(-1 위 ~ +1 아래)
      const pt = (s, v) => {
        const th = 2 * Math.PI * cf.waves * s - t * cf.freq * 2 * Math.PI + cf.seed * 2.3;
        const wav = Math.sin(th) + 0.36 * Math.sin(th * 2.13 + 1.1 + v * 0.6);
        const x = L * s * (1 - 0.045 * Math.abs(wav));
        const yc = L * (cf.droop * s * s + cf.amp * (0.08 + 0.92 * s) * wav);
        const taper = 1 - cf.taper * Math.pow(s, 1.3);
        // 가장자리가 누더기처럼 패이고 해진 결
        const rag = 0.84 + 0.32 * hashN(ci * 37 + 3, Math.round(s * 9) * 2 + (v < 0 ? 1 : 2));
        return [x, yc + v * W * 0.5 * taper * rag];
      };

      sctx.beginPath();
      const NS = 9;
      // 위 가장자리 (밑변 위 모서리 → 찢긴 끝)
      const sTop = tailAt(-1), sBot = tailAt(1);
      let p0 = pt(0, -1);
      sctx.moveTo(p0[0], p0[1]);
      for (let i = 1; i <= NS; i++) {
        p0 = pt((i / NS) * sTop, -1);
        sctx.lineTo(p0[0], p0[1]);
      }
      // 찢긴 끝 — 폭 방향을 따라 남은 길이가 제각각인 너덜한 자락 (깊게 떨어진 곳이 뜯겨 나간 틈)
      for (let j = 1; j < TN; j++) {
        const v = -1 + (2 * j) / TN;
        p0 = pt(tailAt(v), v);
        sctx.lineTo(p0[0], p0[1]);
      }
      p0 = pt(sBot, 1);
      sctx.lineTo(p0[0], p0[1]);
      // 아래 가장자리 (찢긴 끝 → 밑변 아래 모서리)
      for (let i = NS - 1; i >= 0; i--) {
        p0 = pt((i / NS) * sBot, 1);
        sctx.lineTo(p0[0], p0[1]);
      }
      sctx.closePath();
      // 천에 뚫린 구멍 — evenodd로 파서 그 너머 하늘이 비친다
      if (cf.holes) {
        for (const h of cf.holes) {
          for (let k = 0; k < 7; k++) {
            const ang = (k / 7) * Math.PI * 2;
            const rr = 0.72 + 0.56 * hashN(ci * 11 + k * 7, 41);
            const ss = clamp(h.s + h.rs * rr * Math.cos(ang), 0.04, 0.96);
            const vv = clamp(h.v + h.rv * rr * Math.sin(ang), -0.92, 0.92);
            p0 = pt(ss, vv);
            if (k === 0) sctx.moveTo(p0[0], p0[1]);
            else sctx.lineTo(p0[0], p0[1]);
          }
          sctx.closePath();
        }
      }
      sctx.fill('evenodd');
      sctx.restore();
    }
  }

  // 은은한 해무(물안개) 베일 — 폐허 앞을 아주 옅은 안갯빛 띠 몇 겹이 천천히 흐르며 멀리 아득하게 바래 보이게 한다
  function drawMistVeil(t, sw, sh, hy) {
    const K = Math.min(sh, sw * 0.86), mx = sw * (sw < sh ? 0.6 : 0.66);
    const bands = [
      { cx: mx - 0.03 * K, cy: hy - 0.052 * K, rx: 0.36 * K, ry: 0.08 * K, a: 0.1, sp: 0.021, ph: 0.3 },
      { cx: sw * 0.155 + 0.012 * K, cy: hy - 0.046 * K, rx: 0.18 * K, ry: 0.058 * K, a: 0.09, sp: 0.017, ph: 2.1 },
      { cx: mx + 0.22 * K, cy: hy - 0.048 * K, rx: 0.24 * K, ry: 0.064 * K, a: 0.08, sp: 0.024, ph: 4.0 },
      // 수면선에 바짝 엎드려 섬 밑동을 감싸는 접지 물안개 — 밑동이 물에 잠긴 자리와 끊김 없이 이어진다
      { cx: mx - 0.02 * K, cy: hy - 0.014 * K, rx: 0.38 * K, ry: 0.026 * K, a: 0.16, sp: 0.03, ph: 1.2 },
      { cx: sw * 0.155 + 0.005 * K, cy: hy - 0.013 * K, rx: 0.2 * K, ry: 0.022 * K, a: 0.14, sp: 0.026, ph: 3.3 },
      { cx: sw * 0.445, cy: hy - 0.012 * K, rx: 0.1 * K, ry: 0.02 * K, a: 0.12, sp: 0.028, ph: 5.1 },
    ];
    sctx.save();
    sctx.globalCompositeOperation = 'source-over';
    for (const b of bands) {
      const x = b.cx + Math.sin(t * b.sp + b.ph) * 0.03 * K;
      sctx.save();
      sctx.translate(x, b.cy);
      sctx.scale(b.rx, b.ry);
      const g = sctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(232, 222, 210, ${b.a})`);
      g.addColorStop(0.55, `rgba(230, 220, 208, ${b.a * 0.5})`);
      g.addColorStop(1, 'rgba(228, 218, 206, 0)');
      sctx.fillStyle = g;
      sctx.beginPath();
      sctx.arc(0, 0, 1, 0, Math.PI * 2);
      sctx.fill();
      sctx.restore();
    }
    sctx.restore();
  }

  // 매 프레임 — 하늘 skyCv 위에 연기(성벽 뒤)와 찢어진 천(앞)을 skyCv와 같은 변환으로 겹쳐 그린다
  function drawRuinsFX(t, sx, srcW, w, h) {
    if (!ruinMaskCv.width || !fxBackCv.width) return;
    const sw = skyCv.width, sh = skyCv.height;
    const hy = HY * sh, K = Math.min(sh, sw * 0.86), mx = sw * (sw < sh ? 0.6 : 0.66);
    const rects = smokeRects(sw, sh, hy, K, mx);
    renderSmoke(t, sw, sh, hy, rects);
    const kx = w / srcW, ky = h / sh;
    sctx.save();
    sctx.translate(-sx * kx, 0);
    sctx.scale(kx, ky);
    sctx.globalAlpha = 1;
    sctx.globalCompositeOperation = 'source-over';
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'medium';
    // 반해상도 연기 캔버스의 해당 사각형만 2배로 늘려 하늘 좌표계에 합성
    for (const r of rects) if (r.rw > 0 && r.rh > 0) sctx.drawImage(fxBackCv, r.rx, r.ry, r.rw, r.rh, r.rx * 2, r.ry * 2, r.rw * 2, r.rh * 2);
    drawTatters(t, sw, sh, hy);
    drawMistVeil(t, sw, sh, hy);
    sctx.restore();
  }

  // 해가 지는 자리: 하늘 캔버스(skyCv) 안에서의 가로 비율 — 본섬 폐허의 중심(대전각과 성채 탑 사이 뒤편)
  // (paintRuinedKingdom의 본섬 기준점 mx = sw * (sw < sh ? 0.6 : 0.66)와 같은 값)
  const sunSkyU = (sw, sh) => (sw < sh ? 0.6 : 0.66);
  const SUN_UP = 0.1; // 해 원반 중심의 높이 (실루엣 기준 크기 K 대비, 수평선 위)
  const SUN_R = 0.036; // 해 원반 반지름 (K 대비)

  // 하늘: 어스름한 푸른 하늘 + 수평선의 따뜻한 빛무리 + 층층이 깔린 구름 + 멸망한 왕국 실루엣
  function paintSky() {
    // 해상도에 맞춰 촘촘하게 그려 두고, 천천히 흐르는 구름처럼 살짝씩 옮겨 보여 준다
    const q = Math.min(1.6, Math.max(1, surfDpr));
    const sw = Math.max(2, Math.round(Math.min(2400, surfW * q * 1.18)));
    const sh = Math.max(2, Math.round(((sw / 1.18) * surfH) / surfW));
    skyCv.width = sw;
    skyCv.height = sh;
    const hy = HY * sh;
    const K0 = Math.min(sh, sw * 0.86);
    const uSun = sunSkyU(sw, sh);
    const img = skyCtx.createImageData(sw, sh);
    const d = img.data;
    const skyStops = [
      [0.0, [24, 50, 84]],
      [0.36, [52, 86, 122]],
      [0.68, [128, 152, 170]],
      [0.86, [200, 188, 174]],
      [0.96, [236, 202, 168]],
      [1.0, [246, 208, 164]],
    ];
    for (let y = 0; y < sh; y++) {
      const v = (y + 0.5) / sh;
      const k = Math.min(1, v / HY);
      const base = mixStops(skyStops, k);
      for (let x = 0; x < sw; x++) {
        const u = (x + 0.5) / sw;
        let r = base[0],
          g = base[1],
          b = base[2];
        // 수평으로 길게 늘인 층운(層雲): 큰 결을 살짝 비틀어 흐르게
        const wx = u * 2.6 + 0.24 * fbm(u * 1.7 + 3.1, k * 2.2 + 0.4, 2);
        const n = fbm(wx, k * 7.6 + 1.2, 4);
        const n2 = fbm(u * 5.4 + 7.3, k * 15.0 + 4.1, 3);
        // 해상도를 올린 만큼 얇은 깃털 결을 한 겹 더해 구름 가장자리를 살린다
        const n3 = fbm(u * 13.7 + 21.3, k * 34.0 + 9.7, 2);
        let dens = clamp((n * 0.72 + n2 * 0.28 - 0.465) / 0.235);
        dens = dens * dens * (3 - 2 * dens);
        dens *= 0.86 + 0.28 * n3;
        // 수평선 가까이는 물안개에 녹아들 듯 옅어지고 위쪽은 짙게
        dens *= (1 - smooth((k - 0.8) / 0.2)) * (0.55 + 0.45 * smooth(k / 0.5));
        if (dens > 0.002) {
          // 구름 빛: 수평선 쪽은 따뜻하게 물들고 위는 푸른 그늘
          const lit = clamp((n - 0.42) * 2.6) * (0.32 + 0.68 * k);
          const cr = 50 + (232 - 50) * lit;
          const cg = 67 + (212 - 67) * lit;
          const cb = 92 + (196 - 92) * lit;
          const dd = dens * 0.86;
          r += (cr - r) * dd;
          g += (cg - g) * dd;
          b += (cb - b) * dd;
        }
        // 해가 앉은 수평선 너머 따뜻한 빛무리 — 폐허 뒤로 번지는 노을빛
        const gx = (u - uSun) * 1.6,
          gy = (k - 0.97) * 2.4;
        const glow = Math.exp(-(gx * gx + gy * gy) * 9.0) * 0.34;
        r += (255 - r) * glow;
        g += (206 - g) * glow * 0.78;
        b += (150 - b) * glow * 0.55;
        // 사진 같은 미세한 결
        const gr = (hashN(x * 1.37, y * 2.11) - 0.5) * 4;
        const o = (y * sw + x) * 4;
        d[o] = r + gr > 255 ? 255 : r + gr < 0 ? 0 : r + gr;
        d[o + 1] = g + gr > 255 ? 255 : g + gr < 0 ? 0 : g + gr;
        d[o + 2] = b + gr > 255 ? 255 : b + gr < 0 ? 0 : b + gr;
        d[o + 3] = 255;
      }
    }
    skyCtx.putImageData(img, 0, 0);
    // 폐허 뒤로 지는 해 — 은은한 햇살 원반과 번지는 노을빛 테두리.
    // (아래에서 이 위에 폐허 실루엣을 덮으므로, 해는 실루엣 뒤에서 뚫린 창틈·무너진 틈으로만 비친다)
    const sunX = uSun * sw, sunY = hy - SUN_UP * K0;
    skyCtx.save();
    skyCtx.globalCompositeOperation = 'lighter';
    const haloR = 0.34 * K0;
    const halo = skyCtx.createRadialGradient(sunX, sunY, 0, sunX, sunY, haloR);
    halo.addColorStop(0, 'rgba(255, 230, 192, 0.42)');
    halo.addColorStop(0.18, 'rgba(255, 216, 168, 0.3)');
    halo.addColorStop(0.48, 'rgba(250, 202, 154, 0.14)');
    halo.addColorStop(1, 'rgba(246, 198, 148, 0)');
    skyCtx.fillStyle = halo;
    skyCtx.beginPath();
    skyCtx.arc(sunX, sunY, haloR, 0, Math.PI * 2);
    skyCtx.fill();
    const discR = SUN_R * K0;
    const disc = skyCtx.createRadialGradient(sunX, sunY, 0, sunX, sunY, discR);
    disc.addColorStop(0, 'rgba(255, 250, 234, 1)');
    disc.addColorStop(0.58, 'rgba(255, 236, 198, 0.86)');
    disc.addColorStop(0.86, 'rgba(255, 214, 160, 0.34)');
    disc.addColorStop(1, 'rgba(255, 206, 148, 0)');
    skyCtx.fillStyle = disc;
    skyCtx.beginPath();
    skyCtx.arc(sunX, sunY, discR, 0, Math.PI * 2);
    skyCtx.fill();
    skyCtx.restore();
    // 수평선 너머 멸망한 왕국 실루엣 — 실사 폐허(뜯긴 지붕·서까래·부서진 석재·기운 탑·기둥·잔해·바위 능선)
    ruinCv.width = sw;
    ruinCv.height = sh;
    ruinCtx.clearRect(0, 0, sw, sh);
    // 아득한 원경처럼 약하게만 흐릿하게 — 경계가 칼같이 또렷하지 않게 (미지원 브라우저는 그대로 선명하게 그려진다)
    const ruinSoft = Math.max(0.6, Math.min(sh, sw * 0.86) * 0.0013);
    ruinCtx.save();
    ruinCtx.filter = `blur(${ruinSoft.toFixed(2)}px)`;
    paintRuinedKingdom(ruinCtx, sw, sh, hy);
    ruinCtx.restore();
    skyCtx.drawImage(ruinCv, 0, 0);
    // 해안선 밀집도 — 수평선에 닿은 실루엣의 가로 방향 분포를 1차원 배열로 뽑는다(수면의 섬 그림자 반사에 쓴다)
    shoreProf = new Float32Array(SHORE_N);
    try {
      const sy0 = Math.max(0, Math.floor(hy - K0 * 0.012)),
        shh = Math.max(1, Math.round(K0 * 0.014));
      const sd = ruinCtx.getImageData(0, sy0, sw, shh).data;
      for (let b = 0; b < SHORE_N; b++) {
        const xa = Math.floor((b / SHORE_N) * sw),
          xb = Math.max(xa + 1, Math.floor(((b + 1) / SHORE_N) * sw));
        let mm = 0;
        for (let y = 0; y < shh; y++) {
          for (let x = xa; x < xb && x < sw; x++) {
            const a = sd[(y * sw + x) * 4 + 3];
            if (a > mm) mm = a;
          }
        }
        shoreProf[b] = mm / 255;
      }
      // 섬 좌우 가장자리에서 반사 그림자가 사각형 블록처럼 뚝 끊기지 않도록 해안선 밀집도를 가로 방향으로 넉넉히 번지게(가우시안) 만든 뒤 쓴다
      const shSig = SHORE_N * 0.024,
        shRad = Math.ceil(shSig * 3);
      const shKer = new Float32Array(shRad * 2 + 1);
      let shNorm = 0;
      for (let k = -shRad; k <= shRad; k++) {
        const kv = Math.exp(-(k * k) / (2 * shSig * shSig));
        shKer[k + shRad] = kv;
        shNorm += kv;
      }
      const shRaw = shoreProf,
        shSoft = new Float32Array(SHORE_N);
      for (let b = 0; b < SHORE_N; b++) {
        let acc = 0;
        for (let k = -shRad; k <= shRad; k++) {
          const bb = b + k;
          if (bb >= 0 && bb < SHORE_N) acc += shRaw[bb] * shKer[k + shRad];
        }
        shSoft[b] = acc / shNorm;
      }
      shoreProf = shSoft;
    } catch (err) {
      shoreProf = null;
    }
    // 반해상도 실루엣 알파 마스크 — 피어오르는 연기가 성벽·탑 뒤로 지나가게 가린다
    const mw = Math.max(2, sw >> 1), mh = Math.max(2, sh >> 1);
    ruinMaskCv.width = mw;
    ruinMaskCv.height = mh;
    fxBackCv.width = mw;
    fxBackCv.height = mh;
    ruinMaskCtx.clearRect(0, 0, mw, mh);
    ruinMaskCtx.drawImage(ruinCv, 0, 0, mw, mh);
    try {
      const m = ruinMaskCtx.getImageData(0, 0, mw, mh), md = m.data;
      for (let i = 0; i < md.length; i += 4) {
        const al = md[i + 3];
        md[i] = 255;
        md[i + 1] = 255;
        md[i + 2] = 255;
        md[i + 3] = al < 6 ? 0 : Math.min(255, al * 4);
      }
      ruinMaskCtx.putImageData(m, 0, 0);
    } catch (err) {
      /* 픽셀 접근이 막혀도 연기·천은 그대로 그려진다 */
    }
    // 왕국 실루엣 위로 은은한 해무 베일 — 폐허 전체가 옅은 안개 속 먼 수평선 너머로 바래 보이게
    const veilH = K0 * 0.3;
    const veil = skyCtx.createLinearGradient(0, hy - veilH, 0, hy + 3);
    veil.addColorStop(0, 'rgba(206, 210, 212, 0)');
    veil.addColorStop(0.42, 'rgba(212, 212, 210, 0.08)');
    veil.addColorStop(0.75, 'rgba(226, 214, 204, 0.17)');
    veil.addColorStop(1, 'rgba(238, 218, 194, 0.3)');
    skyCtx.fillStyle = veil;
    skyCtx.fillRect(0, hy - veilH, sw, veilH + 3);
    // 왕국 실루엣 발치 위로 수평선 물안개를 한 겹 덮어 멀리 아득하게
    // (실루엣 기준 크기 K에 맞춘 두께라 세로로 긴 모바일 화면에서도 윗부분이 또렷하게 남는다)
    const hazeH = K0 * 0.118;
    const haze = skyCtx.createLinearGradient(0, hy - hazeH, 0, hy + 3);
    haze.addColorStop(0, 'rgba(232, 212, 190, 0)');
    haze.addColorStop(0.72, 'rgba(232, 212, 190, 0.27)');
    haze.addColorStop(1, 'rgba(240, 218, 192, 0.38)');
    skyCtx.fillStyle = haze;
    skyCtx.fillRect(0, hy - hazeH, sw, hazeH + 3);
    // ── 수면선 접촉 띠: 섬 밑동이 물에 잠긴 자리 ──
    //   해무에 녹아 사라지지 않도록 실루엣의 맨 아래 0.03K 구간을 남청으로 다시 잡아 해수면과 뚝 맞닿게 한다.
    //   (실루엣의 옅은 그라데이션 알파를 끌어올려 또렷하게 — 위로 갈수록 해무 속으로 스며든다)
    const cbTop = Math.max(0, Math.floor(hy - K0 * 0.03));
    const cbH = Math.min(sh - cbTop, Math.ceil(K0 * 0.04) + 2);
    try {
      const srcC = ruinCtx.getImageData(0, cbTop, sw, cbH),
        sd = srcC.data;
      contactCv.width = sw;
      contactCv.height = cbH;
      const cbx = contactCv.getContext('2d');
      const im2 = cbx.createImageData(sw, cbH),
        dd = im2.data;
      const yA = hy - K0 * 0.03,
        yB = hy + K0 * 0.008;
      for (let y = 0; y < cbH; y++) {
        const yy = cbTop + y;
        const t = clamp((yy - yA) / (yB - yA));
        const ga = t <= 0 ? 0 : Math.pow(t, 1.1) * 0.96;
        const cr = 42 - 12 * t,
          cg2 = 62 - 12 * t,
          cb2 = 88 - 12 * t;
        for (let x = 0; x < sw; x++) {
          const i = (y * sw + x) * 4;
          // 실루엣 알파를 완만한 곡선으로 끌어올려 좌우 끝이 계단처럼 서지 않게 한다
          const sn = Math.min(1, sd[i + 3] / 86);
          const al = sn * sn * (3 - 2 * sn) * ga;
          dd[i] = cr;
          dd[i + 1] = cg2;
          dd[i + 2] = cb2;
          dd[i + 3] = al * 255;
        }
      }
      // 알파를 가로 방향으로 한 번 더 부드럽게 페더링해 직선 절단면이 생기지 않게 한다
      const feSig = Math.max(1.4, sw * 0.0028),
        feRad = Math.ceil(feSig * 3);
      const feKer = new Float32Array(feRad * 2 + 1);
      let feSum = 0;
      for (let k = -feRad; k <= feRad; k++) {
        const kv = Math.exp(-(k * k) / (2 * feSig * feSig));
        feKer[k + feRad] = kv;
        feSum += kv;
      }
      for (let k = 0; k <= feRad * 2; k++) feKer[k] /= feSum;
      const feA = new Float32Array(sw),
        feB = new Float32Array(sw);
      for (let y = 0; y < cbH; y++) {
        const ro = y * sw * 4;
        for (let x = 0; x < sw; x++) feA[x] = dd[ro + x * 4 + 3];
        for (let x = 0; x < sw; x++) {
          let acc = 0;
          for (let k = -feRad; k <= feRad; k++) {
            const xx = x + k;
            if (xx >= 0 && xx < sw) acc += feA[xx] * feKer[k + feRad];
          }
          feB[x] = acc;
        }
        for (let x = 0; x < sw; x++) dd[ro + x * 4 + 3] = feB[x];
      }
      cbx.putImageData(im2, 0, 0);
      skyCtx.drawImage(contactCv, 0, cbTop);
    } catch (err) {
      /* 픽셀 접근이 막혀도 나머지 그리기는 그대로 */
    }
  }

  // 파도: 해수면 격자마다 기울기·프레넬 반사·해 반짝임을 계산해 매끄럽게 확대해 그린다
  // (사인은 미리 계산한 표로 뽑아 촘촘한 격자에서도 프레임이 끊기지 않게)
  const WAVES = [
    { A: 0.062, kx: 0.28, kz: 1.18, w: 1.38, p: 0.0 },
    { A: 0.034, kx: -0.86, kz: 2.05, w: 1.92, p: 1.3 },
    { A: 0.02, kx: 1.42, kz: 3.15, w: 2.55, p: 2.1 },
    { A: 0.012, kx: -2.35, kz: 4.6, w: 3.35, p: 0.6 },
    { A: 0.0075, kx: 3.8, kz: 6.4, w: 4.3, p: 4.2 },
    { A: 0.0045, kx: -5.6, kz: 9.8, w: 5.4, p: 2.6 },
    { A: 0.0028, kx: 8.4, kz: 14.2, w: 6.9, p: 1.1 },
  ];
  const NW = WAVES.length;
  const COS_N = 4096,
    COS_MASK = COS_N - 1,
    COS_TAB = new Float32Array(COS_N),
    INV_TAU = COS_N / (Math.PI * 2);
  for (let i = 0; i < COS_N; i++) COS_TAB[i] = Math.cos((i / COS_N) * Math.PI * 2);
  const waveKx = new Float32Array(NW),
    waveKz = new Float32Array(NW),
    wavePh0 = new Float32Array(NW),
    waveDp = new Float32Array(NW);
  // 낮게 기운 해: 하늘에 그린 해(폐허 뒤)의 현재 화면 x에 맞춰 매 프레임 방향을 맞춘다 —
  // 바다 위 해 반사광이 해의 x 좌표와 정확히 수직으로 정렬된다 (하늘은 구름처럼 drift만큼 좌우로 흐른다)
  const SUN = { x: 0, y: 0.087, z: 1, sx: 0, ks: 0, r: 1 };
  function updateSun(w, h, t) {
    const drift = 0.5 + 0.5 * Math.sin(t * 0.05); // drawSky의 구름 흐름과 같은 식
    // 하늘 캔버스(skyCv)의 실제 크기로 해의 화면 x와 기준 크기 K(화면 px)를 구한다 — paintSky와 같은 식
    const sw = skyCv.width || Math.round(w * 1.18),
      sh = skyCv.height || h;
    const uSun = sunSkyU(sw, sh);
    const xs = (w * (uSun - 0.16 * drift)) / 0.84; // 하늘 캔버스 안 해의 위치가 화면에 비치는 x
    const ks = Math.min(sh, sw * 0.86) * (h / sh); // 하늘 좌표계 K → 화면 px
    const F = h * 1.15;
    const dx = (xs - w * 0.5) / F;
    // 해 고도: 하늘에 그린 해(수평선 위 SUN_UP*K)와 같은 각도 — 수면 반사가 수평선 기준으로 정확히 대칭이 된다
    const dy = (SUN_UP * ks) / F;
    const l = Math.hypot(dx, dy, 1);
    SUN.x = dx / l;
    SUN.y = dy / l;
    SUN.z = 1 / l;
    SUN.sx = xs;
    SUN.ks = ks;
    SUN.r = SUN_R * ks;
  }
  function renderSea(t, hy, w, h) {
    updateSun(w, h, t);
    const data = seaImg.data;
    const F = h * 1.15;
    const cx = w * 0.5;
    const slopeK = 2.6;
    const sc = seaScale;
    const XN0 = 0.5 * sc - cx; // 첫 칸(i=0)의 X 분자
    const SUNx = SUN.x,
      SUNy = SUN.y,
      SUNz = SUN.z,
      sunSx = SUN.sx;
    const kx0 = waveKx,
      kz0 = waveKz;
    let o = 0;
    for (let j = 0; j < seaBH; j++) {
      const cy = (j + 0.5) * sc;
      const dy = cy - hy;
      if (dy <= 0) {
        for (let i = 0; i < seaBW; i++, o += 4) data[o + 3] = 0;
        continue;
      }
      const Z = F / dy;
      const invDy = 1 / dy;
      const dX = sc * invDy;
      // ── 해 반사·섬 반사 행 상수 ──
      // 해: 하늘의 해(SUN.sx)와 같은 화면 x. 기둥·글로우 폭은 수평선에서 아래로 갈수록 넓어지고 세기는 잦아든다
      const sunKs = SUN.ks || h;
      const colW = 8 + dy * 0.26;
      const invCol2 = 1.2 / (colW * colW);
      const topT = Math.min(1, dy / (sunKs * 0.06));
      const topCut = 0.3 + 0.7 * topT * topT * (3 - 2 * topT); // 수평선 바로 밑에 뭉치던 둥근 덩어리를 덜어 낸다
      const sunBoost = Math.min(5, 1 + dy / 70); // 멀어질수록 파도가 죽어 약해지는 반짝임을 보정
      const sunFade = 0.6 + 0.4 * Math.exp(-dy / (sunKs * 0.55));
      const glowW = 12 + dy * 0.36;
      const invGlow2 = 1.1 / (glowW * glowW);
      const glowRow = 0.27 * Math.exp(-dy / (sunKs * 0.3));
      // 섬 그림자 반사: 해안선 프로파일(shoreProf)을 하늘 캔버스의 구름 흐름(drift)과 같은 변환으로 읽는다
      const shoreOn = !!shoreProf;
      const shBase = (0.5 + 0.5 * Math.sin(t * 0.05)) * 0.16 * SHORE_N;
      const shStep = (0.84 * SHORE_N) / w;
      const rdN = 1 / sunKs;
      for (let k = 0; k < NW; k++) {
        const wv = WAVES[k];
        // 멀수록 고주파 파도는 격자보다 작아지므로 미리 죽인다(에일리어싱 방지)
        const step = (Math.abs(wv.kx) * dX + Math.abs(wv.kz) * (Z * dX)) * 0.5;
        const att = wv.A / (1 + step * step * 0.9);
        kx0[k] = att * wv.kx;
        kz0[k] = att * wv.kz;
        wavePh0[k] = (wv.kx * (XN0 * invDy) + wv.kz * Z - wv.w * t + wv.p) * INV_TAU;
        waveDp[k] = wv.kx * dX * INV_TAU;
      }
      const kx_0 = kx0[0], kx_1 = kx0[1], kx_2 = kx0[2], kx_3 = kx0[3], kx_4 = kx0[4], kx_5 = kx0[5], kx_6 = kx0[6];
      const kz_0 = kz0[0], kz_1 = kz0[1], kz_2 = kz0[2], kz_3 = kz0[3], kz_4 = kz0[4], kz_5 = kz0[5], kz_6 = kz0[6];
      let p0 = wavePh0[0], p1 = wavePh0[1], p2 = wavePh0[2], p3 = wavePh0[3], p4 = wavePh0[4], p5 = wavePh0[5], p6 = wavePh0[6];
      const d0 = waveDp[0], d1 = waveDp[1], d2 = waveDp[2], d3 = waveDp[3], d4 = waveDp[4], d5 = waveDp[5], d6 = waveDp[6];
      const hazeK = Math.exp(-Math.max(0, dy - h * 0.006) / (h * 0.03)); // 수평선 바로 밑은 물안개로 평평하게 — 먼 파도의 점박이 깨짐 없이 잔잔히 스며든다
      const hazeOn = hazeK > 0.002;
      // 멀리서는 파도 결이 잔잔히 가라앉도록 기울기 표현을 조금 눌러 준다
      const sk = slopeK / (1 + Z * 0.012);
      // 물빛: 가까울수록 밝은 청록, 멀수록 짙은 남청
      const near = clamp(1 - (Z - 2.4) / 9);
      const wr = 7 + 22 * near,
        wg = 30 + 62 * near,
        wb = 52 + 78 * near;
      let xn = XN0;
      let xp = 0.5 * sc; // 이 열의 화면 x(px) — 해·섬 반사의 가로 위치에 쓴다
      for (let i = 0; i < seaBW; i++, o += 4) {
        const c0 = COS_TAB[(p0 | 0) & COS_MASK];
        p0 += d0;
        const c1 = COS_TAB[(p1 | 0) & COS_MASK];
        p1 += d1;
        const c2 = COS_TAB[(p2 | 0) & COS_MASK];
        p2 += d2;
        const c3 = COS_TAB[(p3 | 0) & COS_MASK];
        p3 += d3;
        const c4 = COS_TAB[(p4 | 0) & COS_MASK];
        p4 += d4;
        const c5 = COS_TAB[(p5 | 0) & COS_MASK];
        p5 += d5;
        const c6 = COS_TAB[(p6 | 0) & COS_MASK];
        p6 += d6;
        const dhx = kx_0 * c0 + kx_1 * c1 + kx_2 * c2 + kx_3 * c3 + kx_4 * c4 + kx_5 * c5 + kx_6 * c6;
        const dhz = kz_0 * c0 + kz_1 * c1 + kz_2 * c2 + kz_3 * c3 + kz_4 * c4 + kz_5 * c5 + kz_6 * c6;
        const X = xn * invDy;
        xn += sc;
        xp += sc;
        let nx = -dhx * sk,
          nz = -dhz * sk;
        const nl = 1 / Math.sqrt(nx * nx + 1 + nz * nz);
        nx *= nl;
        const ny = nl;
        nz *= nl;
        // 시선 벡터(물 위의 점 → 카메라)
        const vl = 1 / Math.sqrt(X * X + 1 + Z * Z);
        const vx = -X * vl,
          vy = vl,
          vz = -Z * vl;
        let ct = nx * vx + ny * vy + nz * vz;
        if (ct < 0) ct = 0;
        const om = 1 - ct,
          om2 = om * om;
        const fres = 0.02 + 0.98 * om2 * om2 * om;
        // 반사되는 하늘의 높낮이: 수평선 쪽은 따뜻한 안개빛, 위로 갈수록 푸른 하늘
        let rk = (2 * ct * ny - vy) * 2.7;
        rk = rk < 0 ? 0 : rk > 1 ? 1 : rk;
        const hr = 238 - 120 * rk,
          hg = 214 - 92 * rk,
          hb = 196 - 52 * rk;
        // 해를 향한 사면의 물빛 산란
        const diff = nx * SUNx + ny * SUNy + nz * SUNz;
        const sco = diff > 0 ? diff * diff * 0.36 : 0;
        const inv = 1 - fres;
        let r = wr * inv + sco * 60 + hr * fres;
        let g = wg * inv + sco * 86 + hg * fres;
        let b = wb * inv + sco * 96 + hb * fres;
        // 수평선 물안개로 스며들기 (먼저 바탕 물빛을 안개색에 녹인 뒤, 그 위에 반사들을 얹는다)
        if (hazeOn) {
          r += (236 - r) * hazeK;
          g += (214 - g) * hazeK;
          b += (192 - b) * hazeK;
        }
        // ── 섬 그림자가 수면에 비치는 어두운 반사 — 물가에 닿은 섬 밑동에서 아래로 잔물결에 흔들리며 이어진다 ──
        if (shoreOn) {
          let sI = (shBase + xp * shStep + dhx * dy * 1.4 * shStep) | 0;
          if (sI < 0) sI = 0;
          else if (sI >= SHORE_N) sI = SHORE_N - 1;
          const shv = shoreProf[sI];
          if (shv > 0.01) {
            const rd = dy * rdN;
            // 수면선 바로 밑은 잔물결 무늬 없이 매끄럽게, 아래로 갈수록 파도 마루에 따라 끊긴다
            const ra = shv * (0.46 * Math.exp(-rd / 0.03) + 0.16 * Math.exp(-rd / 0.13) * (0.62 + 0.38 * c1));
            r += (28 - r) * ra;
            g += (48 - g) * ra;
            b += (72 - b) * ra;
          }
        }
        // ── 해 반사: 하늘에 뜬 해(폐허 뒤)와 같은 x·색온도 — 또 하나의 동그란 해가 아니라
        //    파도에 부서져 내려오는 수직 윤슬 기둥 + 부드러운 반사 글로우로 통일한다 ──
        const hx = SUNx + vx,
          hhy = SUNy + vy,
          hz = SUNz + vz;
        const hl = 1 / Math.sqrt(hx * hx + hhy * hhy + hz * hz);
        let nh = (nx * hx + ny * hhy + nz * hz) * hl;
        if (nh < 0) nh = 0;
        const g2 = nh * nh,
          g4 = g2 * g2,
          g8 = g4 * g4,
          g16 = g8 * g8,
          g32 = g16 * g16,
          g64 = g32 * g32,
          g128 = g64 * g64;
        const glitRaw = g128 * g64 * g16 * g8 * g4 * 1.9 + g16 * g8 * g4 * 0.16;
        const dpx = xp - sunSx;
        const col = Math.exp(-(dpx * dpx) * invCol2);
        const spk = glitRaw * sunBoost * (0.2 + 0.8 * col) * topCut;
        if (spk > 0.003) {
          const a1 = (1 - Math.exp(-spk * 1.5)) * sunFade;
          r += (255 - r) * a1;
          g += (247 - g) * a1;
          b += (228 - b) * a1;
        }
        const glow = glowRow * Math.exp(-(dpx * dpx) * invGlow2);
        if (glow > 0.004) {
          r += (255 - r) * glow;
          g += (214 - g) * glow;
          b += (164 - b) * glow;
        }
        data[o] = r > 255 ? 255 : r < 0 ? 0 : r;
        data[o + 1] = g > 255 ? 255 : g < 0 ? 0 : g;
        data[o + 2] = b > 255 ? 255 : b < 0 ? 0 : b;
        data[o + 3] = 255;
      }
    }
    seaCtx.putImageData(seaImg, 0, 0);
  }

  function fitSurface() {
    const w = Math.max(1, innerWidth),
      h = Math.max(1, innerHeight);
    surfW = w;
    surfH = h;
    surfDpr = Math.min(window.devicePixelRatio || 1, 2);
    surfaceCanvas.width = Math.round(w * surfDpr);
    surfaceCanvas.height = Math.round(h * surfDpr);
    // 수면 격자 — 이전보다 촘촘하게(화면 폭의 절반 안팎, 작은 화면은 더 촘촘히), 아주 넓은 화면은 상한을 둔다
    const res = w >= 1100 ? 0.62 : w >= 700 ? 0.72 : 1.0;
    seaBW = Math.max(2, Math.min(1024, Math.round(w * res)));
    seaScale = w / seaBW;
    seaBH = Math.max(2, Math.ceil(h / seaScale));
    seaBuf.width = seaBW;
    seaBuf.height = seaBH;
    seaImg = seaCtx.createImageData(seaBW, seaBH);
    // 수중 배경(그라데이션·빛줄기·물빛)은 조금 작은 캔버스에 그린 뒤 부드럽게 확대한다 (기포·포말·속도선은 본 캔버스에 선명하게)
    const uq = w >= 900 ? 0.8 : 1;
    underCv.width = Math.max(2, Math.round(w * uq));
    underCv.height = Math.max(2, Math.round(h * uq));
    rayCv.width = Math.max(2, Math.round(underCv.width * 0.5));
    rayCv.height = Math.max(2, Math.round(underCv.height * 0.5));
    paintSky();
    if (document.body.dataset.scene === 'gate') drawGate(reduceMotion ? 0 : performance.now());
  }

  // 물거품 무리 스프라이트 — 작은 기포들이 바글바글 뭉쳐 있는 실사 포말 거품
  const foamTex = (() => {
    const S = 256,
      c0 = document.createElement('canvas');
    c0.width = c0.height = S;
    const c = c0.getContext('2d');
    if (!c) return c0;
    const cx = S / 2,
      cy = S / 2;
    // 뿌옇게 번지는 포말 바탕
    for (let i = 0; i < 7; i++) {
      const ang = rand(0, 6.28),
        dist = Math.sqrt(Math.random()) * S * 0.2;
      const x = cx + Math.cos(ang) * dist,
        y = cy + Math.sin(ang) * dist,
        rr = rand(S * 0.16, S * 0.28);
      const g = c.createRadialGradient(x, y, 0, x, y, rr);
      g.addColorStop(0, 'rgba(250,254,255,0.26)');
      g.addColorStop(0.55, 'rgba(240,251,255,0.12)');
      g.addColorStop(1, 'rgba(230,248,255,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, rr, 0, 6.28);
      c.fill();
    }
    // 바글바글한 작은 기포 무리 — 유리 같은 테두리와 위-왼쪽 하이라이트를 가진 작은 기포들
    for (let i = 0; i < 86; i++) {
      const ang = rand(0, 6.28),
        dist = Math.pow(Math.random(), 0.62) * S * 0.37;
      const x = cx + Math.cos(ang) * dist,
        y = cy + Math.sin(ang) * dist * 0.94;
      const br = rand(2.8, 5 + (1 - dist / (S * 0.37)) * 11);
      const g = c.createRadialGradient(x - br * 0.25, y - br * 0.25, br * 0.08, x, y, br);
      g.addColorStop(0, 'rgba(255,255,255,0.05)');
      g.addColorStop(0.66, 'rgba(225,247,255,0.16)');
      g.addColorStop(0.88, 'rgba(248,254,255,0.74)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, br, 0, 6.28);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.72)';
      c.lineWidth = Math.max(0.9, br * 0.16);
      c.lineCap = 'round';
      c.beginPath();
      c.arc(x, y, br * 0.86, 3.3, 4.4);
      c.stroke();
    }
    return c0;
  })();
  // 잔 물빛(카스틱) 띠 텍스처 — 부드러운 빛방울들이 물결처럼 이어진 반투명한 빛결 (가는 선 없음)
  const causticTex = (() => {
    const W = 512,
      H = 96,
      c0 = document.createElement('canvas');
    c0.width = W;
    c0.height = H;
    const c = c0.getContext('2d');
    if (!c) return c0;
    c.globalCompositeOperation = 'lighter';
    const dab = (x, y, rx, ry, a) => {
      const g = c.createRadialGradient(x, y, 0, x, y, 1);
      g.addColorStop(0, `rgba(205,246,255,${a.toFixed(3)})`);
      g.addColorStop(0.45, `rgba(170,236,250,${(a * 0.5).toFixed(3)})`);
      g.addColorStop(1, 'rgba(150,226,246,0)');
      c.save();
      c.translate(x, y);
      c.scale(rx, ry);
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, 1, 0, Math.PI * 2);
      c.fill();
      c.restore();
    };
    for (let i = 0; i < 64; i++) {
      const u = (i + 0.5) / 64;
      const env = Math.pow(Math.sin(Math.PI * u), 0.8); // 양 끝은 부드럽게 사라짐
      const y = H / 2 + Math.sin(u * Math.PI * 5 + 0.6) * H * 0.22 + Math.sin(u * Math.PI * 2.3) * H * 0.08;
      const rx = 26 + 14 * Math.sin(u * 17),
        ry = 13 + 6 * Math.sin(u * 23 + 1);
      dab(u * W, y, rx, ry, 0.11 * env * (0.62 + 0.38 * Math.sin(u * 31 + i)));
      const y2 = H / 2 + Math.sin(u * Math.PI * 4 + 2.4) * H * 0.26;
      dab(u * W, y2, rx * 0.8, ry * 0.8, 0.085 * env);
    }
    return c0;
  })();

  // 잠수 연출용 입자들 (한 번 만들어 두고 매 프레임 위치만 바꾼다)
  const FEW_FX = innerWidth < 640; // 작은 화면은 입자 수를 줄여 부드럽게 유지
  // 입수 순간 화면을 감싸는 거품 — 크고 작은 포말 무리와 실사 물방울이 바글바글
  const SURGE_FOAM = Array.from({ length: FEW_FX ? 280 : 390 }, (_, i) => {
    const bub = i % 4 === 0;
    return {
      x: Math.random(),
      y: Math.random(),
      r: bub ? rand(16, 46) : rand(18, 62),
      up: rand(0.25, 1.3),
      wob: rand(0, 6.28),
      drift: rand(-0.16, 0.16),
      a: rand(0.42, 0.95),
      tex: bub,
      ratio: rand(1.14, 1.34),
      spin: rand(0, 6.28),
    };
  });
  // 위로 스쳐 오르는 기포 — 작은 것일수록 많고, 솟는 속도가 빠를수록 세로로 살짝 더 길쭉해진다
  const mkBub = (tier) => {
    if (tier === 0)
      return { x0: Math.random(), off: Math.random() * 1.3, r: rand(1.5, 3.6), speed: rand(0.8, 2.1), wob: rand(0, 6.28), f: rand(1.6, 4.2), a: rand(0.36, 0.7), ratio: rand(1.14, 1.26), tail: Math.random() < 0.16 };
    if (tier === 1)
      return { x0: Math.random(), off: Math.random() * 1.3, r: rand(3.6, 7.5), speed: rand(1.1, 2.7), wob: rand(0, 6.28), f: rand(1.5, 3.6), a: rand(0.52, 0.88), ratio: rand(1.16, 1.3), tail: Math.random() < 0.32 };
    return { x0: Math.random(), off: Math.random() * 1.3, r: rand(7.5, 14), speed: rand(1.6, 3.1), wob: rand(0, 6.28), f: rand(1.3, 3.0), a: rand(0.6, 0.92), ratio: rand(1.18, 1.34), tail: Math.random() < 0.4 };
  };
  const BUB_SMALL = Array.from({ length: FEW_FX ? 270 : 410 }, () => mkBub(0));
  const BUB_MID = Array.from({ length: FEW_FX ? 165 : 240 }, () => mkBub(1));
  const BUB_NEAR = Array.from({ length: FEW_FX ? 54 : 76 }, () => mkBub(2));
  const DIVE_BIG = Array.from({ length: FEW_FX ? 16 : 26 }, () => ({
    x0: Math.random() < 0.5 ? rand(0.02, 0.26) : rand(0.74, 0.98),
    off: Math.random(),
    r: rand(26, 68),
    speed: rand(1.2, 2.2),
    wob: rand(0, 6.28),
    a: rand(0.14, 0.28),
    ratio: rand(1.1, 1.22),
  }));
  // 보글보글 연달아 솟는 기포 줄 (작은 기포 무리)
  const BUB_STREAMS = Array.from({ length: FEW_FX ? 42 : 60 }, () => ({
    x0: rand(0.03, 0.97),
    off: Math.random() * 1.3,
    n: Math.floor(rand(4, 8)),
    spread: rand(3, 8),
    r: rand(1.2, 2.6),
    speed: rand(1.0, 2.4),
    f: rand(2.5, 6),
    ph: rand(0, 6.28),
    ratio: rand(1.14, 1.24),
  }));
  // 미세 거품 입자 — 아주 작은 반짝임들이 빠르게 위로 스친다
  const FIZZ = Array.from({ length: FEW_FX ? 105 : 200 }, () => ({
    x0: Math.random(),
    off: Math.random() * 1.3,
    r: rand(0.8, 2.2),
    speed: rand(1.4, 3.4),
    wob: rand(0, 6.28),
    f: rand(2.2, 5.2),
    a: rand(0.32, 0.72),
  }));
  // 입수 직후 수면 가까이에서 솟는 물거품
  const DIVE_FOAM = Array.from({ length: FEW_FX ? 100 : 160 }, () => ({
    x0: Math.random(),
    off: Math.random() * 1.3,
    r: rand(10, 38),
    speed: rand(0.9, 2.3),
    wob: rand(0, 6.28),
    a: rand(0.26, 0.62),
  }));
  // 일렁이는 햇살 기둥 — 너비·기울기·밝기·위치가 저마다 다른 주기로 부드럽게 흔들린다
  const RAYS = Array.from({ length: 8 }, (_, i) => ({
    x: 0.2 + i * 0.085 + rand(-0.015, 0.015),
    w: rand(0.06, 0.125),
    tilt: rand(-0.16, 0.16),
    a: rand(0.24, 0.42),
    sp: rand(1.3, 2.6),
    ph: rand(0, 6.28),
    sl: rand(1.1, 2.2),
    p2: rand(0, 6.28),
    sd: rand(1.8, 3.4),
    p3: rand(0, 6.28),
    sb: rand(2.2, 4.4),
    pb: rand(0, 6.28),
  }));
  // 물결에 일렁이는 잔 물빛(카스틱) 띠 — 부드럽게 번지는 빛결이 흔들리며 지나간다
  const CAUSTICS = Array.from({ length: 9 }, (_, i) => ({
    y: 0.1 + i * 0.075 + rand(-0.02, 0.02),
    w: rand(0.34, 0.58),
    h: rand(0.04, 0.08),
    a: rand(0.2, 0.36),
    sp: rand(0.9, 2.0),
    ph: rand(0, 6.28),
    dx: rand(0.8, 1.6),
    ph2: rand(0, 6.28),
    sc: rand(1.1, 2.2),
    p3: rand(0, 6.28),
    rt: rand(0.8, 1.6),
    p5: rand(0, 6.28),
  }));

  // 하늘: 구름이 아주 느리게 흐르며 좌우로 조금씩 옮겨 간다
  function drawSky(t, w, h) {
    const drift = 0.5 + 0.5 * Math.sin(t * 0.05);
    const srcW = skyCv.width * 0.84;
    const sx = drift * (skyCv.width - srcW);
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'medium';
    sctx.drawImage(skyCv, sx, 0, srcW, skyCv.height, 0, 0, w, h);
    // 살아 있는 폐허 — 피어오르는 연기(실루엣 뒤)와 바람에 펄럭이는 찢어진 천(앞)
    drawRuinsFX(t, sx, srcW, w, h);
  }

  // 고요한 수면 위 (터치 전 · 허브에서 돌아왔을 때) — 파도·하늘 반사·시선이 쉴 새 없이 출렁인다
  function drawSurfaceRest(now) {
    const w = surfW,
      h = surfH;
    const t = now / 1000;
    // 물결을 타고 낮게 흔들리는 수평선(카메라 상하 출렁임)
    const hy = HY * h + (Math.sin(t * 0.9) * 0.0072 + Math.sin(t * 1.55 + 1.1) * 0.0026) * h;
    const roll = Math.sin(t * 0.62) * 0.0032; // 아주 약한 좌우 기울기
    const breath = 1.032 + 0.008 * Math.sin(t * 0.8 + 0.5); // 가까웠다 멀어지는 호흡
    sctx.save();
    sctx.translate(w / 2, h * 0.52);
    sctx.rotate(roll);
    sctx.scale(breath, breath);
    sctx.translate(-w / 2, -h * 0.52);
    drawSky(t, w, h);
    renderSea(t, hy, w, h);
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'medium';
    sctx.drawImage(seaBuf, 0, 0, seaBW, seaBH, 0, 0, seaBW * seaScale, seaBH * seaScale);
    // 수평선 위 은은한 물안개 가로띠
    const mg = sctx.createLinearGradient(0, hy - h * 0.04, 0, hy + h * 0.032);
    mg.addColorStop(0, 'rgba(244, 224, 204, 0)');
    mg.addColorStop(0.5, 'rgba(246, 228, 208, 0.13)');
    mg.addColorStop(1, 'rgba(244, 224, 204, 0)');
    sctx.fillStyle = mg;
    sctx.fillRect(-w * 0.12, hy - h * 0.04, w * 1.24, h * 0.072);
    sctx.restore();
  }

  // 수면을 뚫는 순간: 수평선이 화면 위로 치솟고 포말이 화면을 감싼다
  function drawDive(t, w, h) {
    const hy0 = HY * h;
    const rgb = (c, a) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a == null ? 1 : a})`;
    // 수중 깊이 진행도 — 바탕 물빛도 함께 깊어진다
    const dU = clamp((t - 0.26) / (FADE_T - 0.26));
    const baseTop = mixStops(UNDER_KEYS.map((k) => [k[0], k[1]]), dU);
    const baseBot = mixStops(UNDER_KEYS.map((k) => [k[0], k[2]]), dU);
    // 화면 전체를 먼저 물빛 그라데이션으로 채워 둔다 — 표면 장면이 위로 밀려 올라가도
    // 아래가 검게 비거나 잘린 직선 경계가 드러나지 않는다
    const baseBg = sctx.createLinearGradient(0, 0, 0, h);
    for (let i = 0; i <= 5; i++) {
      const k = i / 5;
      baseBg.addColorStop(k, rgb([baseTop[0] + (baseBot[0] - baseTop[0]) * k, baseTop[1] + (baseBot[1] - baseTop[1]) * k, baseTop[2] + (baseBot[2] - baseTop[2]) * k]));
    }
    sctx.fillStyle = baseBg;
    sctx.fillRect(0, 0, w, h);
    if (t < 0.5) {
      const u = clamp(t / SINK_T);
      const e = Math.pow(u, 2.1);
      const drop = (hy0 + h * 0.12) * e; // 카메라가 아래로 꽂히며 수평선이 위로 치솟는 거리
      const zoom = 1 + 0.16 * e;
      const hy = hy0 - drop;
      sctx.save();
      sctx.translate(0, -drop);
      sctx.translate(w / 2, hy0);
      sctx.scale(zoom, zoom);
      sctx.translate(-w / 2, -hy0);
      drawSky(t, w, h);
      renderSea(t, hy, w, h);
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = 'medium';
      sctx.drawImage(seaBuf, 0, 0, seaBW, seaBH, 0, 0, seaBW * seaScale, seaBH * seaScale);
      sctx.restore();
      // 표면 장면의 아래 끝을 물빛으로 부드럽게 녹여 딱 잘린 직선 경계가 보이지 않게
      const yCover = hy0 - drop + (h - hy0) * zoom;
      if (yCover < h + h * 0.03) {
        const kc = clamp(yCover / h);
        const fc = [baseTop[0] + (baseBot[0] - baseTop[0]) * kc, baseTop[1] + (baseBot[1] - baseTop[1]) * kc, baseTop[2] + (baseBot[2] - baseTop[2]) * kc];
        const fg = sctx.createLinearGradient(0, yCover - h * 0.22, 0, yCover + h * 0.03);
        fg.addColorStop(0, rgb(fc, 0));
        fg.addColorStop(0.3, rgb(fc, 0.1));
        fg.addColorStop(0.55, rgb(fc, 0.32));
        fg.addColorStop(0.78, rgb(fc, 0.68));
        fg.addColorStop(0.92, rgb(fc, 0.93));
        fg.addColorStop(1, rgb(fc, 1));
        sctx.fillStyle = fg;
        sctx.fillRect(0, yCover - h * 0.22, w, h * 0.25 + 1);
      }
      // 물결 경계선을 따라 부서지는 거센 포말 띠
      const crestA = smooth(t / 0.12) * (1 - smooth((t - 0.26) / 0.24));
      if (crestA > 0.01) {
        const yL = hy0 - drop;
        const band = sctx.createLinearGradient(0, yL - h * 0.12, 0, yL + h * 0.6);
        band.addColorStop(0, 'rgba(244,253,255,0)');
        band.addColorStop(0.1, `rgba(244,253,255,${0.36 * crestA})`);
        band.addColorStop(0.22, `rgba(244,253,255,${0.95 * crestA})`);
        band.addColorStop(0.46, `rgba(196,240,252,${0.72 * crestA})`);
        band.addColorStop(0.72, `rgba(170,236,250,${0.34 * crestA})`);
        band.addColorStop(1, 'rgba(150,224,244,0)');
        sctx.fillStyle = band;
        sctx.fillRect(0, yL - h * 0.12, w, h * 0.72);
        for (const p of SURGE_FOAM) {
          const rise = (t / 0.34) * p.up;
          // 아직 수면 아래에 있으므로 포말이 솟는 경계선(yL) 위로는 올라가지 않는다
          const y = Math.max(yL + h * 0.005, yL + (p.y * 0.6 - rise * 0.5) * h);
          const x = (p.x + p.drift * t) * w + Math.sin(p.wob + t * 9) * w * 0.012;
          const r = p.r * (0.45 + 0.9 * (1 - crestA * 0.5));
          sctx.globalAlpha = crestA * p.a;
          if (p.tex) {
            const rx = r * 0.42,
              ry = rx * (p.ratio + 0.18 * Math.sin(t * 9 + p.spin));
            sctx.drawImage(rx > 5.5 ? pearl : pearlMini, x - rx, y - ry, rx * 2, ry * 2);
          } else sctx.drawImage(foamTex, x - r, y - r, r * 2, r * 2);
        }
        sctx.globalAlpha = 1;
      }
    }
    // 물속으로 — 깊어질수록 짙어지는 바다
    const underA = smooth((t - 0.22) / 0.16);
    if (underA > 0.001) drawUnderwater(t, dU, underA, w, h);
    // 화면을 확 감싸는 포말 (수면 통과 직후 정점 → 빠르게 걷힘)
    const engulf = smooth((t - 0.1) / 0.14) * (1 - smooth((t - 0.34) / 0.3));
    if (engulf > 0.01) {
      const g = sctx.createRadialGradient(w * 0.5, h * 0.46, 0, w * 0.5, h * 0.46, Math.max(w, h) * 0.72);
      g.addColorStop(0, `rgba(250,254,255,${0.8 * engulf})`);
      g.addColorStop(0.55, `rgba(214,244,252,${0.66 * engulf})`);
      g.addColorStop(1, `rgba(148,218,242,${0.54 * engulf})`);
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, w, h);
      // 바글바글 끓어오르는 포말 무리와 실사 물방울
      for (const p of SURGE_FOAM) {
        const y = ((((p.y - t * (0.9 + p.up)) % 1.3) + 1.3) % 1.3) - 0.15;
        const x = (p.x + p.drift * t * 2) * w + Math.sin(p.wob + t * 7) * w * 0.015;
        const r = p.r * (0.7 + 0.5 * p.up) * (1 + 0.22 * Math.sin(t * 16 + p.wob));
        sctx.globalAlpha = engulf * p.a;
        if (p.tex) {
          const rx = r * 0.5,
            ry = rx * (p.ratio + 0.2 * Math.sin(t * 9 + p.spin));
          sctx.drawImage(rx > 5.5 ? pearl : pearlMini, x - rx, y * h - ry, rx * 2, ry * 2);
        } else sctx.drawImage(foamTex, x - r, y * h - r, r * 2, r * 2);
      }
      sctx.globalAlpha = 1;
    }
  }

  const UNDER_KEYS = [
    [0.0, [126, 222, 232], [30, 128, 168]],
    [0.18, [60, 176, 206], [12, 94, 136]],
    [0.48, [18, 106, 150], [5, 46, 80]],
    [0.78, [9, 60, 100], [2, 18, 36]],
    [1.0, [6, 38, 68], [1, 9, 20]],
  ];
  function drawUnderwater(t, d, alpha, w, h) {
    const rgb = (c, a) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a == null ? 1 : a})`;
    const top = mixStops(UNDER_KEYS.map((k) => [k[0], k[1]]), d);
    const bot = mixStops(UNDER_KEYS.map((k) => [k[0], k[2]]), d);
    const tt = t - 0.24;
    const g = underCtx;
    // ── 배경(작은 캔버스): 위에서 아래로 내려가는 바다 그라데이션 · 수면 빛무리 · 일렁이는 햇빛 줄기 · 잔 물빛 · 궁궐 불빛 ──
    g.setTransform(underCv.width / w, 0, 0, underCv.height / h, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    const bg = g.createLinearGradient(0, 0, 0, h);
    for (let i = 0; i <= 6; i++) {
      const k = i / 6;
      bg.addColorStop(k, rgb([top[0] + (bot[0] - top[0]) * k, top[1] + (bot[1] - top[1]) * k, top[2] + (bot[2] - top[2]) * k]));
    }
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    // 수면 근처 밝은 빛무리 — 숨 쉬듯 은은하게 일렁인다
    const glowA = Math.pow(1 - d, 1.6) * 0.9;
    if (glowA > 0.01) {
      const gx = w * (0.5 + 0.03 * Math.sin(t * 1.5));
      const gr = w * (0.85 + 0.05 * Math.sin(t * 1.9 + 0.7));
      const rg = g.createRadialGradient(gx, -h * 0.05, 0, gx, -h * 0.05, gr);
      rg.addColorStop(0, `rgba(214,250,255,${0.72 * glowA})`);
      rg.addColorStop(0.22, `rgba(170,240,250,${0.5 * glowA})`);
      rg.addColorStop(0.5, `rgba(120,222,242,${0.26 * glowA})`);
      rg.addColorStop(0.78, `rgba(110,214,240,${0.09 * glowA})`);
      rg.addColorStop(1, 'rgba(120,220,240,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, w, h);
    }
    // ── 일렁이는 햇살 기둥(god rays) — 가장자리 없이 부드러운 빛기둥이 너비·기울기·밝기·위치를 바꾸며 흔들린다 ──
    const rayA = Math.pow(1 - d, 1.2) * 0.6;
    if (rayA > 0.01) {
      const rc = rayCtx;
      rc.setTransform(rayCv.width / w, 0, 0, rayCv.height / h, 0, 0);
      rc.globalCompositeOperation = 'source-over';
      rc.clearRect(0, 0, w, h);
      rc.globalCompositeOperation = 'lighter';
      const prof = [0, 0.05, 0.24, 0.62, 1, 0.62, 0.24, 0.05, 0];
      const pStop = [0, 0.12, 0.26, 0.4, 0.5, 0.6, 0.74, 0.88, 1];
      for (const r of RAYS) {
        const rx = w * (r.x + 0.04 * Math.sin(t * r.sp + r.ph));
        const tilt = r.tilt + 0.085 * Math.sin(t * r.sl + r.p2);
        const hw = w * r.w * (0.8 + 0.28 * Math.sin(t * r.sd + r.p3));
        const a = rayA * r.a * (0.6 + 0.4 * Math.sin(t * r.sb + r.pb));
        if (a <= 0.004 || hw < 1) continue;
        rc.save();
        rc.translate(rx, -h * 0.08);
        rc.rotate(tilt);
        const lg = rc.createLinearGradient(-hw, 0, hw, 0);
        for (let i = 0; i < pStop.length; i++) lg.addColorStop(pStop[i], `rgba(205,248,255,${(a * prof[i]).toFixed(3)})`);
        rc.fillStyle = lg;
        // 높이는 화면 끝까지 그리고, 아래로 갈수록 잦아드는 세로 페이드(공통)로 끝을 부드럽게 없앤다
        rc.fillRect(-hw, 0, hw * 2, h * 1.05);
        rc.restore();
      }
      // 아래로 갈수록 잦아들게 세로 페이드
      rc.globalCompositeOperation = 'destination-in';
      const vg = rc.createLinearGradient(0, 0, 0, h * 0.88);
      vg.addColorStop(0, 'rgba(0,0,0,1)');
      vg.addColorStop(0.22, 'rgba(0,0,0,0.82)');
      vg.addColorStop(0.45, 'rgba(0,0,0,0.48)');
      vg.addColorStop(0.66, 'rgba(0,0,0,0.2)');
      vg.addColorStop(0.82, 'rgba(0,0,0,0.05)');
      vg.addColorStop(0.94, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,0)');
      rc.fillStyle = vg;
      rc.fillRect(0, 0, w, h);
      rc.globalCompositeOperation = 'source-over';
      g.globalCompositeOperation = 'lighter';
      g.drawImage(rayCv, 0, 0, w, h);
    }
    // ── 물결에 일렁이는 잔 물빛(카스틱) — 가는 선 없이 부드럽게 번지는 빛결 띠가 흔들리며 지나간다 ──
    if (rayA > 0.01) {
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < CAUSTICS.length; i++) {
        const cs = CAUSTICS[i];
        const cx2 = w * (0.5 + 0.34 * Math.sin(t * cs.dx + cs.ph2)) + (i % 2 ? 1 : -1) * w * 0.08;
        const cy2 = h * (cs.y + 0.02 * Math.sin(t * cs.sp + cs.ph));
        const cw = w * cs.w * (0.82 + 0.24 * Math.sin(t * cs.sc + cs.p3));
        const ch = h * cs.h * (0.82 + 0.34 * Math.sin(t * cs.sc * 1.3 + cs.p3));
        const rot = 0.06 * Math.sin(t * cs.rt + cs.p5);
        const a = cs.a * (0.5 + 0.5 * Math.sin(t * cs.sp * 1.6 + cs.ph)) * (rayA / 0.6);
        if (a <= 0.004) continue;
        g.save();
        g.translate(cx2, cy2);
        g.rotate(rot);
        g.globalAlpha = a;
        g.drawImage(causticTex, -cw * 0.5, -ch * 0.5, cw, ch);
        g.restore();
      }
      g.globalAlpha = 1;
    }
    // 심해 궁궐의 등불이 아래에서 아련히 떠오른다
    const pal = smooth((d - 0.68) / 0.3);
    if (pal > 0.01) {
      g.globalCompositeOperation = 'source-over';
      const pg = g.createRadialGradient(w * 0.5, h * 0.84, 0, w * 0.5, h * 0.84, Math.max(w, h) * 0.55);
      pg.addColorStop(0, `rgba(255,206,128,${0.3 * pal})`);
      pg.addColorStop(0.2, `rgba(232,186,116,${0.23 * pal})`);
      pg.addColorStop(0.38, `rgba(190,156,100,${0.13 * pal})`);
      pg.addColorStop(0.62, `rgba(140,136,96,${0.05 * pal})`);
      pg.addColorStop(1, 'rgba(120,120,90,0)');
      g.fillStyle = pg;
      g.fillRect(0, 0, w, h);
    }
    // ── 본 캔버스(고해상도 DPR): 확대한 수중 배경 + 살짝 흔들리는 카메라 + 실사 기포·포말 ──
    sctx.save();
    sctx.globalAlpha = alpha;
    sctx.translate(Math.sin(t * 43) * w * 0.004, Math.cos(t * 37) * h * 0.004);
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'medium';
    sctx.drawImage(underCv, -2, -2, w + 4, h + 4);
    // 깊어질수록 빨라지는 낙하 속도 — 도착 직전엔 살짝 잦아든다
    const speedMul = (0.85 + 1.35 * d) * (1 - 0.5 * smooth((d - 0.8) / 0.2));
    const sz = Math.max(0.62, Math.min(1.2, Math.min(w, h) / 820)); // 화면 크기에 맞춘 기포 크기 보정
    const bubA = smooth((t - 0.1) / 0.22) * (1 - smooth((d - 0.86) / 0.14) * 0.5);
    // 입수 직후의 물거품 — 수면 근처에서 바글바글 솟아오르다 깊어지면 잦아든다
    const foamVis = 1 - smooth((d - 0.04) / 0.36);
    if (foamVis > 0.01) {
      for (const f of DIVE_FOAM) {
        const y = h - ((((tt * f.speed + f.off) % 1.3) + 1.3) % 1.3) * h;
        const x = f.x0 * w + Math.sin(f.wob + t * 3.4) * w * 0.012;
        const r = f.r * sz * (0.86 + 0.2 * Math.sin(t * 7 + f.wob));
        sctx.globalAlpha = alpha * f.a * foamVis;
        sctx.drawImage(foamTex, x - r, y - r, r * 2, r * 2);
      }
    }
    if (bubA > 0.01) {
      // 미세 거품 입자 — 아주 작은 반짝임들이 빠르게 위로 스친다
      sctx.globalCompositeOperation = 'lighter';
      for (const p of FIZZ) {
        const sp = p.speed * speedMul;
        const y = h - ((((tt * sp + p.off) % 1.3) + 1.3) % 1.3) * h;
        const x = p.x0 * w + Math.sin(p.wob + tt * p.f) * w * 0.01;
        const r = p.r * sz * 2.1;
        sctx.globalAlpha = alpha * p.a * bubA * (0.68 + 0.32 * Math.sin(p.wob + tt * p.f * 1.4));
        sctx.drawImage(speck, x - r, y - r, r * 2, r * 2);
      }
      sctx.globalCompositeOperation = 'source-over';
      // 보글보글 연달아 솟는 기포 줄 (작은 기포 무리)
      for (const s of BUB_STREAMS) {
        const sp = s.speed * speedMul;
        const ratio = s.ratio + 0.24 * clamp((sp - 0.9) / 4.2);
        for (let j = 0; j < s.n; j++) {
          const v = (((tt * sp + s.off + j * 0.052) % 1.3) + 1.3) % 1.3;
          const y = h - v * h;
          const x = s.x0 * w + (j - (s.n - 1) / 2) * s.spread * sz + Math.sin(s.ph + j * 0.8 + tt * s.f) * 4 * sz;
          const rx = s.r * (0.68 + 0.07 * j) * sz,
            ry = rx * ratio;
          sctx.globalAlpha = alpha * (0.5 + 0.075 * (s.n - j)) * bubA;
          sctx.drawImage(pearlMini, x - rx, y - ry, rx * 2, ry * 2);
        }
      }
      // 기포 떼 — 위로 스쳐 오르며, 빠를수록 세로로 미세하게 길쭉한 타원형
      const drawBub = (b) => {
        const sp = b.speed * speedMul;
        const y = h - ((((tt * sp + b.off) % 1.3) + 1.3) % 1.3) * h;
        const x = b.x0 * w + Math.sin(b.wob + tt * b.f) * w * 0.013;
        const rx = b.r * sz;
        const ratio = b.ratio + 0.28 * clamp((sp - 0.9) / 4.2); // 속도에 따라 살짝 더 길어지는 박진감
        const ry = rx * ratio;
        const a = alpha * b.a * bubA;
        if (b.tail) {
          // 빠르게 솟는 기포 뒤로 은은하게 번지는 물살 잔상 (가는 선 없이 부드럽게)
          sctx.globalAlpha = a * 0.2;
          const tw = rx * 2.1;
          sctx.drawImage(trailTex, x - tw * 0.5, y, tw, ry * 2.1);
        }
        sctx.globalAlpha = a;
        sctx.drawImage(rx >= 5.5 ? pearl : pearlMini, x - rx, y - ry, rx * 2, ry * 2);
      };
      for (const b of BUB_SMALL) drawBub(b);
      for (const b of BUB_MID) drawBub(b);
      for (const b of BUB_NEAR) drawBub(b);
    }
    // 카메라 바로 앞을 스쳐 지나가는 커다란 기포
    for (const b of DIVE_BIG) {
      const sp = b.speed * speedMul;
      const y = h - ((((tt * sp + b.off) % 1.35) + 1.35) % 1.35) * h;
      const x = b.x0 * w + Math.sin(b.wob + t * 2.2) * w * 0.02;
      const rx = b.r * sz;
      const ry = rx * (b.ratio + 0.1 * clamp((sp - 0.9) / 4.2));
      sctx.globalAlpha = alpha * b.a * bubA;
      sctx.drawImage(pearl, x - rx, y - ry, rx * 2, ry * 2);
    }
    sctx.globalAlpha = 1;
    sctx.restore();
  }

  function drawGate(now) {
    if (!surfW) return;
    const w = surfW,
      h = surfH;
    sctx.setTransform(surfDpr, 0, 0, surfDpr, 0, 0);
    sctx.globalAlpha = 1;
    sctx.globalCompositeOperation = 'source-over';
    if (!gateBusy) {
      drawSurfaceRest(reduceMotion ? 0 : now);
      return;
    }
    const t = (now - gateStart) / 1000;
    if (t >= DIVE_TOTAL) {
      setScene('hub', { push: true });
      return;
    }
    drawDive(t, w, h);
    // 마지막 구간: 잠수 화면이 서서히 걷히며 뒤에 준비된 허브(수중궁전)가 드러난다
    const fade = smooth((t - FADE_T) / (DIVE_TOTAL - FADE_T));
    if (fade > 0 && !document.body.classList.contains('gate-reveal')) document.body.classList.add('gate-reveal');
    surfaceCanvas.style.opacity = String(1 - fade);
  }

  function resetGate() {
    gateSound?.();
    gateSound = null;
    gateBusy = false;
    gateBtn.disabled = false;
    document.body.classList.remove('gate-opening', 'gate-reveal');
    gateHub.inert = false;
    gateHub.classList.remove('active');
    surfaceCanvas.style.opacity = '';
  }
  function openGate(silent) {
    if (gateBusy) return;
    if (silent) {
      // '소리없이 입장': 입수 효과음도 배경음악도 내지 않는다. 허브에서 듣던 배경음악이 켜져 있거나
      // 남아 있는 효과음이 있어도 전부 즉시 멈춰 무음으로 잠수하고, 우상단 동그란 BGM 버튼과 팝오버의 ON/OFF 토글은 꺼진(음소거 아이콘) 상태로 맞춘다.
      silenceAll();
      gateSound = null;
      silentEntry = true;
    } else {
      // 수면을 직접 눌러 들어오면 들으며 입장 — '소리없이 입장'으로 멈춰 두었던 배경음악도 다시 서서히 올린다.
      enableAudio();
      if ((!musicChosen || silentEntry) && track.paused) {
        musicChosen = true;
        playMusic(entranceSeconds);
      }
      silentEntry = false;
      gateSound = playDive();
    }
    if (reduceMotion) return setScene('hub', { push: true });
    gateBusy = true;
    gateBtn.disabled = true;
    gateHub.inert = true;
    gateHub.classList.add('active');
    document.body.classList.add('gate-opening');
    gateStart = performance.now();
    surfaceCanvas.style.opacity = '1';
  }
  gateBtn.addEventListener('click', () => openGate(false));
  if (gateSilent) gateSilent.addEventListener('click', () => openGate(true));
  let surfResize = 0;
  addEventListener('resize', () => {
    clearTimeout(surfResize);
    surfResize = setTimeout(fitSurface, 60);
  });
  requestAnimationFrame(drawWater);
  // data-go 버튼 (허브 카드, 하단 독, 이전/다음 버튼)
  let lastPointerType = 'mouse';
  document.addEventListener(
    'pointerdown',
    (e) => {
      lastPointerType = e.pointerType || 'mouse';
    },
    true,
  );
  let bubblePeekTimer = 0;
  document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-go]');
    if (!target) return;
    if (target.classList.contains('big-bubble')) {
      popSound(46);
      // 터치 기기: 첫 번째 톡에 이름과 한자가 떠오르며 꿀렁이고, 한 번 더 누르면 들어간다.
      if (lastPointerType === 'touch' && !target.classList.contains('is-peeking')) {
        $$('.big-bubble.is-peeking', bubbleField).forEach((b) => b.classList.remove('is-peeking'));
        target.classList.add('is-peeking');
        clearTimeout(bubblePeekTimer);
        bubblePeekTimer = setTimeout(() => target.classList.remove('is-peeking'), 3200);
        return;
      }
    }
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
    for (let tries = 0; tries < 220; tries++) {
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
    popSound(size);
    const x = parseFloat(el.style.left) || 0;
    const y = parseFloat(el.style.top) || 0;
    el.classList.remove('rise');
    el.classList.add('pop');
    // 물방울이 사방으로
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

  // 작은 물방울 크기 3단계 — 아기 기포(8~14px) · 작은 방울(16~24px) · 중간 방울(28~48px)
  const MINI_TIERS = [
    [8, 14],
    [16, 24],
    [28, 48],
  ];
  let miniSizeQueue = [];
  function hubMiniCount() {
    return bubbleField.clientWidth < 640 ? 10 : 16;
  }
  function planMiniSizes(count) {
    // 세 단계가 고르게 섞이도록 단계를 한 바퀴씩 돌린 뒤 섞는다
    const tiers = Array.from({ length: count }, (_, i) => i % MINI_TIERS.length);
    for (let i = tiers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tiers[i], tiers[j]] = [tiers[j], tiers[i]];
    }
    return tiers.map((t) => Math.round(rand(MINI_TIERS[t][0], MINI_TIERS[t][1])));
  }
  function nextMiniSize() {
    if (!miniSizeQueue.length) miniSizeQueue = planMiniSizes(hubMiniCount());
    return miniSizeQueue.shift();
  }

  function addMini(delay = 0) {
    const size = nextMiniSize();
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'mini-bubble';
    el.tabIndex = -1;
    el.setAttribute('aria-label', tr('js.miniBubble', '작은 물방울 터뜨리기'));
    el.style.setProperty('--s', size + 'px');
    // 아기 기포도 손가락으로 누르기 편하도록 투명한 누름 영역을 넓힌다
    el.style.setProperty('--hit', Math.max(5, Math.round((36 - size) / 2)) + 'px');
    // 작은 방울일수록 가볍게 빨리 떠오른다
    el.style.setProperty('--dur', (2.9 + size * 0.045 + rand(0.1, 0.9)).toFixed(2) + 's');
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
    $$('.mini-bubble, .bub-shard', bubbleField).forEach((n) => n.remove());
    const count = hubMiniCount();
    miniSizeQueue = planMiniSizes(count);
    for (let i = 0; i < count; i++) addMini(i * 45);
  }

  let hubResizeTimer = 0;
  window.addEventListener('resize', () => {
    if (document.body.dataset.scene !== 'hub') return;
    clearTimeout(hubResizeTimer);
    hubResizeTimer = setTimeout(seedHubBubbles, 220);
  });

  /* ───────────────────────── 2. 세계관 ───────────────────────── */

  const ending = $('.lore-ending');
  const endingLine = ending.querySelector('.ending-line');

  // '당신은...'을 누르면: 문장이 서서히 나타난다.
  ending.addEventListener('toggle', () => {
    if (ending.open && currentScene === 'world') {
      if (endingLine) {
        // 다시 열 때도 문장이 처음부터 천천히 나타나도록 애니메이션을 다시 시작
        endingLine.style.animation = 'none';
        void endingLine.offsetWidth;
        endingLine.style.animation = '';
      }
      ending.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'instant' : 'smooth' });
    }
  });

  const WORLDS = {
    pado: {
      name: '파도 왕국',
      badge: '동쪽 바다 아래',
      color: '#7fe0c4',
      paras: [
        '동쪽 바다 밑의 강국. 산호 기둥과 진주, 유리벽으로 지은 마법의 수중궁전이 자리해요. 궁전은 스스로 공기와 물의 무게를 지켜 내지요. 유리벽 너머로는 물고기 떼와 거대한 바다 생물이 오갑니다.',
        '진주와 산호, 해초와 광물, 조선과 수군, 무역이 발달했어요. 인간과 바다 수인이 함께 살며, 육지의 곡식과 약재를 들여옵니다.',
      ],
    },
    feather: {
      name: '깃털 왕국',
      badge: '동쪽의 하늘',
      color: '#a9d4ff',
      paras: [
        '동쪽에 자리한 인간과 새 수인의 무역국. 날아서 정찰하고 전령을 보내는 데 능하며, 비단과 약재를 다루지요.',
        '멸망 전의 흰털 왕국과는 오랜 친구 나라였다고 전해집니다.',
      ],
    },
    fang: {
      name: '송곳니 왕국',
      badge: '서쪽의 군사 강국',
      color: '#f0a486',
      paras: [
        '서쪽에 자리한 인간과 육식 수인의 군사 강국. 광물과 기병, 보병이 강하고 통상과 외교로 힘을 뻗어 나갑니다.',
        '지금은 파도 왕국과 팽팽한 긴장을 이어 가고 있어요.',
      ],
    },
    white: {
      name: '흰털 왕국',
      badge: '사라진 나라',
      color: '#f1ead9',
      paras: [
        '두 나라 사이에 있던 인간과 초식 수인의 농경 국가. 한옥과 기와 궁궐, 논밭과 목공이 발달했어요.',
        '파도 왕국과의 전쟁으로 멸망한 이곳은 어린 왕자 심청이 태어난 고향입니다.',
      ],
    },
  };

  const WORLDS_KO = koClone(WORLDS);

  const worldDetail = $('#worldDetail');
  const worldOrbs = $$('.world-orb');
  let openWorld = null;

  function renderWorld(id) {
    openWorld = id;
    worldOrbs.forEach((btn) => {
      const on = btn.dataset.world === openWorld;
      btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    });
    if (!openWorld) {
      worldDetail.innerHTML = '';
      return;
    }
    const w = WORLDS[openWorld];
    worldDetail.dataset.kingdom = openWorld;
    worldDetail.style.setProperty('--oc', w.color);
    worldDetail.innerHTML =
      '<div class="wd-head"><span class="wd-badge">' +
      w.badge +
      '</span></div>' +
      '<h3>' +
      w.name +
      '</h3>' +
      w.paras.map((p) => '<p class="wd-text">' + p + '</p>').join('');
    // 재등장 애니메이션
    worldDetail.style.animation = 'none';
    void worldDetail.offsetWidth;
    worldDetail.style.animation = '';
  }

  // 커서만 가져가도(마우스가 올라가도) 그 나라가 펼쳐진다.
  worldOrbs.forEach((btn) => {
    const open = () => renderWorld(btn.dataset.world);
    btn.addEventListener('click', open);
    btn.addEventListener('mouseenter', open);
    btn.addEventListener('focus', open);
  });

  /* ───────────────────────── 3. 인물 ───────────────────────── */

  renderWorld('pado');
  const SIM_STAGES = [
    {
      label: '영아기',
      sub: '생후 10개월 무렵',
      img: ROOT + 'assets/simcheong-infant.png?v=infant3',
      alt: '거북이 등껍질을 메고 노란 공갈젖꼭지를 물고 앉아 있는 아기 토끼 수인 심청',
      chips: ['생후 10개월 무렵', '은발 · 군청빛 눈', '호기심 많음'],
      look: '은빛 머리카락 끝이 점점 검게 물들고, 길고 복슬한 은빛 토끼 귀와 까만 끝의 솜꼬리가 보여요. 눈처럼 흰 살결에 발그레한 뺨, 크고 맑은 군청색 눈동자와 길다란 속눈썹. 웃을 때 보이는 작은 앞니가 위아래로 하나씩 있어요.',
      heart:
        '호기심이 많고 천진난만해요. 좋아하는 사람에게는 두 팔을 벌려 아낌없이 애정을 표현하지요. 포근한 품과 햇살, 그림, 작은 생물을 좋아하고 낯선 곳과 큰 소리에는 놀라기도 해요.',
    },
    {
      label: '유아기',
      sub: '만 1~5세 무렵',
      img: ROOT + 'assets/simcheong-toddler.png',
      alt: '두 주먹을 볼에 대고 환하게 웃는 유아기 심청',
      chips: ['만 1~5세 무렵', '남색 한복', '장난기 한 뼘'],
      look: '머리카락이 한결 길어져 양쪽 끝을 남색 끈으로 묶었어요. 깃과 소매에 은은한 무늬가 들어간 남색 한복이 잘 어울리고, 커다란 군청빛 눈과 길게 늘어진 토끼 귀는 그대로예요.',
      heart:
        '아장아장 걷고 말을 배우며 세상이 넓어지는 시기. 귀를 만지며 장난을 치거나 비눗방울을 불며 노는 것을 좋아해요. 웃음이 많아졌지만, 마음에 안 들면 입을 삐죽이고 고개를 젓는 고집도 한 뼘 자랐답니다.',
    },
    {
      label: '소년기',
      sub: '만 6~12세 무렵',
      img: ROOT + 'assets/simcheong-boy.png?v=20261225',
      alt: '두 손을 모으고 서 있는 소년기 심청',
      chips: ['만 6~12세 무렵', '남색 도포', '옳고 그름을 따짐'],
      look: '이목구비가 또렷해지고, 흰 속옷 위에 짙은 남색 도포를 곱게 입어요. 길어진 토끼 귀와 양갈래로 묶은 은발, 까맣게 물든 귀 끝이 인상적이지요.',
      heart:
        '옳고 그름을 따지기 시작하고, 호기심이 많은 만큼 장난도 늘었어요. 서운하면 팔짱을 끼고 시무룩해지지만 금세 풀리고, 글과 그림, 작은 물고기와 해마를 오래 들여다보는 아이로 자랐어요.',
    },
    {
      label: '청소년기',
      sub: '만 13~17세 무렵',
      img: ROOT + 'assets/simcheong-teen.png',
      alt: '흰 한복을 입고 단정하게 서 있는 청소년기 심청',
      chips: ['만 13~17세 무렵', '흰 한복', '대금 · 활쏘기'],
      look: '어른의 키에 가까워지고, 흰 한복을 단정하게 차려입어요. 은빛 장발과 길게 뻗은 토끼 귀, 맑은 군청빛 눈빛이 한결 깊어졌지요.',
      heart:
        '자기 것을 스스로 정하려 하고, 마음을 나눌 친구를 가려요. 마음을 숨기려 애쓰지만, 대금을 불거나 활시위를 당길 때는 누구보다 진지한 얼굴이랍니다.',
    },
    {
      label: '청년기',
      sub: '성인이 된 뒤',
      img: ROOT + 'assets/simcheong-adult.png?v=20261226a',
      alt: '부드럽게 미소 짓는 청년기 심청',
      chips: ['성인이 된 뒤', '차분한 미소', '차분하고 신중함'],
      look: '어깨까지 흐르는 은빛 머리와 검은 끝의 귀, 남색과 흰빛이 어우러진 성인 도포. 눈매는 차분하고, 웃을 때의 미소는 한결 부드러워요.',
      heart:
        '예의가 바르고 차분하며, 한번 마음을 준 사람에게는 오래 곁을 지켜요. 책임을 무겁게 여기고 결정을 내릴 때 신중하지만, 손끝에 옥구슬을 올리고 빛에 비춰 보는 모습도 그대로랍니다.',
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
      role: '해달 수인 · 궁중 신하',
      kind: 'ju',
      img: ROOT + 'assets/jujaheon.png?v=20261225',
      alt: '둥근 안경을 쓰고 흰 떡을 든 채 미소 짓는 해달 수인 주자헌의 상반신',
      chips: ['25세', '182cm', '가는 동그란 안경'],
      look: '연갈색 머리와 눈, 가느다란 눈매에 가는 둥근 안경이 잘 어울려요. 작고 둥근 해달 귀와 길고 매끈한 꼬리, 단정한 적갈색(밤색) 도포를 차려입고 손에는 흰 떡을 들고 있지요.',
      heart:
        '능글맞고 사교적이며 눈치가 빨라요. 분위기를 바꾸는 데 능하고, 농담 섞인 다정한 말투로 상대를 편안하게 만들지요. 먹고 마시고 노는 것과 낮잠을 좋아하고, 상대가 원하는 말과 꼭 필요한 말을 구분해서 전하는 유능한 신하예요.',
      quote: '“도련님, 약과가 발이 달려 도망이라도 갔습니까?”',
      quoteCite: '— 주자헌의 말버릇',
    },
    bae: {
      name: '배석교',
      role: '거북이 수인 · 파도 왕국 장군',
      kind: 'bae',
      img: ROOT + 'assets/baeseokgyo.png?v=20261228a',
      alt: '초록 두건과 군복을 갖추고 양손을 허리에 짚은 거북이 수인 배석교의 상반신',
      chips: ['42세', '198cm', '초록 두건 · 금색 어깨 장식'],
      look: '두툼한 골격과 굵은 근육, 구릿빛 피부. 검은 초록빛 머리와 짙은 눈썹, 수염 자국이 남아 있어요. 등껍질은 없어요. 앙증맞은 짧은 거북이 꼬리는 있지요. 금색 어깨 장식이 달린 짙은 초록빛 무복을 입지요.',
      heart:
        '과묵하고 표현이 서툴지만 책임감이 누구보다 깊어요. 군무와 훈련에서는 빈틈없이 엄정하고, 말보다 행동으로 보여 주지요. 마음을 표현하는 자리에서는 한 박자 늦고 서툴지만, 그만큼 진심이 묵직해요.',
      quote: '“소장이 하겠습니다. 물러서십시오.”',
      quoteCite: '— 배석교의 말버릇',
    },
  };

  const SIM_STAGES_KO = koClone(SIM_STAGES);
  const CHARS_KO = koClone(CHARS);

  const charImg = $('#charImg');
  const charPlate = $('.char-plate');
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
    let data, plateName = '', plateSub = '';
    if (isSim) {
      const st = SIM_STAGES[curStage];
      data = st;
      plateName = tr('chars.sim.name', '심청');
      plateSub = st.label;
    } else {
      data = c;
    }

    charName.textContent = isSim ? tr('chars.sim.name', '심청') : c.name;
    charRole.textContent = isSim ? tr('chars.sim.roleLong', '토끼 수인 · 다섯 시절의 얼굴') : c.role;
    // 프사 캡션(이름·종족)은 본문 제목·역할과 겹치므로 심청의 시절 표시일 때만 보여 준다.
    charPlate.hidden = !isSim;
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

    // '젖은 편지'는 심청 탭을 볼 때만 아래에 함께 보인다
    simLetters.hidden = !isSim;
  }

  function selectChar(next) {
    if (next === curChar) return;
    curChar = next;
    charTabs.forEach((t) => {
      const on = t.dataset.char === curChar;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    renderChar();
    // 인물 바뀌면 정보 패널 살짝 등장
    const info = $('#charInfo');
    info.style.animation = 'none';
    void info.offsetWidth;
    info.style.animation = 'detailIn .4s ease both';
  }

  // 마우스를 올리기만 해도(그리고 키보드 포커스만 가도) 그 인물이 펼쳐진다.
  charTabs.forEach((tab) => {
    const pick = () => selectChar(tab.dataset.char);
    tab.addEventListener('click', pick);
    tab.addEventListener('mouseenter', pick);
    tab.addEventListener('focus', pick);
  });

  function selectStage(idx) {
    if (!Number.isFinite(idx) || idx === curStage) return;
    curStage = idx;
    if (curChar !== 'sim') {
      curChar = 'sim';
      charTabs.forEach((t) => {
        const on = t.dataset.char === 'sim';
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      renderChar();
    } else {
      renderChar();
    }
    const info = $('#charInfo');
    info.style.animation = 'none';
    void info.offsetWidth;
    info.style.animation = 'detailIn .4s ease both';
  }

  // 심청의 다섯 시절은 이름에 커서를 올리기만 해도 그 시절의 설명으로 바뀐다.
  stagePills.forEach((p) => {
    const pick = () => selectStage(Number(p.dataset.stage));
    p.addEventListener('click', pick);
    p.addEventListener('mouseenter', pick);
    p.addEventListener('focus', pick);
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

  /* ───────────────────────── 3-1. 심청 · 젖은 편지 ───────────────────────── */

  // 여러 통의 편지를 차례로 담아 둘 수 있는 목록 — 시간순 6통
  // ① 첫번째 소식(첫해) ② 이백삼십아홉번째(다섯해) ③ 삼백 여든 두 번째(여덟해)
  // ④ 칠백마흔 네번째(열넷해) ⑤ 칠백마흔 일흔번째(열넷해) ⑥ 일천번째(스무해)
  const SIM_LETTERS = [
    {
      id: '1',
      title: '첫번째 소식(첫해의 편지)',
      img: ROOT + 'assets/simcheong-letter-1.webp?v=2',
      alt: '형체를 알아볼 수 없을 만큼 젖고 검게 번진 첫 그림 편지',
      lead: '형체를 알아볼 수 없을 만큼 젖고 검게 번진 첫 그림 편지',
      body: '형체를 알아볼 수 없을 만큼 젖고 검게 번진 첫 그림 편지',
    },
    {
      id: 'toddler',
      title: '이백 서른 아홉 번째 소식(다섯해의 편지)',
      img: ROOT + 'assets/simcheong-letter-toddler.webp',
      alt: '연분홍빛 줄지에 붓·먹으로 동그랗게 그린 토끼·물고기 그림과 삐뚤빼뚤 쓴 아기 글씨 「아버ㅇ너재오새ㅇㅗㅍㄴ ㅣㄱㄱ거」',
      body: '아버ㅇ너재오새ㅇㅗㅍㄴ ㅣㄱㄱ거',
    },
    {
      id: '382',
      title: '삼백 여든 두 번째 소식(여덟해의 편지)',
      img: ROOT + 'assets/simcheong-letter-382.webp?v=2',
      alt: '또박또박 적은 심청의 편지가 담긴 누런 한지 편지지와 붉은 낙관 세 개',
      body: `아버지, 청입니다.
삼백 여든 두 번째 소식을 전합니다.

오늘은 처음으로 글을 써봤습니다.

혹여나 제가 보낸 편지가 그림이라 글이 없어서 어떻게 답장을 써야할지 몰라 못보내신걸까봐
열심히 글도 배웠습니다.
자헌이 제대로 썼는지도 봐줬습니다.

저는 잘 지냅니다. 공부도 잘하고 가리는 것도 없고 말도 잘 듣고 지냅니다.
만나게 되면 아버지의 보물이 얼마나 빛이 나는지 보여드리고 싶습니다.

아버지
많이 보고 싶습니다.

이제는 답장을 주실 수 있을런지요?
기다리겠습니다.

기다리는건 익숙하니 천천히 보내주셔도 됩니다.

-심청이 올림`,
    },
    {
      id: '744',
      title: '칠백마흔 네번째 소식(열넷해의 편지)',
      img: ROOT + 'assets/simcheong-letter-744.webp',
      alt: '한지에 적은 심청의 편지 — 아버지, 저를 버리신 겁니까. 제가 미운겁니까 오신다면서 거짓말쟁이. 이제 편지는 안쓸겁니다. 아버지도 당해보십시오.',
      body: '아버지, 저를 버리신 겁니까. 제가 미운겁니까 오신다면서 거짓말쟁이. 이제 편지는 안쓸겁니다. 아버지도 당해보십시오.',
    },
    {
      id: '747',
      title: '칠백마흔 일흔번째 소식(열넷해의 편지)',
      img: ROOT + 'assets/simcheong-letter-747.webp',
      alt: '한지에 적은 심청의 편지 — 떼 써서 죄송합니다. 투정부리지 않겠습니다 안 데리러 와도 좋으니 답장만이라도 해주세요 보고싶습니다. 제발',
      body: '떼 써서 죄송합니다. 투정부리지 않겠습니다  안 데리러 와도 좋으니 답장만이라도 해주세요 보고싶습니다. 제발',
    },
    {
      id: '1000',
      title: '일천번째 소식(스무해의 편지)',
      img: ROOT + 'assets/simcheong-letter-1000.webp?v=3',
      alt: '대부분이 불에 타 버려 「아버지」만 간신히 남아 있는 한지 편지',
      lead: '「아버지」라는 말만 남기고 대부분이 불에 타 버린 편지',
      body: '아버지\n\n(대부분이 불에 타 알아볼 수 없다.)',
    },
  ];

  const SIM_LETTERS_KO = koClone(SIM_LETTERS);

  const simLetters = $('#simLetters');
  const letterList = $('#letterList');
  const letterModal = $('#letterModal');
  const letterModalPanel = $('#letterModalPanel');
  const letterModalImg = $('#letterModalImg');
  const letterModalTitle = $('#letterModalTitle');
  const letterModalBody = $('#letterModalBody');
  const letterClose = $('#letterClose');
  const letterFlip = $('#letterFlip');
  const letterFlipFront = $('.letter-front', letterFlip);
  const letterFlipBack = $('.letter-back', letterFlip);
  let lastLetterFocus = null;

  function letterLead(body) {
    return body
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 2)
      .join(' ');
  }

  // 편지 목록(6통)을 현재 언어로 다시 그린다 — 언어가 바뀌면 applyLanguage()가 다시 부른다
  function buildLetterList() {
    letterList.innerHTML = '';
    SIM_LETTERS.forEach((letter, index) => {
      const li = document.createElement('li');
      li.className = 'letter-item';
      li.style.setProperty('--i', index);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'letter-card';
      card.dataset.letter = letter.id;
      card.setAttribute('aria-haspopup', 'dialog');
      card.setAttribute('aria-label', letter.title + ' — ' + tr('js.letterOpen', '편지 펼쳐 보기'));
      const thumb = document.createElement('span');
      thumb.className = 'letter-thumb';
      if (letter.thumbPos) thumb.style.setProperty('--thumb-pos', letter.thumbPos);
      thumb.innerHTML = '<img src="' + letter.img + '" alt="" loading="lazy" decoding="async" />';
      const meta = document.createElement('span');
      meta.className = 'letter-meta';
      meta.innerHTML =
        '<span class="letter-kicker">' +
        tr('letters.cardKicker', '심청이 아버지께') +
        '</span>' +
        '<strong class="letter-title"></strong>' +
        '<span class="letter-preview"></span>' +
        '<span class="letter-open">' +
        tr('letters.open', '편지 펼쳐 보기') +
        ' <i aria-hidden="true">↗</i></span>';
      meta.querySelector('.letter-title').textContent = letter.title;
      meta.querySelector('.letter-preview').textContent = letter.lead || letterLead(letter.body);
      card.append(thumb, meta);
      card.addEventListener('click', () => openLetter(letter, card));
      li.appendChild(card);
      letterList.appendChild(li);
    });
  }
  buildLetterList();

  // 스크롤이 닿으면 책장을 넘기듯 편지들이 차례로 펼쳐진다.
  // (장면에 들어온 순간 화면에 걸쳐 있어도, 실제로 아래로 스크롤을 내리기 전까지는 접힌 채로 둔다)
  let letterInView = false;
  function maybeUnfoldLetters() {
    if (simLetters.classList.contains('is-unfolded')) return;
    if (simLetters.hidden || currentScene !== 'characters') return;
    if (!letterInView || window.scrollY < 24) return;
    simLetters.classList.add('is-unfolded');
    window.removeEventListener('scroll', maybeUnfoldLetters);
  }
  if ('IntersectionObserver' in window) {
    const letterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          letterInView = entry.isIntersecting;
          maybeUnfoldLetters();
        });
      },
      { threshold: 0.2, rootMargin: '0px 0px -4% 0px' },
    );
    letterObserver.observe(simLetters);
    window.addEventListener('scroll', maybeUnfoldLetters, { passive: true });
  } else {
    simLetters.classList.add('is-unfolded');
  }

  function setLetterFlip(flipped) {
    letterFlip.classList.toggle('is-flipped', flipped);
    letterFlip.setAttribute('aria-pressed', flipped ? 'true' : 'false');
    letterFlip.setAttribute('aria-label', flipped ? tr('letters.flipShowFront', '편지 앞장 보기') : tr('letters.flipShowBack', '편지 뒷장 보기'));
    letterFlipFront.setAttribute('aria-hidden', flipped ? 'true' : 'false');
    letterFlipBack.setAttribute('aria-hidden', flipped ? 'false' : 'true');
  }
  letterFlip.addEventListener('click', () => setLetterFlip(!letterFlip.classList.contains('is-flipped')));
  letterFlip.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    setLetterFlip(!letterFlip.classList.contains('is-flipped'));
  });

  function openLetter(letter, trigger) {
    lastLetterFocus = trigger || document.activeElement;
    letterModalTitle.textContent = letter.title;
    letterModalImg.src = letter.img;
    letterModalImg.alt = letter.alt;
    letterModalBody.textContent = letter.body || letter.note || '';
    letterModalBody.classList.toggle('is-note', !letter.body);
    setLetterFlip(false);
    letterModal.hidden = false;
    document.body.classList.add('letter-open');
    letterModalPanel.scrollTop = 0;
    letterClose.focus({ preventScroll: true });
  }

  function closeLetter() {
    if (letterModal.hidden) return;
    letterModal.hidden = true;
    document.body.classList.remove('letter-open');
    setLetterFlip(false);
    if (lastLetterFocus && document.contains(lastLetterFocus)) lastLetterFocus.focus({ preventScroll: true });
  }

  letterModal.addEventListener('click', (e) => {
    if (e.target.closest('[data-letter-close]')) closeLetter();
  });
  letterModal.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeLetter();
      return;
    }
    if (e.key !== 'Tab') return;
    const focusable = $$('button, [href], [tabindex]:not([tabindex="-1"])', letterModal).filter(
      (node) => !node.hidden && node.offsetParent !== null,
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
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

  const ZONE_KO = koClone(ZONE);
  const ROOMS_KO = koClone(ROOMS);
  const ROOM_MAP = Object.fromEntries(ROOMS.map((r) => [r.id, r]));
  const mapEl = $('#palaceMap');
  const mapEdges = $('#mapEdges');
  const mapScroll = $('#mapScroll');
  const mapZoomLabel = $('#mapZoomLabel');
  const roomPanel = $('#roomPanel');
  const roomPanelDefault = roomPanel.innerHTML;
  let activeRoom = null; // 클릭으로 고정한 방
  let hoverRoom = null; // 커서가 올라가 있는 방

  /* ── 규모·성격별 궁궐 건물 벡터 그림 ── */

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

  // 궁궐 안내도: 건물과 정원, 연못을 선화로 표시
  function buildingSprite(r) {
    const roof =
      '<path d="M3 33 Q30 36 41 14 H79 Q90 36 117 33 Q108 46 60 44 Q12 46 3 33Z" fill="#15445b"/><path d="M18 43V76H102V43M32 44V75M88 44V75M50 75V49H70V75M10 80H110"/>';
    const symbols = {
      pond: '<ellipse cx="60" cy="50" rx="52" ry="27" fill="#146080"/><path d="M20 48Q30 40 40 48T60 48T80 48T100 48M33 58Q43 50 53 58T73 58"/>',
      garden:
        '<path d="M30 78V38M85 78V42M8 78H112"/><circle cx="30" cy="34" r="22"/><circle cx="85" cy="39" r="18"/>',
      swing: '<path d="M14 80L25 14H95L106 80M40 14V60H80V14M37 64H83"/>',
      plaza: '<path d="M60 6L114 43L60 82L6 43Z"/><circle cx="60" cy="43" r="18" fill="#f5ddaa"/>',
      secret: '<circle cx="60" cy="42" r="25" stroke-dasharray="4 6"/><circle cx="60" cy="42" r="7"/>',
      window: '<circle cx="60" cy="43" r="37"/><path d="M23 43H97M60 6V80M33 20L87 66M33 66L87 20"/>',
      wall: '<path d="M4 72V23H24V38H43V23H77V38H96V23H116V72Z"/>',
      corridor: '<path d="M2 30H118M2 41H118M9 41V70M34 41V70M60 41V70M86 41V70M111 41V70M2 71H118"/>',
    };
    let shape = symbols[r.kind] || roof;
    if (r.kind === 'grand' || r.double)
      shape =
        '<g transform="translate(17 -6) scale(.72)">' +
        roof +
        '</g><g transform="translate(0 16) scale(1 .87)">' +
        roof +
        '</g>';
    if (r.kind === 'gate') shape += '<path d="M42 76V60 A18 18 0 0 1 78 60V76" fill="#031426"/>';
    if (r.special === 'moon') shape += '<circle cx="96" cy="12" r="9" fill="#fff4cf"/>';
    if (r.steam) shape += '<path d="M28 25Q20 16 28 8M95 25Q87 16 95 8" fill="none"/>';
    return (
      '<svg class="bld" aria-hidden="true" viewBox="0 0 120 90" preserveAspectRatio="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" fill="#092638">' +
      shape +
      '</svg>'
    );
  }
  function drawMapEdges() {
    if (!mapEdges || !mapEdges.getContext) return;
    const ctx = mapEdges.getContext('2d');
    const W = mapEdges.width,
      H = mapEdges.height;
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    const seen = new Set();
    ROOMS.forEach((r) => {
      (r.links || []).forEach((to) => {
        const key = [r.id, to].sort().join('|');
        if (seen.has(key)) return;
        seen.add(key);
        const t = ROOM_MAP[to];
        if (!t) return;
        const secret = !!(r.secret || t.secret);
        ctx.strokeStyle = secret ? '#bda4e477' : '#c5eaff99';
        ctx.setLineDash(secret ? [2, 10] : [8, 5]);
        ctx.beginPath();
        ctx.moveTo(r.x, r.y * MAP_SY);
        ctx.lineTo(t.x, t.y * MAP_SY);
        ctx.stroke();
      });
    });
  }

  function buildMap() {
    if (!mapEl || mapEl.dataset.built) return;
    mapEl.dataset.built = '1';

    drawMapEdges();

    // 방 버튼 — 규모·성격별 벡터 그림와 크기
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
      btn.style.setProperty('--x', (r.x / MAP_W) * 100 + '%');
      btn.style.setProperty('--y', ((r.y * MAP_SY) / MAP_H) * 100 + '%');
      btn.style.setProperty('--w', w);
      btn.style.setProperty('--h', h);
      btn.dataset.room = r.id;
      btn.setAttribute('aria-controls', 'roomPanel');
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = buildingSprite(r) + '<span class="room-label">' + r.name + '</span>';
      btn.setAttribute('aria-label', r.name + ' — ' + ZONE[r.zone].label);
      btn.addEventListener('click', () => selectRoom(r.id));
      btn.addEventListener('mouseenter', () => previewRoom(r.id));
      btn.addEventListener('focus', () => previewRoom(r.id));
      mapEl.appendChild(btn);
    });
    mapEl.addEventListener('mouseleave', restoreRoom);
    mapEl.addEventListener('focusout', (e) => {
      if (!mapEl.contains(e.relatedTarget)) restoreRoom();
    });
  }

  function highlightRoom(id) {
    $$('.room', mapEl).forEach((b) => {
      const on = b.dataset.room === id;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  // 방을 고르기 전 기본 안내 패널 — 현재 언어로 다시 그린다
  function renderRoomPanelDefault() {
    roomPanel.style.removeProperty('--zc');
    roomPanel.innerHTML =
      '<p class="room-zone" style="--zc: #6fd6b8">' +
      tr('palace.panelZone', '궁궐 안내도') +
      '</p><h3 class="room-name">' +
      tr('palace.panelTitle', '방을 골라 보세요') +
      '</h3><ul class="room-legend">' +
      [
        ['center', '#6fd6b8'],
        ['inner', '#e8c77a'],
        ['outer', '#e07a5f'],
        ['road', '#8fb8e8'],
        ['east', '#7fd9a4'],
        ['west', '#c9a6e8'],
      ]
        .map(([z, c]) => '<li><i style="--zc: ' + c + '"></i>' + ZONE[z].label + '</li>')
        .join('') +
      '</ul>';
  }

  // 지도 위 방 이름표·접근성 이름을 현재 언어로 맞춘다
  function refreshMapLabels() {
    $$('.room', mapEl).forEach((btn) => {
      const r = ROOM_MAP[btn.dataset.room];
      if (!r) return;
      const label = btn.querySelector('.room-label');
      if (label) label.textContent = r.name;
      btn.setAttribute('aria-label', r.name + ' — ' + ZONE[r.zone].label);
    });
  }

  function renderRoomPanel(id) {
    if (!id || !ROOM_MAP[id]) {
      renderRoomPanelDefault();
      return;
    }
    const r = ROOM_MAP[id];
    const zone = ZONE[r.zone];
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
      (links ? '<div class="room-links"><span>' + tr('palace.links', '이어짐') + '</span>' + links + '</div>' : '');

    roomPanel.style.animation = 'none';
    void roomPanel.offsetWidth;
    roomPanel.style.animation = '';
  }

  // 클릭: 방을 고정하고 지도와 안내 패널을 그 방으로 맞춘다.
  function selectRoom(id) {
    const r = ROOM_MAP[id];
    if (!r) return;
    activeRoom = id;
    hoverRoom = null;
    highlightRoom(id);
    renderRoomPanel(id);
    centerMapOnEnter();
    if (window.matchMedia('(max-width: 959px)').matches) {
      roomPanel.scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth', block: 'nearest' });
    }
  }

  // 호버(또는 키보드 포커스): 커서가 스친 구역의 설명을 바로 보여 준다.
  function previewRoom(id) {
    if (!ROOM_MAP[id]) return;
    if (id === (hoverRoom || activeRoom)) return;
    hoverRoom = id;
    highlightRoom(id);
    renderRoomPanel(id);
  }

  function restoreRoom() {
    if (hoverRoom === null) return;
    hoverRoom = null;
    highlightRoom(activeRoom);
    renderRoomPanel(activeRoom);
  }

  roomPanel.addEventListener('click', (event) => {
    const link = event.target.closest('[data-link]');
    if (!link) return;
    selectRoom(link.dataset.link);
    roomPanel.tabIndex = -1;
    roomPanel.focus({ preventScroll: true });
  });
  buildMap();

  /* ── 궁궐 지도 확대·축소 (버튼 · 휠 · 끌기 · 핀치) ── */

  const mapZoom = { min: 1, max: 3, step: 0.25, value: 1 };

  function applyMapZoom(next, anchor) {
    const clamped = Math.min(mapZoom.max, Math.max(mapZoom.min, Math.round(next * 100) / 100));
    if (clamped === mapZoom.value) return;
    const rect = mapScroll.getBoundingClientRect();
    const px = anchor ? anchor.x - rect.left : mapScroll.clientWidth / 2;
    const py = anchor ? anchor.y - rect.top : mapScroll.clientHeight / 2;
    const rx = (mapScroll.scrollLeft + px) / (mapScroll.scrollWidth || 1);
    const ry = (mapScroll.scrollTop + py) / (mapScroll.scrollHeight || 1);
    mapZoom.value = clamped;
    mapEl.style.setProperty('--mz', clamped);
    mapZoomLabel.textContent = Math.round(clamped * 100) + '%';
    mapScroll.classList.toggle('is-zoomed', clamped > 1);
    mapScroll.scrollLeft = rx * mapScroll.scrollWidth - px;
    mapScroll.scrollTop = ry * mapScroll.scrollHeight - py;
  }

  $('#mapZoomIn').addEventListener('click', () => applyMapZoom(mapZoom.value + mapZoom.step));
  $('#mapZoomOut').addEventListener('click', () => applyMapZoom(mapZoom.value - mapZoom.step));
  $('#mapZoomReset').addEventListener('click', () => {
    applyMapZoom(mapZoom.min);
    centerMapOnEnter();
  });

  // 휠: 위로 굴리거나 Ctrl+휠(트랙패드 핀치)이면 확대, 확대 중 아래로 굴리면 축소.
  // 100%에서 아래로 굴릴 때는 페이지 스크롤에 맡긴다.
  mapScroll.addEventListener(
    'wheel',
    (e) => {
      if (e.deltaY === 0) return;
      const dir = e.deltaY < 0 ? 1 : -1;
      if (dir < 0 && mapZoom.value <= mapZoom.min && !e.ctrlKey) return;
      e.preventDefault();
      applyMapZoom(mapZoom.value + dir * (e.ctrlKey ? mapZoom.step * 0.5 : mapZoom.step), {
        x: e.clientX,
        y: e.clientY,
      });
    },
    { passive: false },
  );

  // 마우스로 끌어서 옮기기 (터치는 브라우저 기본 스크롤 사용)
  let mapDrag = null;
  let mapClickGuardUntil = 0;
  mapScroll.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    mapDrag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      left: mapScroll.scrollLeft,
      top: mapScroll.scrollTop,
      moved: false,
    };
  });
  window.addEventListener('pointermove', (e) => {
    if (!mapDrag || e.pointerId !== mapDrag.id) return;
    const dx = e.clientX - mapDrag.x;
    const dy = e.clientY - mapDrag.y;
    if (!mapDrag.moved && Math.hypot(dx, dy) > 5) {
      mapDrag.moved = true;
      mapScroll.classList.add('is-dragging');
    }
    if (!mapDrag.moved) return;
    mapScroll.scrollLeft = mapDrag.left - dx;
    mapScroll.scrollTop = mapDrag.top - dy;
  });
  const endMapDrag = (e) => {
    if (!mapDrag || e.pointerId !== mapDrag.id) return;
    if (mapDrag.moved) mapClickGuardUntil = performance.now() + 120;
    mapDrag = null;
    mapScroll.classList.remove('is-dragging');
  };
  window.addEventListener('pointerup', endMapDrag);
  window.addEventListener('pointercancel', endMapDrag);
  mapScroll.addEventListener(
    'click',
    (e) => {
      if (performance.now() < mapClickGuardUntil) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );

  // 터치 두 손가락 핀치 확대·축소
  const mapTouches = new Map();
  let mapPinch = null;
  mapScroll.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    mapTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (mapTouches.size === 2) {
      const [a, b] = [...mapTouches.values()];
      mapPinch = {
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        zoom: mapZoom.value,
      };
    }
  });
  mapScroll.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch' || !mapTouches.has(e.pointerId)) return;
    mapTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!mapPinch || mapTouches.size !== 2) return;
    const [a, b] = [...mapTouches.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    const cx = (a.x + b.x) / 2;
    const cy = (a.y + b.y) / 2;
    applyMapZoom(mapPinch.zoom * (dist / mapPinch.dist), { x: cx, y: cy });
  });
  const endMapTouch = (e) => {
    if (e.pointerType !== 'touch') return;
    mapTouches.delete(e.pointerId);
    if (mapTouches.size < 2) mapPinch = null;
  };
  mapScroll.addEventListener('pointerup', endMapTouch);
  mapScroll.addEventListener('pointercancel', endMapTouch);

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

  const SEASONS_KO = koClone(SEASONS);
  const SPOTS_KO = Object.fromEntries(koClone(SPOTS).map((s) => [s.id, s]));

  const seasonTabs = $$('.season-tab');
  const seasonStage = $('#seasonStage');
  const spotTabs = $$('.spot-tab');
  const spotGrid = $('#spotGrid');
  let activeSeason = 'spring';
  let activeCat = 'sight';

  function renderSeason(key) {
    const s = SEASONS[key];
    if (!s || !seasonStage) return;
    activeSeason = key;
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
    activeCat = cat;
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
          '<span class="spot-desc-wrap"><span class="spot-desc">' +
          sp.desc +
          '</span></span>' +
          '</button>',
      )
      .join('');
    $$('.spot-card', spotGrid).forEach((card) => {
      card.addEventListener('click', () => {
        const wasOpen = card.getAttribute('aria-expanded') === 'true';
        $$('.spot-card', spotGrid).forEach((c) => {
          c.setAttribute('aria-expanded', c === card && !wasOpen ? 'true' : 'false');
        });
      });
    });
  }

  // 계절과 명소/놀거리 탭도 커서만 올리면 그 내용으로 바뀐다.
  seasonTabs.forEach((t) => {
    const pick = () => renderSeason(t.dataset.season);
    t.addEventListener('click', pick);
    t.addEventListener('mouseenter', pick);
    t.addEventListener('focus', pick);
  });
  spotTabs.forEach((t) => {
    const pick = () => renderSpots(t.dataset.cat);
    t.addEventListener('click', pick);
    t.addEventListener('mouseenter', pick);
    t.addEventListener('focus', pick);
  });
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

  /* ───────────────────────── 다국어 적용 ───────────────────────── */

  // 현재 언어(ko·en·ja·zh-CN·zh-TW)로 데이터와 화면을 다시 칠한다 — 시작 시 한 번, 언어를 바꿀 때마다.
  function applyLanguage() {
    const D = tx(); // en·ja·zh-CN·zh-TW 번역 묶음 · 한국어(ko)면 null → 한국어 원본 유지
    // 1) 세계관
    Object.keys(WORLDS).forEach((id) => {
      const base = WORLDS_KO[id];
      const t = D && D.worlds && D.worlds[id];
      WORLDS[id] = t
        ? { ...base, name: t.name, badge: t.badge, paras: t.paras.slice() }
        : { ...base, paras: base.paras.slice() };
    });
    // 2) 심청 다섯 시절
    SIM_STAGES.forEach((st, i) => {
      const base = SIM_STAGES_KO[i];
      const t = D && D.stages && D.stages[i];
      st.label = t ? t.label : base.label;
      st.sub = t ? t.sub : base.sub;
      st.alt = t ? t.alt : base.alt;
      st.chips = (t ? t.chips : base.chips).slice();
      st.look = t ? t.look : base.look;
      st.heart = t ? t.heart : base.heart;
    });
    // 3) 인물
    Object.keys(CHARS).forEach((id) => {
      const base = CHARS_KO[id];
      const t = D && D.chars && D.chars[id];
      const c = CHARS[id];
      c.name = t && t.name ? t.name : base.name;
      c.role = t && t.role ? t.role : base.role;
      if (base.alt != null) c.alt = t && t.alt ? t.alt : base.alt;
      if (base.chips != null) c.chips = t && t.chips ? t.chips.slice() : base.chips.slice();
      if (base.look != null) c.look = t && t.look ? t.look : base.look;
      if (base.heart != null) c.heart = t && t.heart ? t.heart : base.heart;
      if (base.quote != null) c.quote = t && t.quote ? t.quote : base.quote;
      if (base.quoteCite != null) c.quoteCite = t && t.quoteCite ? t.quoteCite : base.quoteCite;
    });
    // 4) 젖은 편지 6통
    SIM_LETTERS.forEach((letter, i) => {
      const base = SIM_LETTERS_KO[i];
      const t = D && D.letters && D.letters[i];
      letter.title = t && t.title ? t.title : base.title;
      letter.alt = t && t.alt ? t.alt : base.alt;
      letter.body = t && t.body ? t.body : base.body;
      if (t && t.lead != null) letter.lead = t.lead;
      else if (base.lead != null) letter.lead = base.lead;
      else delete letter.lead;
    });
    // 5) 궁궐 안내도 — 구역 이름·방 이름·설명
    Object.keys(ZONE).forEach((z) => {
      ZONE[z].label = D && D.zones && D.zones[z] ? D.zones[z] : ZONE_KO[z].label;
    });
    ROOMS.forEach((r) => {
      const base = ROOMS_KO.find((x) => x.id === r.id) || r;
      const t = D && D.rooms && D.rooms[r.id];
      r.name = t ? t.name : base.name;
      r.pos = t ? t.pos : base.pos;
      r.desc = t ? t.desc : base.desc;
    });
    // 6) 축제·명소
    Object.keys(SEASONS).forEach((k) => {
      const base = SEASONS_KO[k];
      const t = D && D.seasons && D.seasons[k];
      SEASONS[k].label = t ? t.label : base.label;
      SEASONS[k].items = (t ? t.items : base.items).map((it) => ({ ...it }));
    });
    SPOTS.forEach((sp) => {
      const base = SPOTS_KO[sp.id] || sp;
      const t = D && D.spots && D.spots[sp.id];
      sp.name = t ? t.name : base.name;
      sp.short = t ? t.short : base.short;
      sp.desc = t ? t.desc : base.desc;
    });
    // 7) 지금 그려진 화면을 현재 언어로 다시 그린다
    renderWorld(openWorld);
    stagePills.forEach((p, i) => {
      p.textContent = SIM_STAGES[i].label;
    });
    renderChar();
    buildLetterList();
    refreshMapLabels();
    if (activeRoom) renderRoomPanel(activeRoom);
    else renderRoomPanelDefault();
    renderSeason(activeSeason);
    renderSpots(activeCat);
    setLetterFlip(letterFlip.classList.contains('is-flipped'));
    syncMusic();
    // 8) 정적 HTML(data-i18n) · <html lang> · 언어 선택기 상태
    if (I18N) {
      I18N.applyStatic();
      I18N.syncSwitch();
    }
    // 하단 독 버튼의 접근성 이름(좁은 화면에서 글자를 숨겨도 이름이 남도록 — 번역이 끝난 뒤 읽는다)
    $$('#dock button').forEach((btn) => {
      const lab = btn.querySelector('.dock-label');
      if (lab) btn.setAttribute('aria-label', lab.textContent.trim());
    });
  }
  if (I18N) I18N.onChange(applyLanguage);

  /* ───────────────────────── 허브 연출: 고래 유영 · 전등 불빛 · 아래 바다 일렁임 ───────────────────────── */

  const hubFxStage = $('#hubFxStage');
  const hubSeaCanvas = $('#hubSea');
  const hubWhaleCanvas = $('#hubWhale');
  const hubLanternBox = $('#hubLanterns');
  // 배경 레이어와 같은 배치: depths-hub.webp(1672×941) 53% center / cover
  const HUB_ART = { w: 1672, h: 941, px: 0.53, py: 0.5 };
  const HUB_SEA = { x: 260, y: 630, w: 1210, h: 311 };
  const HUB_WHALE_VIEW = { x: 0, y: 56, w: 1672, h: 248 };
  const HUB_WHALE_SPR = { x: 1066, y: 90, w: 484, h: 182 };
  // 아주 느린 일방향 유영 속도(무대 좌표 px/s): 1672px 무대를 가로지르는 데 약 119초
  const HUB_WHALE_SPEED = 14;
  // 가슴지느러미가 붙은 어깨 관절 (whale-hub-body.webp / whale-hub-fin.webp 공통 스프라이트 좌표)
  const HUB_WHALE_SHOULDER = { x: 162, y: 112 };
  // 꼬리짓 주기(초)와 끝에서의 좌우 흔들림 폭(px)
  const HUB_WHALE_TAIL_CYCLE = 6.4;
  const HUB_WHALE_TAIL_AMP = 17;
  // 가슴지느러미 젓기 주기(초)와 최대 각도(도)
  const HUB_WHALE_FIN_CYCLE = 8.2;
  const HUB_WHALE_FIN_ANGLE = 9;
  // 등불 중심 좌표(원본 일러스트 픽셀): 처마·창가·다리·계단·난간의 등불들
  const HUB_LANTERNS = [
    { x: 180, y: 506, r: 62, c: 30, dur: 6.4, delay: -0.8, min: 0.56 },
    { x: 277, y: 518, r: 52, c: 25, dur: 7.1, delay: -2.3, min: 0.55 },
    { x: 301, y: 596, r: 54, c: 25, dur: 5.8, delay: -1.1, min: 0.6 },
    { x: 376, y: 601, r: 40, c: 19, dur: 7.8, delay: -3.6, min: 0.52 },
    { x: 577, y: 597, r: 28, c: 14, dur: 6.9, delay: -0.2, min: 0.5 },
    { x: 592, y: 573, r: 58, c: 28, dur: 6.1, delay: -4.2, min: 0.6 },
    { x: 813, y: 560, r: 54, c: 25, dur: 7.4, delay: -1.7, min: 0.56 },
    { x: 1006, y: 559, r: 54, c: 25, dur: 6.7, delay: -3.1, min: 0.58 },
    { x: 743, y: 645, r: 68, c: 35, dur: 5.6, delay: -2.8, min: 0.62 },
    { x: 1055, y: 642, r: 68, c: 35, dur: 6.3, delay: -0.6, min: 0.6 },
    { x: 1200, y: 583, r: 36, c: 17, dur: 7.6, delay: -2.0, min: 0.5 },
    { x: 1233, y: 594, r: 56, c: 25, dur: 6.8, delay: -4.6, min: 0.57 },
    { x: 1446, y: 581, r: 36, c: 17, dur: 8.2, delay: -1.3, min: 0.5 },
    { x: 1515, y: 579, r: 66, c: 33, dur: 5.9, delay: -3.4, min: 0.62 },
    { x: 1515, y: 538, r: 42, c: 20, dur: 7.2, delay: -0.9, min: 0.5 },
    { x: 1646, y: 540, r: 34, c: 16, dur: 8.5, delay: -2.5, min: 0.48 },
  ];

  if (hubLanternBox) {
    const frag = document.createDocumentFragment();
    for (const l of HUB_LANTERNS) {
      const el = document.createElement('span');
      el.className = 'lantern';
      el.style.setProperty('--x', ((l.x / HUB_ART.w) * 100).toFixed(3) + '%');
      el.style.setProperty('--y', ((l.y / HUB_ART.h) * 100).toFixed(3) + '%');
      el.style.setProperty('--d', (((l.r * 2) / HUB_ART.w) * 100).toFixed(3) + '%');
      el.style.setProperty('--c', ((l.c / l.r) * 100).toFixed(1) + '%');
      el.style.setProperty('--dur', l.dur + 's');
      el.style.setProperty('--delay', l.delay + 's');
      el.style.setProperty('--min', String(l.min));
      el.innerHTML = '<i class="l-halo"></i><i class="l-core"></i>';
      frag.appendChild(el);
    }
    hubLanternBox.appendChild(frag);
  }

  const hubBgImg = new Image();
  const hubWhaleBodyImg = new Image();
  const hubWhaleFinImg = new Image();
  const hubMaskImg = new Image();
  let hubBgCanvas = null;
  let hubBgReady = false,
    hubWhaleReady = false,
    hubWhaleFinReady = false,
    hubMaskReady = false;
  let hubSeaK = 1,
    hubWhaleK = 1;
  let hubLastSea = 0,
    hubLastWhale = 0;

  // 아주 옅게 반짝이며 흐르는 수면 빛가루
  const hubGlints = Array.from({ length: 30 }, () => ({
    u: rand(0.2, 0.92),
    v: rand(0.22, 0.82),
    r: rand(12, 28),
    a: rand(0.08, 0.2),
    amp: rand(22, 58),
    amp2: rand(3, 10),
    sp: rand(0.1, 0.26),
    tw: rand(0.8, 1.8),
    ph: rand(0, 6.28),
    ph2: rand(0, 6.28),
  }));
  const hubGlintTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(214,247,255,0.9)');
    grad.addColorStop(0.32, 'rgba(150,226,255,0.34)');
    grad.addColorStop(0.7, 'rgba(120,205,255,0.08)');
    grad.addColorStop(1, 'rgba(110,200,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return c;
  })();

  function hubFxActive() {
    // 잠수 중에는 수면 화면이 허브를 가리고 있으므로, 허브가 드러나기 시작(gate-reveal)할 때부터 그린다
    return document.body.dataset.scene === 'hub' || document.body.classList.contains('gate-reveal');
  }

  function drawHubWhale(now) {
    if (!hubWhaleReady || !hubWhaleCanvas) return;
    const ctx = hubWhaleCanvas.getContext('2d');
    const k = hubWhaleK;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, HUB_WHALE_VIEW.w, HUB_WHALE_VIEW.h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const t = reduceMotion ? 0 : now / 1000;
    const V = HUB_WHALE_VIEW,
      S = HUB_WHALE_SPR;
    // 아주 천천히 바라보는 앞쪽(왼쪽)으로만 일직선 유영하다가 왼쪽 화면 밖으로 완전히 빠져나가면
    // 오른쪽 깊은 바다에서 다시 나타난다 (한 바퀴 = 무대 폭 + 고래 폭 만큼 왼쪽으로 이동).
    const D = V.w + S.w;
    const P0 = V.w - S.x; // 처음에는 원래 자리(무대 x=1066)에서 출발
    const p = reduceMotion ? 0 : (P0 + t * HUB_WHALE_SPEED) % D;
    const bx = reduceMotion ? S.x - V.x : V.w - p;
    const dy = reduceMotion ? 0 : 4.2 * Math.sin((Math.PI * 2 * t) / 11.5) + 1.6 * Math.sin((Math.PI * 2 * t) / 17.3 + 0.8);
    const rot = reduceMotion ? 0 : ((0.7 * Math.PI) / 180) * Math.sin((Math.PI * 2 * t) / 23 + 0.4);
    const by = S.y - V.y + dy;
    // 양쪽 가장자리에서 부드럽게 투명해지고 나타난다
    const ease = (v) => Math.min(1, Math.max(0, v));
    const aIn = ease((V.w - bx) / 360);
    const aOut = ease((bx + S.w) / 380);
    const af = reduceMotion ? 1 : Math.min(aIn, aOut);
    const alpha = af * af * (3 - 2 * af);
    const cx = bx + S.w * 0.45,
      cy = by + S.h * 0.56;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.translate(-cx, -cy);
    // 몸통을 잘게 나눠 허리 뒤쪽부터 꼬리 끝으로 갈수록 크게 출렁이는 느린 꼬리짓
    const flapT = (Math.PI * 2 * t) / HUB_WHALE_TAIL_CYCLE;
    const tailWave = (u) => {
      if (reduceMotion) return 0;
      const grow = Math.pow(Math.max(0, (u - 0.42) / 0.58), 1.35);
      return Math.sin(flapT - u * 3.4) * HUB_WHALE_TAIL_AMP * grow;
    };
    const cols = 34,
      colW = S.w / cols;
    for (let i = 0; i < cols; i++) {
      const u = i / (cols - 1);
      const sway = tailWave(u);
      const sw = Math.min(colW + 0.6, S.w - i * colW);
      // 꼬리지느러미(u>0.70)는 꼬리짓에 맞춰 세로로 살짝 줄었다 늘어나며 비틀린다
      const twist = Math.max(0, (u - 0.7) / 0.3);
      if (twist > 0) {
        const squash = 1 - 0.15 * Math.pow(twist, 1.2) * Math.sin(flapT - u * 3.4 + 1.15);
        ctx.save();
        ctx.translate(bx + i * colW, by + sway + 30);
        ctx.scale(1, squash);
        ctx.drawImage(hubWhaleBodyImg, i * colW, 0, sw, S.h, 0, -30, sw, S.h);
        ctx.restore();
      } else {
        ctx.drawImage(hubWhaleBodyImg, i * colW, 0, sw, S.h, bx + i * colW, by + sway, sw, S.h);
      }
    }
    // 가슴지느러미: 어깨 관절을 축으로 느릿느릿 ±9° 노 젓듯이 움직인다
    if (hubWhaleFinReady) {
      const uShoulder = HUB_WHALE_SHOULDER.x / S.w;
      const finSway = tailWave(uShoulder);
      const paddle = reduceMotion
        ? 0
        : ((HUB_WHALE_FIN_ANGLE * Math.PI) / 180) * Math.sin((Math.PI * 2 * t) / HUB_WHALE_FIN_CYCLE + 0.9);
      const px = bx + HUB_WHALE_SHOULDER.x;
      const py = by + finSway + HUB_WHALE_SHOULDER.y;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(paddle);
      ctx.translate(-px, -py);
      ctx.drawImage(hubWhaleFinImg, bx, by + finSway, S.w, S.h);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawHubSea(now) {
    if (!hubBgReady || !hubMaskReady || !hubSeaCanvas) return;
    const ctx = hubSeaCanvas.getContext('2d');
    const k = hubSeaK;
    const X0 = HUB_SEA.x,
      Y0 = HUB_SEA.y,
      W = HUB_SEA.w,
      H = HUB_SEA.h;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true;
    const t = now / 1000;
    const strip = innerWidth < 700 ? 6 : 4;
    const pad = 10;
    // 수평 띠마다 좌우로 잔물결처럼 밀어, 반사된 궁궐·등불 빛이 찰랑이게
    for (let y = 0; y < H; y += strip) {
      const gy = Y0 + y;
      const d = y / H;
      const amp = 1.0 + 5.8 * d;
      const dx =
        amp * Math.sin(gy * 0.118 + t * 0.68) +
        amp * 0.55 * Math.sin(gy * 0.057 - t * 0.47 + 1.3) +
        amp * 0.4 * Math.sin(gy * 0.27 - t * 0.95 + 0.4);
      const dy = 1.1 * d * Math.sin(gy * 0.045 + t * 0.55 + 0.7);
      const hh = Math.min(strip + 0.7, H - y);
      const sy = Math.max(0, Math.min(941 - hh, Y0 + y + dy));
      ctx.drawImage(hubBgCanvas, X0 - pad, sy, W + pad * 2, hh, -pad + dx, y, W + pad * 2, hh);
    }
    // 부서지는 빛가루
    ctx.globalCompositeOperation = 'lighter';
    for (const g of hubGlints) {
      const gx = X0 + g.u * W + Math.sin(t * g.sp + g.ph) * g.amp;
      const gy = Y0 + g.v * H + Math.cos(t * g.sp * 0.7 + g.ph) * g.amp2;
      const tw = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * g.tw + g.ph2), 2);
      const rr = g.r * (0.8 + 0.35 * tw);
      ctx.globalAlpha = g.a * tw;
      ctx.drawImage(hubGlintTex, gx - rr, gy - rr * 0.42, rr * 2, rr * 0.84);
    }
    // 천천히 지나가는 잔 물빛 띠
    for (let i = 0; i < 4; i++) {
      const bandY = Y0 + H * (0.62 + i * 0.09);
      const bandX = X0 + W * (0.2 + i * 0.19) + Math.sin(t * 0.21 + i * 1.7) * W * 0.1;
      const bw = 150 + i * 34;
      const bh = 10 + i * 2.5;
      ctx.globalAlpha = 0.07 + 0.035 * Math.sin(t * 0.5 + i * 2.1);
      ctx.drawImage(hubGlintTex, bandX - bw * 0.5, bandY - bh * 0.5, bw, bh);
    }
    ctx.globalAlpha = 1;
    // 물 영역만 남김 — 바위·산호·해초는 그대로 둔다
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(hubMaskImg, 0, 0, W, H);
    // 배경 그림과의 이음매가 보이지 않도록 위·좌우·아래 가장자리를 부드러운 그라데이션으로 녹인다
    const edge = (x0, y0, x1, y1, rx, ry, rw, rh) => {
      const gr = ctx.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, 'rgba(0,0,0,0)');
      gr.addColorStop(0.25, 'rgba(0,0,0,0.16)');
      gr.addColorStop(0.5, 'rgba(0,0,0,0.5)');
      gr.addColorStop(0.75, 'rgba(0,0,0,0.86)');
      gr.addColorStop(1, 'rgba(0,0,0,1)');
      ctx.fillStyle = gr;
      ctx.fillRect(rx, ry, rw, rh);
    };
    edge(0, 0, 0, H * 0.16, 0, 0, W, H * 0.16);
    edge(0, 0, W * 0.05, 0, 0, 0, W * 0.05, H);
    edge(W, 0, W * 0.95, 0, W * 0.95, 0, W * 0.05, H);
    edge(0, H, 0, H * 0.94, 0, H * 0.94, W, H * 0.06);
    ctx.globalCompositeOperation = 'source-over';
  }

  function hubFxLayout() {
    if (!hubFxStage || !hubSeaCanvas || !hubWhaleCanvas) return;
    const vw = innerWidth,
      vh = innerHeight;
    const s = Math.max(vw / HUB_ART.w, vh / HUB_ART.h);
    const sw = HUB_ART.w * s,
      sh = HUB_ART.h * s;
    hubFxStage.style.width = sw.toFixed(2) + 'px';
    hubFxStage.style.height = sh.toFixed(2) + 'px';
    hubFxStage.style.left = ((vw - sw) * HUB_ART.px).toFixed(2) + 'px';
    hubFxStage.style.top = ((vh - sh) * HUB_ART.py).toFixed(2) + 'px';
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    hubSeaCanvas.width = Math.max(2, Math.round(HUB_SEA.w * s * dpr));
    hubSeaCanvas.height = Math.max(2, Math.round(HUB_SEA.h * s * dpr));
    hubSeaK = hubSeaCanvas.width / HUB_SEA.w;
    hubWhaleCanvas.width = Math.max(2, Math.round(HUB_WHALE_VIEW.w * s * dpr));
    hubWhaleCanvas.height = Math.max(2, Math.round(HUB_WHALE_VIEW.h * s * dpr));
    hubWhaleK = hubWhaleCanvas.width / HUB_WHALE_VIEW.w;
    if (reduceMotion) {
      drawHubWhale(0);
    } else if (hubFxActive()) {
      drawHubWhale(performance.now());
      drawHubSea(performance.now());
    }
  }

  hubBgImg.onload = () => {
    hubBgCanvas = document.createElement('canvas');
    hubBgCanvas.width = HUB_ART.w;
    hubBgCanvas.height = HUB_ART.h;
    hubBgCanvas.getContext('2d').drawImage(hubBgImg, 0, 0);
    hubBgReady = true;
    if (!reduceMotion && hubFxActive()) drawHubSea(performance.now());
  };
  hubBgImg.src = ROOT + 'assets/depths-hub.webp';
  hubWhaleBodyImg.onload = () => {
    hubWhaleReady = true;
    if (reduceMotion || hubFxActive()) drawHubWhale(performance.now());
  };
  hubWhaleFinImg.onload = () => {
    hubWhaleFinReady = true;
    if (reduceMotion || hubFxActive()) drawHubWhale(performance.now());
  };
  hubWhaleBodyImg.src = ROOT + 'assets/whale-hub-body.webp';
  hubWhaleFinImg.src = ROOT + 'assets/whale-hub-fin.webp';
  hubMaskImg.onload = () => {
    hubMaskReady = true;
    if (!reduceMotion && hubFxActive()) drawHubSea(performance.now());
  };
  hubMaskImg.src = ROOT + 'assets/hub-sea-mask.png';

  let hubFxResize = 0;
  window.addEventListener('resize', () => {
    clearTimeout(hubFxResize);
    hubFxResize = setTimeout(hubFxLayout, 120);
  });
  hubFxLayout();
  function hubFxFrame(now) {
    if (!reduceMotion && hubFxActive()) {
      if (now - hubLastWhale > 30) {
        drawHubWhale(now);
        hubLastWhale = now;
      }
      if (now - hubLastSea > 32) {
        drawHubSea(now);
        hubLastSea = now;
      }
    }
    requestAnimationFrame(hubFxFrame);
  }
  requestAnimationFrame(hubFxFrame);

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
  // 첫 화면을 그리기 전에 현재 언어로 정적 HTML과 데이터를 모두 번역해 둔다(깜빡임 없음)
  if (I18N) I18N.bindSwitch();
  applyLanguage();
  if (I18N) I18N.attach();
  setScene(SCENES.includes(initial) ? initial : 'gate', { push: false });
  fitSurface();
  renderChar();
})();
