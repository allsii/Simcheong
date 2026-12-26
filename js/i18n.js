/* ==========================================================================
   심청 · 수중궁전 이야기 — 다국어(i18n) · 접속 IP 국가 자동 감지
   · 지원 언어: ko(한국어) · en(English) · ja(日本語) · zh-CN(简体中文) · zh-TW(繁體中文)
   · 언어 정하기 순서:
       1) 주소의 ?lang=...          (명시적 선택 — 이 방문에만 적용, 저장하지 않음)
       2) localStorage 저장값        (사용자가 선택기에서 직접 고른 언어)
       3) navigator.languages 초안   (깜빡임 없이 즉시 보여 주는 기본값)
       4) 접속 IP 국가(비동기)       (ipwho.is → api.country.is, 각 1.8초 타임아웃 폴백 체인)
          KR→ko · JP→ja · CN/SG→zh-CN · TW/HK/MO→zh-TW · 그 외→en
          IP 조회가 막히거나 실패·타임아웃이면 3)의 브라우저 언어 매핑을 그대로 둔다.
   · 정적 HTML: data-i18n(텍스트) · data-i18n-aria-label / -title / -alt / -content (속성)
   · app.js의 데이터(WORLDS·SIM_STAGES·CHARS·SIM_LETTERS·ZONE·ROOMS·SEASONS·SPOTS)는
     SIM_I18N.data()로 언어별 묶음을 받아 쓴다.
   ========================================================================== */
(function () {
  'use strict';

  var LANGS = ['ko', 'en', 'ja', 'zh-CN', 'zh-TW'];
  var HTML_LANG = { ko: 'ko', en: 'en', ja: 'ja', 'zh-CN': 'zh-CN', 'zh-TW': 'zh-TW' };
  // 상단 동그란 언어 버튼에 들어가는 두 글자 코드 (KO·EN·JA·CH·TW)
  var LANG_CODE = { ko: 'KO', en: 'EN', ja: 'JA', 'zh-CN': 'CH', 'zh-TW': 'TW' };
  var STORE_KEY = 'simcheong-lang';
  var GEO_TIMEOUT = 1800; // GeoIP 한 곳당 기다리는 시간(ms)
  var ATTRS = ['aria-label', 'title', 'alt', 'content'];

  var REG = Object.create(null); // lang -> { str:{key:text}, data:{...} }
  var current = 'ko';
  var explicit = false; // URL·저장값으로 이미 정해졌다 → 자동 감지가 덮어쓰지 않는다
  var manual = false; // 이번 방문에서 사용자가 직접 바꿨다
  var geoStarted = false;
  var applied = false; // app.js가 번역을 적용했다
  var listeners = [];

  /* ── 언어 코드 정규화 ─────────────────────────────────────────────── */
  function normalizeLang(raw) {
    if (!raw) return null;
    var s = String(raw).replace(/_/g, '-').trim().toLowerCase();
    if (!s) return null;
    if (s === 'ko' || s.indexOf('ko-') === 0 || s === 'kr' || s === 'korean') return 'ko';
    if (s === 'en' || s.indexOf('en-') === 0) return 'en';
    if (s === 'ja' || s.indexOf('ja-') === 0 || s === 'jp') return 'ja';
    if (s === 'zh-tw' || s === 'zh-hk' || s === 'zh-mo' || s === 'zh-hant' || s.indexOf('zh-hant') === 0) return 'zh-TW';
    if (s === 'zh-cn' || s === 'zh-hans' || s === 'zh-sg' || s === 'zh' || s.indexOf('zh-') === 0 || s === 'cn') return 'zh-CN';
    return null;
  }

  // 브라우저 언어 목록(navigator.languages → navigator.language)에서 첫 지원 언어를 고른다. 없으면 en.
  function browserLang() {
    var list = [];
    try {
      if (navigator.languages && navigator.languages.length) list = Array.prototype.slice.call(navigator.languages);
    } catch (err) {}
    try {
      if (navigator.language) list.push(navigator.language);
    } catch (err) {}
    for (var i = 0; i < list.length; i++) {
      var l = normalizeLang(list[i]);
      if (l) return l;
    }
    return 'en';
  }

  // 접속 국가 코드 → 언어
  function countryToLang(code) {
    code = String(code || '').trim().toUpperCase();
    if (!code) return null;
    if (code === 'KR') return 'ko';
    if (code === 'JP') return 'ja';
    if (code === 'CN' || code === 'SG') return 'zh-CN';
    if (code === 'TW' || code === 'HK' || code === 'MO') return 'zh-TW';
    return 'en';
  }

  function readQueryLang() {
    try {
      var v = new URLSearchParams(location.search).get('lang');
      return normalizeLang(v);
    } catch (err) {
      return null;
    }
  }
  function readStoredLang() {
    try {
      return normalizeLang(localStorage.getItem(STORE_KEY));
    } catch (err) {
      return null;
    }
  }

  /* ── GeoIP: CORS 지원 무료 API 폴백 체인 (각 1.8초 타임아웃) ───────────── */
  function fetchJson(url, ms) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        if (ctrl) {
          try {
            ctrl.abort();
          } catch (err) {}
        }
        reject(new Error('timeout'));
      }, ms);
      var opts = { method: 'GET', mode: 'cors', cache: 'no-store', credentials: 'omit' };
      if (ctrl) opts.signal = ctrl.signal;
      fetch(url, opts)
        .then(function (r) {
          if (!r.ok) throw new Error('http ' + r.status);
          return r.json();
        })
        .then(function (j) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve(j);
        })
        .catch(function (e) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          reject(e);
        });
    });
  }

  var GEO_APIS = [
    {
      url: 'https://ipwho.is/',
      pick: function (j) {
        if (!j || j.success === false) return null;
        return j.country_code || j.countryCode || null;
      },
    },
    {
      url: 'https://api.country.is/',
      pick: function (j) {
        return j && j.country ? j.country : null;
      },
    },
  ];

  function detectCountry() {
    var i = 0;
    function next() {
      if (i >= GEO_APIS.length) return Promise.resolve(null);
      var api = GEO_APIS[i++];
      return fetchJson(api.url, GEO_TIMEOUT)
        .then(function (j) {
          var code = api.pick(j);
          if (code) return String(code).toUpperCase();
          return next();
        })
        .catch(function () {
          return next();
        });
    }
    return next();
  }

  function startGeo() {
    if (geoStarted || explicit || manual) return;
    geoStarted = true;
    detectCountry()
      .then(function (code) {
        if (!code || explicit || manual) return;
        var lang = countryToLang(code);
        if (lang && lang !== current) setLang(lang, { persist: false });
      })
      .catch(function () {});
  }

  /* ── 초기 언어 결정 (스크립트가 head에서 실행되는 즉시) ─────────────────── */
  var qLang = readQueryLang();
  var sLang = readStoredLang();
  if (qLang) {
    current = qLang;
    explicit = true;
  } else if (sLang) {
    current = sLang;
    explicit = true;
  } else {
    current = browserLang(); // 초안 — 깜빡임 없이 먼저 보여 준다
  }
  document.documentElement.setAttribute('lang', HTML_LANG[current] || current);
  document.documentElement.setAttribute('data-lang', current);
  if (current !== 'ko') document.documentElement.setAttribute('data-i18n-pending', '');
  // 안전장치: 어떤 이유로 번역이 늦어져도 4초 뒤에는 화면을 드러낸다
  setTimeout(function () {
    if (!applied) document.documentElement.removeAttribute('data-i18n-pending');
  }, 4000);

  /* ── 정적 HTML 번역 적용 ─────────────────────────────────────────────── */
  function applyStatic() {
    var lang = current;
    var str = REG[lang] && REG[lang].str ? REG[lang].str : null;
    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!('__koText' in el)) el.__koText = el.textContent;
      var key = el.getAttribute('data-i18n');
      var v = str ? str[key] : null;
      var out = lang === 'ko' || typeof v !== 'string' ? el.__koText : v;
      if (el.textContent !== out) el.textContent = out;
    }
    for (var a = 0; a < ATTRS.length; a++) {
      var attr = ATTRS[a];
      var sel = '[data-i18n-' + attr + ']';
      var list = document.querySelectorAll(sel);
      for (var j = 0; j < list.length; j++) {
        var node = list[j];
        var prop = '__ko_' + attr;
        if (!(prop in node)) node[prop] = node.getAttribute(attr);
        var k = node.getAttribute('data-i18n-' + attr);
        var val = str ? str[k] : null;
        var next = lang === 'ko' || typeof val !== 'string' ? node[prop] : val;
        if (next == null) continue;
        if (node.getAttribute(attr) !== next) node.setAttribute(attr, next);
      }
    }
    document.documentElement.setAttribute('lang', HTML_LANG[lang] || lang);
    document.documentElement.setAttribute('data-lang', lang);
    syncSwitch();
    document.documentElement.removeAttribute('data-i18n-pending');
  }

  function syncSwitch() {
    // 동그란 언어 버튼의 글자: 현재 언어의 두 글자 코드
    var code = document.getElementById('langCode');
    if (code) {
      code.textContent = LANG_CODE[current] || String(current).toUpperCase();
      code.setAttribute('lang', HTML_LANG[current] || current);
    }
    var box = document.getElementById('langSwitch');
    if (!box) return;
    var btns = box.querySelectorAll('button[data-lang]');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-lang') === current;
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      btns[i].classList.toggle('active', on);
    }
  }

  function bindSwitch() {
    var box = document.getElementById('langSwitch');
    if (!box || box.__bound) return;
    box.__bound = true;
    box.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-lang]') : null;
      if (!b) return;
      setLang(b.getAttribute('data-lang'), { persist: true, manual: true });
    });
  }

  /* ── 언어 변경 ───────────────────────────────────────────────────────── */
  function emit() {
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](current);
      } catch (err) {
        if (window.console) console.error(err);
      }
    }
  }

  function setLang(lang, opts) {
    opts = opts || {};
    var l = normalizeLang(lang);
    if (!l || LANGS.indexOf(l) < 0) return false;
    if (opts.manual) manual = true;
    if (opts.persist) {
      try {
        localStorage.setItem(STORE_KEY, l);
      } catch (err) {}
      explicit = true;
      // 주소에 ?lang= 이 남아 있으면 다음 방문에 옛 값이 우선하지 않도록 지운다
      try {
        var u = new URL(location.href);
        if (u.searchParams.has('lang')) {
          u.searchParams.delete('lang');
          history.replaceState(null, '', u.pathname + (u.search ? u.search : '') + (u.hash || ''));
        }
      } catch (err) {}
    }
    if (l === current) {
      syncSwitch();
      return true;
    }
    current = l;
    syncSwitch();
    emit();
    return true;
  }

  window.SIM_I18N = {
    LANGS: LANGS,
    HTML_LANG: HTML_LANG,
    get lang() {
      return current;
    },
    source: function () {
      return explicit ? 'explicit' : manual ? 'manual' : 'auto';
    },
    normalize: normalizeLang,
    countryToLang: countryToLang,
    browserLang: browserLang,
    detectCountry: detectCountry,
    register: function (lang, bundle) {
      if (LANGS.indexOf(lang) < 0 || !bundle) return;
      REG[lang] = bundle;
    },
    // 문자열: 한국어(ko)면 null을 돌려주고 호출부의 한국어 원문을 그대로 쓰게 한다
    str: function (key) {
      if (current === 'ko') return null;
      var b = REG[current];
      return b && b.str && typeof b.str[key] === 'string' ? b.str[key] : null;
    },
    // app.js 데이터 묶음: 한국어면 null
    data: function (lang) {
      var l = lang || current;
      if (l === 'ko') return null;
      return REG[l] && REG[l].data ? REG[l].data : null;
    },
    applyStatic: applyStatic,
    bindSwitch: bindSwitch,
    syncSwitch: syncSwitch,
    setLang: setLang,
    onChange: function (fn) {
      if (typeof fn === 'function') listeners.push(fn);
    },
    // app.js 시작 시 한 번: 정적 번역 적용 + 선택기 연결 + 대기 해제
    attach: function () {
      bindSwitch();
      applyStatic();
      applied = true;
    },
  };

  // app.js가 없거나 늦게 끝나도 정적 텍스트는 DOMContentLoaded에서 반드시 번역된다
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      bindSwitch();
      if (!applied) {
        applyStatic();
        applied = true;
      }
    });
  } else {
    bindSwitch();
  }

  // 명시적 선택이 없으면 IP 국가 조회를 곧바로 시작한다
  if (!explicit) startGeo();
})();
