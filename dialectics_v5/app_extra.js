
  /* ==================================================================
     V5 FULL DECK · full animation, hover & interaction parity
     ================================================================== */
  var _qa = function(sel, root){ return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var _clamp = function(v, a, b){ return Math.min(b, Math.max(a, v)); };
  var _lerp = function(a, b, t){ return a + (b - a) * t; };
  var _rand = function(a, b){ return a + Math.random() * (b - a); };
  var _TAU = Math.PI * 2;
  var _scenes = {};
  var _ovOpen = false, _ovBuilt = false;
  var _pageNow = document.getElementById('pageNow');
  var _progressBar = document.getElementById('progressBar');
  var _deckPrev = document.getElementById('deckPrev');
  var _deckNext = document.getElementById('deckNext');
  var _deckOvBtn = document.getElementById('deckOvBtn');
  var _overview = document.getElementById('deckOverview');
  var _aurora = document.getElementById('auroraScan');
  var _laserBtn = document.getElementById('laserBtn');
  var _laserCv = document.getElementById('laserCanvas');
  var _laserCtx = _laserCv ? _laserCv.getContext('2d') : null;
  var _laserOn = false, _laserVisible = false, _laserDirty = false, _laserHideAt = 0;
  var _laserPos = { x: 960, y: 540 }, _laserTrail = [];
  if (_laserCv) { _laserCv.width = 1920; _laserCv.height = 1080; }

  var _ovTitles = ['当 AI 接管答案，我们还需要哲学吗？','三个怪象：越省时越忙碌？','图灵盲测：人的独特性还剩什么？','一般智力：全人类的集体大脑','自然辩证法的两条规律','黑箱找茬：相关性不等于因果','科学与哲学：敢质疑常识','MBA 道德驾驶舱','独立思考：用 AI，还是被 AI 驯化？','哲学是企业管理者的必修课','科学的人文底色：孟建伟的两点启发','我眼里的“哲学”是什么？','人机融合智慧','致敬思想，永葆好奇'];

  function _pulseAurora(){
    if (!_aurora || reduceMotion()) return;
    _aurora.classList.remove('on');
    void _aurora.offsetWidth;
    _aurora.classList.add('on');
  }

  function _toggleFullscreen(){
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function(){});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(function(){});
    }
  }

  function _toggleLaser(force){
    _laserOn = typeof force === 'boolean' ? force : !_laserOn;
    document.body.classList.toggle('laser-mode', _laserOn);
    if (_laserBtn) { _laserBtn.classList.toggle('on', _laserOn); _laserBtn.setAttribute('aria-pressed', _laserOn ? 'true' : 'false'); }
    if (!_laserOn) {
      _laserVisible = false; _laserTrail = []; _laserHideAt = 0;
      if (_laserDirty && _laserCtx) { _laserCtx.clearRect(0, 0, 1920, 1080); _laserDirty = false; }
    }
  }
  function _drawLaser(now){
    if (!_laserCtx) return;
    if (!_laserOn && !_laserVisible && _laserTrail.length === 0) return;
    var alive = _laserVisible || now < _laserHideAt;
    _laserTrail = _laserTrail.filter(function(p){ return now - p.t < 520; });
    if (!alive && _laserTrail.length === 0) {
      if (_laserDirty) { _laserCtx.clearRect(0, 0, 1920, 1080); _laserDirty = false; }
      return;
    }
    _laserCtx.clearRect(0, 0, 1920, 1080);
    _laserDirty = true;
    var n = _laserTrail.length;
    for (var i = 0; i < n; i++) {
      var p = _laserTrail[i];
      var age = 1 - (now - p.t) / 520;
      if (age <= 0) continue;
      var a = age * (i / Math.max(1, n - 1)) * 0.52;
      _laserCtx.fillStyle = 'rgba(244,63,94,' + a.toFixed(3) + ')';
      _laserCtx.beginPath(); _laserCtx.arc(p.x, p.y, 3 + age * 5, 0, _TAU); _laserCtx.fill();
    }
    if (_laserVisible || (n && now - _laserTrail[n - 1].t < 400)) {
      var g = _laserCtx.createRadialGradient(_laserPos.x, _laserPos.y, 0, _laserPos.x, _laserPos.y, 42);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.18, 'rgba(255,140,160,0.9)');
      g.addColorStop(0.5, 'rgba(244,63,94,0.35)');
      g.addColorStop(1, 'rgba(244,63,94,0)');
      _laserCtx.fillStyle = g;
      _laserCtx.beginPath(); _laserCtx.arc(_laserPos.x, _laserPos.y, 42, 0, _TAU); _laserCtx.fill();
    }
  }
  if (_laserBtn) _laserBtn.addEventListener('click', function(){ _toggleLaser(); });
  stage.addEventListener('pointermove', function(e){
    if (!_laserOn) return;
    var p = toStageCoords(e.clientX, e.clientY);
    _laserPos.x = p.x; _laserPos.y = p.y; _laserVisible = true;
    _laserTrail.push({ x: p.x, y: p.y, t: performance.now() });
    if (_laserTrail.length > 26) _laserTrail.shift();
  });
  stage.addEventListener('pointerleave', function(){
    if (!_laserOn) return;
    _laserVisible = false; _laserHideAt = performance.now() + 400;
  });

  function _buildOverview(){
    if (_ovBuilt) return; _ovBuilt = true;
    var grid = document.getElementById('ovGrid');
    for (var i = 0; i < slides.length; i++) {
      (function(k){
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'ov-item';
        b.innerHTML = '<b>' + String(k + 1).padStart(2, '0') + '</b><span>' + _ovTitles[k] + '</span>';
        b.setAttribute('aria-label', '第 ' + (k + 1) + ' 页：' + _ovTitles[k]);
        b.addEventListener('click', function(){ _setOverview(false); _go(k); });
        grid.appendChild(b);
      })(i);
    }
  }
  function _setOverview(open){
    if (open && !_ovOpen) _buildOverview();
    _ovOpen = !!open;
    _overview.classList.toggle('is-open', _ovOpen);
    _overview.setAttribute('aria-hidden', _ovOpen ? 'false' : 'true');
    _qa('.ov-item', _overview).forEach(function(el, i){ el.classList.toggle('is-current', i === current); });
    if (_ovOpen) { var cur = _overview.querySelector('.ov-item.is-current'); if (cur) cur.focus(); }
  }
  /* ---------- varied keynote / promo-page transitions ---------- */
  var _prevSlideIdx = -1;
  var _txAnims = [], _txActive = false, _txFromEl = null, _txToEl = null;
  var _txMap = [
    'iris-cover',    // 01 -> 02 (handled by goFuse iris)
    'slide-x',       // 02 -> 03 横向推拉（右进左出）
    'curtain-up',    // 03 -> 04 底部掀幕上拉
    'zoom-through',  // 04 -> 05 纵深推镜穿梭
    'diag-wipe',     // 05 -> 06 斜角切面扫入
    'curtain-right', // 06 -> 07 冰川蓝图右揭
    'stack-down',    // 07 -> 08 顶部叠层压入
    'slide-x-rev',   // 08 -> 09 左进右出横推
    'prism-iris',    // 09 -> 10 棱镜菱形光门
    'slide-y',       // 10 -> 11 竖向宣传页上推
    'split-open',    // 11 -> 12 中线双门对开
    'duel-merge',    // 12 -> 13 上下双幕合拢
    'iris-center'    // 13 -> 14 星云圆门扩张
  ];
  var _EASE = 'cubic-bezier(.22,1,.36,1)';
  var _EASE_IO = 'cubic-bezier(.65,0,.35,1)';

  function _clearTxStyles(el){
    if (!el) return;
    el.classList.remove('is-tx-from', 'is-tx-to');
    el.style.transform = '';
    el.style.clipPath = '';
    el.style.webkitClipPath = '';
    el.style.opacity = '';
    el.style.filter = '';
    el.style.zIndex = '';
  }
  function _cancelTx(){
    while (_txAnims.length) {
      var a = _txAnims.pop();
      try { a.cancel(); } catch (err) {}
    }
    _clearTxStyles(_txFromEl);
    _clearTxStyles(_txToEl);
    _txFromEl = null; _txToEl = null; _txActive = false;
  }
  function _runTx(fromIdx, toIdx, type, dir){
    _cancelTx();
    var fromEl = slides[fromIdx], toEl = slides[toIdx];
    if (!fromEl || !toEl || typeof toEl.animate !== 'function') { activate(toIdx); return; }

    var dur = 640, ease = _EASE;
    var fk = null, tk = null, coverTop = true;

    if (type === 'slide-x') {
      fk = dir > 0
        ? [{ transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }, { transform: 'translate3d(-32%,0,0) scale(.94)', opacity: .45 }]
        : [{ transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }, { transform: 'translate3d(32%,0,0) scale(.94)', opacity: .45 }];
      tk = dir > 0
        ? [{ transform: 'translate3d(100%,0,0)' }, { transform: 'translate3d(0,0,0)' }]
        : [{ transform: 'translate3d(-100%,0,0)' }, { transform: 'translate3d(0,0,0)' }];
      dur = 620;
    } else if (type === 'slide-x-rev') {
      fk = dir > 0
        ? [{ transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }, { transform: 'translate3d(36%,0,0) scale(.95)', opacity: .5 }]
        : [{ transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }, { transform: 'translate3d(-36%,0,0) scale(.95)', opacity: .5 }];
      tk = dir > 0
        ? [{ transform: 'translate3d(-100%,0,0)' }, { transform: 'translate3d(0,0,0)' }]
        : [{ transform: 'translate3d(100%,0,0)' }, { transform: 'translate3d(0,0,0)' }];
      dur = 600;
    } else if (type === 'slide-y') {
      fk = dir > 0
        ? [{ transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }, { transform: 'translate3d(0,-30%,0) scale(.95)', opacity: .42 }]
        : [{ transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }, { transform: 'translate3d(0,30%,0) scale(.95)', opacity: .42 }];
      tk = dir > 0
        ? [{ transform: 'translate3d(0,100%,0)' }, { transform: 'translate3d(0,0,0)' }]
        : [{ transform: 'translate3d(0,-100%,0)' }, { transform: 'translate3d(0,0,0)' }];
      dur = 660;
    } else if (type === 'curtain-up') {
      if (dir > 0) {
        fk = [{ transform: 'translate3d(0,0,0) scale(1)', filter: 'brightness(1)' }, { transform: 'translate3d(0,-6%,0) scale(.96)', filter: 'brightness(.72)' }];
        tk = [{ clipPath: 'inset(100% 0 0 0)', transform: 'translate3d(0,4%,0)' }, { clipPath: 'inset(0% 0 0 0)', transform: 'translate3d(0,0,0)' }];
      } else {
        coverTop = false;
        fk = [{ clipPath: 'inset(0% 0 0 0)' }, { clipPath: 'inset(100% 0 0 0)' }];
        tk = [{ transform: 'translate3d(0,-6%,0) scale(.96)', filter: 'brightness(.72)' }, { transform: 'translate3d(0,0,0) scale(1)', filter: 'brightness(1)' }];
      }
      dur = 680; ease = _EASE_IO;
    } else if (type === 'stack-down') {
      if (dir > 0) {
        fk = [{ transform: 'translate3d(0,0,0) scale(1)', filter: 'brightness(1)' }, { transform: 'translate3d(0,5%,0) scale(.95)', filter: 'brightness(.68)' }];
        tk = [{ transform: 'translate3d(0,-100%,0)' }, { transform: 'translate3d(0,0,0)' }];
      } else {
        coverTop = false;
        fk = [{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(0,-100%,0)' }];
        tk = [{ transform: 'translate3d(0,5%,0) scale(.95)', filter: 'brightness(.68)' }, { transform: 'translate3d(0,0,0) scale(1)', filter: 'brightness(1)' }];
      }
      dur = 650; ease = _EASE_IO;
    } else if (type === 'curtain-right') {
      if (dir > 0) {
        fk = [{ transform: 'translate3d(0,0,0) scale(1)', filter: 'brightness(1)' }, { transform: 'translate3d(4%,0,0) scale(.97)', filter: 'brightness(.78)' }];
        tk = [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }];
      } else {
        coverTop = false;
        fk = [{ clipPath: 'inset(0 0% 0 0)' }, { clipPath: 'inset(0 100% 0 0)' }];
        tk = [{ transform: 'translate3d(4%,0,0) scale(.97)', filter: 'brightness(.78)' }, { transform: 'translate3d(0,0,0) scale(1)', filter: 'brightness(1)' }];
      }
      dur = 680; ease = _EASE_IO;
    } else if (type === 'diag-wipe') {
      if (dir > 0) {
        fk = [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.95) translate3d(-3%,-2%,0)', opacity: .55 }];
        tk = [{ clipPath: 'polygon(120% 0%,120% 0%,100% 100%,100% 100%)' }, { clipPath: 'polygon(-25% 0%,120% 0%,125% 100%,-20% 100%)' }];
      } else {
        coverTop = false;
        fk = [{ clipPath: 'polygon(-25% 0%,120% 0%,125% 100%,-20% 100%)' }, { clipPath: 'polygon(120% 0%,120% 0%,100% 100%,100% 100%)' }];
        tk = [{ transform: 'scale(.95) translate3d(-3%,-2%,0)', opacity: .55 }, { transform: 'scale(1)', opacity: 1 }];
      }
      dur = 700; ease = _EASE_IO;
    } else if (type === 'zoom-through') {
      fk = dir > 0
        ? [{ transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' }, { transform: 'scale(1.14)', opacity: 0, filter: 'blur(8px)' }]
        : [{ transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' }, { transform: 'scale(.86)', opacity: 0, filter: 'blur(8px)' }];
      tk = dir > 0
        ? [{ transform: 'scale(.86)', opacity: 0, filter: 'blur(10px)' }, { transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' }]
        : [{ transform: 'scale(1.14)', opacity: 0, filter: 'blur(10px)' }, { transform: 'scale(1)', opacity: 1, filter: 'blur(0px)' }];
      dur = 660;
    } else if (type === 'prism-iris') {
      if (dir > 0) {
        fk = [{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(.96)', filter: 'brightness(.75)' }];
        tk = [{ clipPath: 'polygon(22% 46%,22% 46%,22% 46%,22% 46%)' }, { clipPath: 'polygon(22% -95%,165% 46%,22% 190%,-120% 46%)' }];
      } else {
        coverTop = false;
        fk = [{ clipPath: 'polygon(22% -95%,165% 46%,22% 190%,-120% 46%)' }, { clipPath: 'polygon(22% 46%,22% 46%,22% 46%,22% 46%)' }];
        tk = [{ transform: 'scale(.96)', filter: 'brightness(.75)' }, { transform: 'scale(1)', filter: 'brightness(1)' }];
      }
      dur = 740; ease = _EASE_IO;
    } else if (type === 'split-open') {
      if (dir > 0) {
        fk = [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.95)', opacity: .45 }];
        tk = [{ clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0% 0 0%)' }];
      } else {
        coverTop = false;
        fk = [{ clipPath: 'inset(0 0% 0 0%)' }, { clipPath: 'inset(0 50% 0 50%)' }];
        tk = [{ transform: 'scale(.95)', opacity: .45 }, { transform: 'scale(1)', opacity: 1 }];
      }
      dur = 680; ease = _EASE_IO;
    } else if (type === 'duel-merge') {
      if (dir > 0) {
        fk = [{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(.96)', filter: 'brightness(.7)' }];
        tk = [{ clipPath: 'inset(50% 0 50% 0)' }, { clipPath: 'inset(0% 0 0% 0)' }];
      } else {
        coverTop = false;
        fk = [{ clipPath: 'inset(0% 0 0% 0)' }, { clipPath: 'inset(50% 0 50% 0)' }];
        tk = [{ transform: 'scale(.96)', filter: 'brightness(.7)' }, { transform: 'scale(1)', filter: 'brightness(1)' }];
      }
      dur = 660; ease = _EASE_IO;
    } else {
      // iris-center
      if (dir > 0) {
        fk = [{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.06)', filter: 'brightness(.65)' }];
        tk = [{ clipPath: 'circle(0% at 50% 45%)' }, { clipPath: 'circle(85% at 50% 45%)' }];
      } else {
        coverTop = false;
        fk = [{ clipPath: 'circle(85% at 50% 45%)' }, { clipPath: 'circle(0% at 50% 45%)' }];
        tk = [{ transform: 'scale(1.06)', filter: 'brightness(.65)' }, { transform: 'scale(1)', filter: 'brightness(1)' }];
      }
      dur = 760; ease = _EASE_IO;
    }

    _txActive = true; _txFromEl = fromEl; _txToEl = toEl;
    fromEl.classList.add('is-tx-from');
    toEl.classList.add('is-tx-to');
    if (coverTop) { fromEl.style.zIndex = '5'; toEl.style.zIndex = '6'; }
    else { fromEl.style.zIndex = '6'; toEl.style.zIndex = '5'; }

    // activate target state immediately so canvases & deck UI update crisply
    activate(toIdx);

    var a1 = fromEl.animate(fk, { duration: dur, easing: ease, fill: 'both' });
    var a2 = toEl.animate(tk, { duration: dur, easing: ease, fill: 'both' });
    _txAnims = [a1, a2];
    Promise.all([a1.finished, a2.finished]).then(function(){
      if (_txFromEl === fromEl && _txToEl === toEl) _cancelTx();
    }).catch(function(){});
  }

  function _go(i){
    i = _clamp(i, 0, slides.length - 1);
    if (i === current || busy) return;
    if (current === 0 && i === 1) { _cancelTx(); goFuse(); return; }
    if (current === 1 && i === 0) { _cancelTx(); backToCover(); return; }
    if (reduceMotion()) { _cancelTx(); activate(i); return; }
    var dir = i > current ? 1 : -1;
    var type;
    if (Math.abs(i - current) === 1) {
      type = _txMap[Math.min(current, i)] || 'slide-x';
    } else {
      type = _txMap[Math.max(1, i)] || 'slide-x';
      if (i === 0) type = 'iris-center';
    }
    _runTx(current, i, type, dir);
  }
  function _stepNext(){ if (_ovOpen) return; if (current < slides.length - 1) _go(current + 1); }
  function _stepPrev(){ if (_ovOpen) return; if (current > 0) _go(current - 1); }
  if (_deckPrev) _deckPrev.addEventListener('click', _stepPrev);
  if (_deckNext) _deckNext.addEventListener('click', _stepNext);
  if (_deckOvBtn) _deckOvBtn.addEventListener('click', function(){ _setOverview(!_ovOpen); });
  if (_overview) _overview.addEventListener('click', function(e){ if (e.target === _overview) _setOverview(false); });

  function afterActivate(i){
    if (_prevSlideIdx >= 0 && _prevSlideIdx !== i) {
      var prevSc = _scenes[_prevSlideIdx];
      if (prevSc && prevSc.exit) { try { prevSc.exit(); } catch (err) {} }
    }
    _prevSlideIdx = i;
    var s = slides[i];
    if (!s) return;
    stage.dataset.tone = (i === 12) ? 'split' : (s.classList.contains('tone-light') ? 'light' : 'dark');
    if (_pageNow) _pageNow.textContent = String(i + 1).padStart(2, '0');
    if (_progressBar) _progressBar.style.width = ((i + 1) / slides.length * 100).toFixed(2) + '%';
    if (_deckPrev) _deckPrev.disabled = i === 0;
    if (_deckNext) _deckNext.disabled = i === slides.length - 1;
    if (_ovOpen) _setOverview(false);
    var sc = _scenes[i];
    if (sc && sc.enter) { try { sc.enter(); } catch (err) {} }
    if (reduceMotion() && sc && sc.tick) sc.tick(performance.now() / 1000, 0);
  }

  /* register fuse slide reset */
  _scenes[12] = { reset: function(){ if (typeof separate === 'function') separate(); } };

  /* global keyboard */
  window.addEventListener('keydown', function(e){
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target;
    var tag = t && t.tagName ? t.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable)) return;
    var drawer = document.getElementById('s14Drawer');
    if (drawer && drawer.classList.contains('is-open')) {
      if (e.key === 'Escape') { e.preventDefault(); var c = document.getElementById('s14Close'); if (c) c.click(); }
      return;
    }
    if (e.key === 'Escape') { if (_ovOpen) { e.preventDefault(); _setOverview(false); } return; }
    if (e.key === 'o' || e.key === 'O') { e.preventDefault(); _setOverview(!_ovOpen); return; }
    if (e.key === 'f' || e.key === 'F') { e.preventDefault(); _toggleFullscreen(); return; }
    if (e.key === 'l' || e.key === 'L') { e.preventDefault(); _toggleLaser(); return; }
    if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      var rsc = _scenes[current];
      if (rsc && rsc.reset) rsc.reset();
      return;
    }
    if (_ovOpen) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === 'ArrowDown') { e.preventDefault(); _stepNext(); return; }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key === 'ArrowUp') { e.preventDefault(); _stepPrev(); return; }
    if (e.key === 'Home') { e.preventDefault(); _go(0); return; }
    if (e.key === 'End') { e.preventDefault(); _go(slides.length - 1); return; }
    if (e.key === ' ') {
      if (t && t.closest && t.closest('button,a,[role="button"],[role="switch"]')) return;
      e.preventDefault(); _stepNext(); return;
    }
    var sc = _scenes[current];
    if (sc && sc.key && sc.key(e)) e.preventDefault();
  });

  /* --------------------------- 01 封面 3D 双链与黑曜石球体 --------------------------- */
  (function(){
    var s = slides[0]; var cv = document.getElementById('coverCanvas');
    if (!cv) return;
    var ctx = cv.getContext('2d'); cv.width = 1920; cv.height = 1080;
    var dust = [];
    for (var i = 0; i < 160; i++) {
      var isHelix = i < 110;
      dust.push({
        isHelix: isHelix,
        s: i % 2,
        u: Math.random(),
        angOff: _rand(-0.35, 0.35),
        rOff: _rand(-34, 34),
        yOff: _rand(-18, 18),
        gx: _rand(1020, 1860),
        gy: _rand(110, 880),
        r: isHelix ? _rand(0.9, 2.3) : _rand(0.6, 1.5),
        ph: _rand(0, _TAU),
        gold: i % 2 === 1
      });
    }
    var mx = 1424, my = 489, tmx = 1424, tmy = 489, inside = false;
    s.addEventListener('pointermove', function(e){ var p = toStageCoords(e.clientX, e.clientY); tmx = p.x; tmy = p.y; inside = true; });
    s.addEventListener('pointerleave', function(){ inside = false; tmx = 1424; tmy = 489; });

    function projectHelix(u, strand, rotY, tilt, cx, cy, envScale){
      var v = u * 2 - 1;
      var y = v * 332;
      // taper smoothly near the poles like the sculpted optical sphere envelope
      var env = Math.sin(u * Math.PI);
      var rad = (122 + 152 * Math.pow(env, 0.62)) * envScale;
      var ang = u * _TAU * 2.25 + strand * Math.PI + rotY;
      var x = Math.cos(ang) * rad;
      var z = Math.sin(ang) * rad;
      // slight diagonal tilt around Z then pitch around X for 3D perspective
      var rz = 0.08;
      var x0 = x * Math.cos(rz) - y * Math.sin(rz);
      var y0 = x * Math.sin(rz) + y * Math.cos(rz);
      var y1 = y0 * Math.cos(tilt) - z * Math.sin(tilt);
      var z1 = y0 * Math.sin(tilt) + z * Math.cos(tilt);
      var persp = 1150 / (1150 - z1 * 0.55);
      return { x: cx + x0 * persp, y: cy + y1 * persp, z: z1, persp: persp, env: env, rad: rad };
    }

    function drawHelixHalf(strand, rotY, tilt, cx, cy, front, now){
      var segs = 260;
      var isGold = strand === 1;
      var glowRGB = isGold ? '255,228,162' : '142,226,255';
      var coreRGB = isGold ? '255,248,228' : '212,248,255';
      var runs = [], cur = null, prevPt = null;
      for (var i = 0; i <= segs; i++) {
        var u = i / segs;
        var pt = projectHelix(u, strand, rotY, tilt, cx, cy, 1);
        var inFront = pt.z >= 0;
        var item = { x: pt.x, y: pt.y, z: pt.z, u: u };
        if (inFront === front) {
          if (!cur) { cur = []; if (prevPt) cur.push(prevPt); runs.push(cur); }
          cur.push(item);
        } else if (cur) {
          cur.push(item);
          cur = null;
        }
        prevPt = item;
      }
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (var r = 0; r < runs.length; r++) {
        var pts = runs[r];
        if (pts.length < 2) continue;
        var avgU = pts[Math.floor(pts.length / 2)].u;
        var endFade = Math.pow(Math.sin(avgU * Math.PI), 0.32);
        var pulse = 0.92 + 0.08 * Math.sin(now * 2.0 + strand * 2.2 + r);
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (var j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
        // soft wide optical halo
        ctx.strokeStyle = 'rgba(' + glowRGB + ',' + ((front ? 0.22 : 0.08) * endFade * pulse).toFixed(3) + ')';
        ctx.lineWidth = front ? 12 : 6.5;
        ctx.stroke();
        // medium glow sheath
        ctx.strokeStyle = 'rgba(' + glowRGB + ',' + ((front ? 0.44 : 0.16) * endFade * pulse).toFixed(3) + ')';
        ctx.lineWidth = front ? 5.2 : 3.2;
        ctx.stroke();
        // crisp laser-smooth optical core
        ctx.strokeStyle = 'rgba(' + coreRGB + ',' + ((front ? 0.95 : 0.36) * endFade * pulse).toFixed(3) + ')';
        ctx.lineWidth = front ? 2.4 : 1.5;
        ctx.stroke();
      }
    }

    function drawSphere(cx, cy, R){
      // ambient outer aura
      var aura = ctx.createRadialGradient(cx, cy, R * 0.4, cx, cy, R * 2.55);
      aura.addColorStop(0, 'rgba(72,145,180,.14)');
      aura.addColorStop(0.45, 'rgba(229,200,144,.045)');
      aura.addColorStop(1, 'rgba(5,8,20,0)');
      ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(cx, cy, R * 2.55, 0, _TAU); ctx.fill();

      // sculpted obsidian sphere matching Blender optical look
      var sg = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.34, R * 0.08, cx + R * 0.1, cy + R * 0.1, R * 1.06);
      sg.addColorStop(0, '#363b42');
      sg.addColorStop(0.32, '#1e242c');
      sg.addColorStop(0.68, '#10151d');
      sg.addColorStop(0.92, '#22211d');
      sg.addColorStop(1, '#312b20');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, _TAU); ctx.fill();

      // subtle warm bounce on lower-right limb + cool rim on upper-left limb
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, _TAU); ctx.clip();
      var warmBounce = ctx.createRadialGradient(cx + R * 0.52, cy + R * 0.56, R * 0.05, cx + R * 0.38, cy + R * 0.42, R * 0.95);
      warmBounce.addColorStop(0, 'rgba(229,192,126,.28)');
      warmBounce.addColorStop(0.55, 'rgba(180,145,92,.06)');
      warmBounce.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = warmBounce; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

      var coolRim = ctx.createRadialGradient(cx - R * 0.55, cy - R * 0.48, R * 0.05, cx - R * 0.3, cy - R * 0.25, R * 0.85);
      coolRim.addColorStop(0, 'rgba(130,218,242,.18)');
      coolRim.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = coolRim; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      ctx.restore();

      // delicate optical edge highlight
      ctx.strokeStyle = 'rgba(210,228,242,.16)';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, _TAU); ctx.stroke();
    }

    function draw(now){
      mx += (tmx - mx) * 0.06; my += (tmy - my) * 0.06;
      var cx = 1424 + (mx - 1424) * 0.018;
      var cy = 489 + (my - 489) * 0.018;
      var rotY = now * 0.42;
      var tilt = 0.23 + (my - 489) * 0.00018;
      ctx.clearRect(0, 0, 1920, 1080);

      // outer gyroscope rings
      ctx.save();
      ctx.strokeStyle = 'rgba(232,242,250,.72)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(cx, cy, 340, 0, _TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(180,212,232,.36)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(cx, cy, 304, 300, Math.sin(now * 0.12) * 0.08, 0, _TAU); ctx.stroke();
      ctx.restore();

      // back-half double helix ribbons (behind sphere)
      drawHelixHalf(0, rotY, tilt, cx, cy, false, now);
      drawHelixHalf(1, rotY, tilt, cx, cy, false, now);

      // subtle faint inner meridian ring behind sphere
      ctx.strokeStyle = 'rgba(159,232,255,.10)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, 146, 0, _TAU); ctx.stroke();

      // central obsidian sphere
      drawSphere(cx, cy, 104);

      // front-half double helix ribbons (passing cleanly in front of sphere)
      drawHelixHalf(0, rotY, tilt, cx, cy, true, now);
      drawHelixHalf(1, rotY, tilt, cx, cy, true, now);

      // drifting stardust & helix particles with gentle cursor repulsion
      for (var i = 0; i < dust.length; i++) {
        var d = dust[i], px, py, depth = 0.65;
        if (d.isHelix) {
          var hp = projectHelix(d.u, d.s, rotY + d.angOff + now * 0.04, tilt, cx, cy, 1 + d.rOff / 320);
          px = hp.x; py = hp.y + d.yOff;
          depth = _clamp((hp.z + 310) / 620, 0, 1);
          // hide back particles directly occluded by the obsidian sphere
          if (hp.z < 0 && Math.hypot(px - cx, py - cy) < 103) continue;
        } else {
          px = d.gx + Math.sin(now * 0.25 + d.ph) * 6;
          py = d.gy + Math.cos(now * 0.2 + d.ph) * 6;
          depth = 0.45;
        }
        if (inside) {
          var dx = px - mx, dy = py - my, dist = Math.hypot(dx, dy);
          if (dist < 180) { var f = (1 - dist / 180) * 14; px += dx / (dist + 1) * f; py += dy / (dist + 1) * f; }
        }
        var tw = 0.55 + 0.45 * Math.sin(now * 2.2 + d.ph);
        var a = (0.18 + depth * 0.68) * tw;
        ctx.fillStyle = d.gold ? 'rgba(255,244,218,' + a.toFixed(3) + ')' : 'rgba(205,244,255,' + a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(px, py, d.r * (0.65 + depth * 0.55), 0, _TAU); ctx.fill();
      }
    }
    _scenes[0] = { tick: draw };
  })();

  /* --------------------------- 02 三个怪象 --------------------------- */
  (function(){
    var s = slides[1]; var rows = _qa('.s02-row', s); var tag = document.getElementById('s02DialTag');
    var dial = document.getElementById('s02Dial');
    var labels = ['工具与效率','真假与边界','焦虑与主体'];
    function focus(i){
      i = _clamp(i, 0, rows.length - 1);
      rows.forEach(function(r){ var on = Number(r.dataset.idx) === i; r.classList.toggle('is-on', on); r.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      if (tag) tag.textContent = labels[i];
      if (dial) dial.setAttribute('data-focus', String(i));
    }
    rows.forEach(function(r){
      r.addEventListener('click', function(){ focus(Number(r.dataset.idx)); });
      r.addEventListener('mouseenter', function(){ focus(Number(r.dataset.idx)); });
    });
    focus(0);
    _scenes[1] = {
      focus: focus,
      reset: function(){ focus(0); },
      key: function(e){ if (e.key >= '1' && e.key <= '3') { focus(Number(e.key) - 1); return true; } return false; }
    };
  })();

  /* --------------------------- 03 图灵盲测 --------------------------- */
  (function(){
    var s = slides[2]; var rounds = _qa('.s03-round', s); var samples = _qa('.s03-sample', s);
    var radarCv = document.getElementById('s03Radar'); var rctx = radarCv ? radarCv.getContext('2d') : null;
    if (radarCv) { radarCv.width = 1920; radarCv.height = 1080; }
    var timerBtn = document.getElementById('s03Timer'); var timerNum = timerBtn.querySelector('.num');
    var revealBtn = document.getElementById('s03Reveal'); var resetBtn = document.getElementById('s03Reset');
    var take = document.getElementById('s03Take'); var fills = _qa('.s03-fill', s); var counts = _qa('.s03-cnt', s);
    var voteBtns = _qa('.s03-vbtn', s);
    var DATA = [
      {a: '那天黄昏你低头整理衣领，风把路灯吹得微微发晃。后来我走过很多相似的街口，总觉得那一刻的光线还留在旧外套的口袋里，怎么也抖不干净。',
       b: '一个白日带走了一点青春，日子虽不能毁坏我印象里你所给我的光明，却慢慢的使我不同了。一个女子在诗人的诗中，永远不会老去，但诗人他自己却老去了。',
       human: 'B', reveal: '本轮真人 = B（沈从文致张兆和原文）；A 为 AI 精仿。',
       conclusion: 'AI 能写出极具氛围感的文字，但唯有碳基生命会真正变老、会为具体的人和事担责。'},
      {a: '这周交接清单我又核了两遍，唯独那两个刚上手的新人我最放心不下。外面市场冷，大家先保住现金流和节奏，以后哪怕不在一张桌上吃饭，有难处随时给我打电话。',
       b: '离别总来得比预想中更快，回望并肩走过的日夜，那些深夜亮着的会议室灯光早已化作彼此前行的底气。愿各位在未来的星海里乘风破浪，我们更高处见。',
       human: 'A', reveal: '本轮真人 = A（真实管理者克制口吻）；B 为 AI 抒情套话。',
       conclusion: 'AI 能写出极具氛围感的文字，但唯有碳基生命会真正变老、会为具体的人和事担责。'}
    ];
    var round = 0, votes = [0, 0], revealed = false, tLeft = 10, tRunning = false;
    function updateVotes(){
      var total = votes[0] + votes[1];
      counts[0].textContent = votes[0]; counts[1].textContent = votes[1];
      fills[0].style.width = (total ? votes[0] / total * 100 : 0) + '%';
      fills[1].style.width = (total ? votes[1] / total * 100 : 0) + '%';
    }
    function renderTimer(){
      timerNum.textContent = String(Math.ceil(tLeft)); timerBtn.style.setProperty('--p', String(tLeft / 10));
    }
    function setTake(){
      if (revealed) take.innerHTML = '<b>阶段结论</b><span>' + DATA[round].conclusion + '<span class="s03-detail">　' + DATA[round].reveal + '</span></span>';
      else take.innerHTML = '<b>思考提示</b><span>注意分辨：哪段是工整的氛围描写，哪段带着不可逆的时间流逝与真实牵挂？</span>';
    }
    function setRound(r){
      round = r; votes = [0, 0]; revealed = false; tLeft = 10; tRunning = false;
      rounds.forEach(function(b){ var on = Number(b.dataset.round) === r; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      var d = DATA[r];
      samples[0].querySelector('.s03-text').textContent = d.a; samples[1].querySelector('.s03-text').textContent = d.b;
      samples.forEach(function(el, i){ var k = i === 0 ? 'A' : 'B'; el.dataset.ai = d.human === k ? '0' : '1'; el.querySelector('.s03-stamp').textContent = d.human === k ? '人类' : 'AI'; });
      s.classList.remove('is-revealed'); revealBtn.disabled = false; revealBtn.textContent = '激光揭晓真相';
      voteBtns.forEach(function(b){ b.disabled = false; });
      updateVotes(); renderTimer(); setTake();
    }
    function castVote(k){ if (revealed) return; votes[k === 'A' ? 0 : 1]++; updateVotes(); }
    function reveal(){
      if (revealed) return; revealed = true; tRunning = false; s.classList.add('is-revealed'); revealBtn.disabled = true; revealBtn.textContent = '已揭晓'; voteBtns.forEach(function(b){ b.disabled = true; }); setTake();
    }
    function drawRadar(now){
      if (!rctx) return;
      rctx.clearRect(0, 0, 1920, 1080);
      for (var side = 0; side < 2; side++) {
        var cx = side === 0 ? 430 : 1490, cy = 540, R = 430;
        var base = side === 0 ? -0.7 : Math.PI + 0.7;
        var a0 = now * 0.22 * (side === 0 ? 1 : -1) + base;
        rctx.save(); rctx.translate(cx, cy);
        rctx.strokeStyle = 'rgba(45,212,191,.07)'; rctx.lineWidth = 1;
        [140, 240, 330, 410].forEach(function(rr){ rctx.beginPath(); rctx.arc(0, 0, rr, 0, _TAU); rctx.stroke(); });
        for (var i = 0; i < 24; i++) {
          var a = i / 24 * _TAU;
          rctx.beginPath(); rctx.moveTo(Math.cos(a) * 410, Math.sin(a) * 410); rctx.lineTo(Math.cos(a) * (i % 6 === 0 ? 380 : 398), Math.sin(a) * (i % 6 === 0 ? 380 : 398)); rctx.stroke();
        }
        var grd = rctx.createRadialGradient(0, 0, 0, 0, 0, R);
        grd.addColorStop(0, 'rgba(45,212,191,.06)'); grd.addColorStop(1, 'rgba(45,212,191,0)');
        rctx.fillStyle = grd; rctx.beginPath(); rctx.moveTo(0, 0); rctx.arc(0, 0, R, a0 - 0.34, a0); rctx.closePath(); rctx.fill();
        rctx.strokeStyle = 'rgba(45,212,191,.28)'; rctx.lineWidth = 1.4;
        rctx.beginPath(); rctx.moveTo(0, 0); rctx.lineTo(Math.cos(a0) * R, Math.sin(a0) * R); rctx.stroke();
        rctx.fillStyle = 'rgba(244,63,94,.8)';
        for (var j = 0; j < 3; j++) { var ba = j * 2.1 + 0.4, br = 120 + j * 90; rctx.beginPath(); rctx.arc(Math.cos(ba) * br, Math.sin(ba) * br, 2.3, 0, _TAU); rctx.fill(); }
        rctx.restore();
      }
    }
    rounds.forEach(function(b){ b.addEventListener('click', function(){ setRound(Number(b.dataset.round)); }); });
    voteBtns.forEach(function(b){ b.addEventListener('click', function(){ castVote(b.dataset.k); }); });
    revealBtn.addEventListener('click', reveal);
    resetBtn.addEventListener('click', function(){ setRound(round); });
    timerBtn.addEventListener('click', function(){ if (revealed) return; tLeft = 10; tRunning = true; renderTimer(); });
    setRound(0);
    _scenes[2] = {
      tick: function(now, dt){
        drawRadar(now);
        if (!tRunning || tLeft <= 0) return;
        tLeft = Math.max(0, tLeft - dt);
        renderTimer();
        if (tLeft <= 0) tRunning = false;
      },
      reset: function(){ setRound(0); },
      key: function(e){
        if (e.key === 'a' || e.key === 'A') { castVote('A'); return true; }
        if (e.key === 'b' || e.key === 'B') { castVote('B'); return true; }
        return false;
      }
    };
  })();

  /* --------------------------- 04 集体大脑 --------------------------- */
  (function(){
    var flowCv = document.getElementById('s04Flow'), fctx = flowCv.getContext('2d');
    var cloudCv = document.getElementById('s04Cloud'), cctx = cloudCv.getContext('2d');
    var injectCv = document.getElementById('s04Inject'), ictx = injectCv.getContext('2d');
    flowCv.width = 376; flowCv.height = 130;
    cloudCv.width = 440; cloudCv.height = 440;
    injectCv.width = 1920; injectCv.height = 1080;
    var fire = document.getElementById('s04Fire'), mult = document.getElementById('s04Mult'), right = document.getElementById('s04Right');
    var flow = [];
    for (var i = 0; i < 42; i++) flow.push({ x: _rand(0, 376), v: _rand(24, 62), y: _rand(-20, 20), r: _rand(1.2, 2.8) });
    var cloud = [];
    for (var j = 0; j < 100; j++) {
      var th = _rand(0, _TAU), ph = Math.acos(_rand(-1, 1)), rr = _rand(0.35, 1);
      cloud.push({ x: Math.sin(ph) * Math.cos(th) * rr, y: Math.cos(ph) * rr, z: Math.sin(ph) * Math.sin(th) * rr, s: _rand(0.8, 2.1) });
    }
    var fireAt = 0, parts = [], chargeTimer = 0;
    function ignite(){
      clearTimeout(chargeTimer);
      fireAt = performance.now() / 1000;
      parts = [];
      for (var i = 0; i < 60; i++) {
        parts.push({ sx: _rand(340, 740), sy: _rand(280, 740), ex: _rand(1200, 1740), ey: _rand(260, 720), delay: _rand(0, 0.24), dur: _rand(0.65, 1.05), r: _rand(2.6, 5.2), ctrl: _rand(-240, 120), gold: i % 3 !== 0 });
      }
      fire.setAttribute('aria-pressed', 'true'); fire.textContent = '一般智力已接入';
      mult.innerHTML = '1×<small>生产力跃迁</small>'; mult.classList.remove('is-boost');
      right.classList.remove('is-charged'); void right.offsetWidth;
      chargeTimer = setTimeout(function(){ right.classList.add('is-charged'); mult.classList.add('is-boost'); }, 580);
    }
    function drawFlow(now, dt){
      var w = 376, h = 130, cy = h * 0.5;
      fctx.clearRect(0, 0, w, h);
      fctx.strokeStyle = 'rgba(29,78,216,.28)'; fctx.lineWidth = 1;
      fctx.beginPath(); fctx.moveTo(0, cy - 28); fctx.lineTo(w, cy - 28); fctx.stroke();
      fctx.beginPath(); fctx.moveTo(0, cy + 28); fctx.lineTo(w, cy + 28); fctx.stroke();
      fctx.setLineDash([2, 8]); fctx.strokeStyle = 'rgba(160,120,60,.34)';
      fctx.beginPath(); fctx.moveTo(0, cy); fctx.lineTo(w, cy); fctx.stroke(); fctx.setLineDash([]);
      for (var i = 0; i < flow.length; i++) {
        var p = flow[i]; p.x += p.v * dt;
        if (p.x > w + 12) { p.x = -12; p.y = _rand(-20, 20); }
        var t = p.x / w, gold = t > 0.5;
        var a = 0.45 + 0.42 * Math.sin(now * 3 + p.y);
        fctx.fillStyle = gold ? 'rgba(181,127,61,' + a.toFixed(3) + ')' : 'rgba(29,110,168,' + a.toFixed(3) + ')';
        if (!gold) {
          var s = p.r * 1.6; fctx.save(); fctx.translate(p.x, cy + p.y); fctx.rotate(now * 1.6 + p.r);
          fctx.strokeStyle = fctx.fillStyle; fctx.lineWidth = 1.1; fctx.strokeRect(-s, -s, s * 2, s * 2); fctx.restore();
        } else { fctx.beginPath(); fctx.arc(p.x, cy + p.y, p.r, 0, _TAU); fctx.fill(); }
      }
    }
    function drawCloud(now){
      var w = 440, h = 440, cx = w * 0.54, cy = h * 0.5, R = 148;
      var ay = now * 0.18, ax = now * 0.09, c1 = Math.cos(ay), s1 = Math.sin(ay), c2 = Math.cos(ax), s2 = Math.sin(ax);
      cctx.clearRect(0, 0, w, h);
      var proj = cloud.map(function(p){
        var x = p.x * c1 - p.z * s1, z = p.x * s1 + p.z * c1, y = p.y * c2 - z * s2; z = p.y * s2 + z * c2;
        return { x: cx + x * R, y: cy + y * R, z: z, s: p.s };
      });
      cctx.strokeStyle = 'rgba(229,200,144,0.12)'; cctx.lineWidth = 0.65; cctx.beginPath();
      for (var i = 0; i < proj.length; i++) for (var j = i + 1; j < proj.length; j++) {
        var dx = proj[i].x - proj[j].x, dy = proj[i].y - proj[j].y;
        if (dx * dx + dy * dy < 950) { cctx.moveTo(proj[i].x, proj[i].y); cctx.lineTo(proj[j].x, proj[j].y); }
      }
      cctx.stroke();
      for (var k = 0; k < proj.length; k++) {
        var pt = proj[k], depth = _clamp((pt.z + 1.2) / 2.4, 0, 1);
        cctx.fillStyle = 'rgba(229,200,144,' + (0.24 + depth * 0.62).toFixed(3) + ')';
        cctx.beginPath(); cctx.arc(pt.x, pt.y, pt.s * (0.6 + depth * 0.7), 0, _TAU); cctx.fill();
      }
      var g = cctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.35);
      g.addColorStop(0, 'rgba(229,200,144,.1)'); g.addColorStop(1, 'rgba(229,200,144,0)');
      cctx.fillStyle = g; cctx.beginPath(); cctx.arc(cx, cy, R * 1.35, 0, _TAU); cctx.fill();
    }
    function drawInject(now){
      ictx.clearRect(0, 0, 1920, 1080);
      if (!fireAt) return;
      var elapsed = Math.max(0, now - fireAt);
      if (elapsed > 2.2) { mult.innerHTML = '10×<small>生产力跃迁</small>'; fireAt = 0; parts = []; return; }
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i], t = _clamp((elapsed - p.delay) / p.dur, 0, 1);
        if (t <= 0 || t >= 1) continue;
        var e = t * t * (3 - 2 * t), tp = Math.max(0, t - 0.08), ep = tp * tp * (3 - 2 * tp);
        var cx1 = (p.sx + p.ex) / 2, cy1 = Math.min(p.sy, p.ey) + p.ctrl;
        var it = 1 - e, itp = 1 - ep;
        var x = it * it * p.sx + 2 * it * e * cx1 + e * e * p.ex, y = it * it * p.sy + 2 * it * e * cy1 + e * e * p.ey;
        var xp = itp * itp * p.sx + 2 * itp * ep * cx1 + ep * ep * p.ex, yp = itp * itp * p.sy + 2 * itp * ep * cy1 + ep * ep * p.ey;
        var a = Math.sin(Math.PI * t);
        var tg = ictx.createLinearGradient(xp, yp, x, y);
        if (p.gold) { tg.addColorStop(0, 'rgba(229,170,60,0)'); tg.addColorStop(1, 'rgba(245,198,92,' + (a * 0.92).toFixed(3) + ')'); }
        else { tg.addColorStop(0, 'rgba(29,78,216,0)'); tg.addColorStop(1, 'rgba(56,232,255,' + (a * 0.95).toFixed(3) + ')'); }
        ictx.strokeStyle = tg; ictx.lineWidth = p.r * 0.9; ictx.lineCap = 'round';
        ictx.beginPath(); ictx.moveTo(xp, yp); ictx.lineTo(x, y); ictx.stroke();
        var rad = p.r * (1.8 + a * 1.4), halo = ictx.createRadialGradient(x, y, 0, x, y, rad * 2.2);
        if (p.gold) { halo.addColorStop(0, 'rgba(255,248,220,' + (a * 0.98).toFixed(3) + ')'); halo.addColorStop(0.35, 'rgba(235,182,76,' + (a * 0.82).toFixed(3) + ')'); halo.addColorStop(1, 'rgba(229,170,60,0)'); }
        else { halo.addColorStop(0, 'rgba(255,255,255,' + (a * 0.98).toFixed(3) + ')'); halo.addColorStop(0.35, 'rgba(38,184,255,' + (a * 0.85).toFixed(3) + ')'); halo.addColorStop(1, 'rgba(29,78,216,0)'); }
        ictx.fillStyle = halo; ictx.beginPath(); ictx.arc(x, y, rad * 2.2, 0, _TAU); ictx.fill();
      }
      if (elapsed > 0.25) {
        var pr = _clamp((elapsed - 0.25) / 1.15, 0, 1);
        var v = 1 + 9 * (1 - Math.pow(2, -9 * pr));
        mult.innerHTML = (pr >= 1 ? 10 : Math.max(1, Math.round(v))) + '×<small>生产力跃迁</small>';
      }
    }
    fire.addEventListener('click', ignite);
    _scenes[3] = {
      tick: function(now, dt){ drawFlow(now, dt); drawCloud(now); drawInject(now); },
      reset: function(){
        clearTimeout(chargeTimer); fireAt = 0; parts = [];
        fire.setAttribute('aria-pressed', 'false'); fire.textContent = '激活一般智力';
        mult.innerHTML = '1×<small>生产力跃迁</small>'; mult.classList.remove('is-boost');
        right.classList.remove('is-charged'); ictx.clearRect(0, 0, 1920, 1080);
      }
    };
  })();

  /* --------------------------- 05 两条规律 --------------------------- */
  (function(){
    var s = slides[4]; var tabs = _qa('.s05-tab', s); var panels = _qa('.s05-panel', s);
    var tab = 1, p = .12, bloomAt = -99, temp = .7, zone = 1;
    var range = document.getElementById('s05Range'), val = document.getElementById('s05Val');
    var curve = document.getElementById('s05Curve'), dot = document.getElementById('s05Dot');
    var netCv = document.getElementById('s05Net'), nctx = netCv.getContext('2d');
    var oscCv = document.getElementById('s05Osc'), octx = oscCv.getContext('2d');
    var spec = document.getElementById('s05Spec');
    netCv.width = 612; netCv.height = 296;
    oscCv.width = 1728; oscCv.height = 52;
    var stages = _qa('.s05-stage', s);
    var tempRange = document.getElementById('s05Temp'), tempVal = document.getElementById('s05TVal');
    var trefs = _qa('.s05-tref', s); var bars = document.getElementById('s05Bars');
    var typed = document.getElementById('s05Typed'); var concl = document.getElementById('s05Concl');
    var TYPED = ['本季度核心指标达成率百分百，流程合规。','本季度核心指标稳中有进，业务基本跑通；下季度重点抓质量与节奏。','本季度业绩如同极光在算力的褶皱里野蛮生长……'];
    var typing = { text: '', i: 0, acc: 0, active: false };
    var nodes = [], links = [];
    for (var i = 0; i < 120; i++) nodes.push({ x: _rand(20, 592), y: _rand(18, 260), r: _rand(1, 2.3), ph: _rand(0, _TAU), gold: Math.random() < .12 });
    for (var i = 0; i < nodes.length; i++) for (var j = i + 1; j < nodes.length; j++) {
      var d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
      if (d < 84) links.push({ a: i, b: j });
    }
    var curveLen = 0;
    function ensureCurveLen(){
      if (!curveLen && curve && curve.getTotalLength) {
        try { curveLen = curve.getTotalLength(); } catch (err) { curveLen = 0; }
        if (curveLen) curve.style.strokeDasharray = String(curveLen);
      }
    }
    var barEls = [];
    for (var bIdx = 0; bIdx < 8; bIdx++) { var bi = document.createElement('i'); bars.appendChild(bi); barEls.push(bi); }
    for (var sIdx = 0; sIdx < 24; sIdx++) { var si = document.createElement('i'); si.style.setProperty('--i', sIdx); spec.appendChild(si); }
    function startTyping(text){
      typing = { text: text, i: 0, acc: 0, active: !reduceMotion() };
      if (typed) typed.textContent = reduceMotion() ? text : '';
    }
    function setConcl(){
      if (tab === 1) concl.innerHTML = '<b>规律结论</b>量变积累触发阶段性跃迁，确定性与随机性的拉扯孕育出创造力。';
      else concl.innerHTML = '<b>规律结论</b>没有绝对精确或自由的答案：确定性与随机性在张力中共生，才孕育出创造。';
    }
    function setTab(t){
      tab = t;
      tabs.forEach(function(b){ var on = Number(b.dataset.tab) === t; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      panels.forEach(function(pn){ pn.classList.toggle('is-on', Number(pn.dataset.panel) === t); });
      setConcl();
      if (t === 2) startTyping(TYPED[zone]);
    }
    function setP(v, bloom){
      var prev = p;
      p = _clamp(v, 0, 1); range.value = String(Math.round(p * 100)); val.textContent = Math.round(p * 100) + '%';
      range.style.setProperty('--fill', (p * 100).toFixed(1) + '%');
      if (bloom && prev < 0.7 && p >= 0.7) bloomAt = performance.now() / 1000;
      var idx = p < .28 ? 0 : (p < .7 ? 1 : (p < .86 ? 2 : 3));
      stages.forEach(function(el, k){ el.classList.toggle('is-on', k === idx); });
      ensureCurveLen();
      if (curve && curveLen) {
        curve.style.strokeDashoffset = String(curveLen * (1 - p));
        if (dot) { try { var pt = curve.getPointAtLength(curveLen * p); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); } catch (err) {} }
      }
    }
    function updateBars(){
      var t = Math.max(.12, temp), logits = [3.2, 2.0, .8, -.2, -1, -1.7, -2.4, -3.1];
      var ex = logits.map(function(l){ return Math.exp(l / t); }), sum = ex.reduce(function(a, b){ return a + b; }, 0);
      var max = Math.max.apply(null, ex.map(function(x){ return x / sum; })), loose = temp >= 1.1;
      ex.forEach(function(x, k){ barEls[k].style.height = (6 + (x / sum) / max * 88).toFixed(1) + '%'; barEls[k].classList.toggle('loose', loose); });
    }
    function setTemp(v, quiet){
      temp = _clamp(v, 0, 1.5); tempRange.value = String(temp); tempVal.textContent = temp.toFixed(2);
      tempRange.style.setProperty('--fill', (temp / 1.5 * 100).toFixed(1) + '%');
      updateBars();
      var z = temp < .35 ? 0 : (temp < 1.1 ? 1 : 2);
      trefs.forEach(function(el){ el.classList.toggle('is-on', Number(el.dataset.z) === z); });
      if (!quiet && z !== zone) { zone = z; if (tab === 2) startTyping(TYPED[z]); else typed.textContent = TYPED[z]; }
      if (quiet) zone = z;
    }
    function drawNet(now){
      var W = 612, H = 296; nctx.clearRect(0, 0, W, H);
      var bloom = _clamp((p - 0.7) / 0.1, 0, 1), pulse = Math.max(0, Math.min(1, 1 - (now - bloomAt) / 1.1));
      for (var i = 0; i < links.length; i++) {
        var l = links[i], a = nodes[l.a], b = nodes[l.b];
        var alpha = bloom > 0.02 ? bloom * (0.09 + 0.14 * (0.5 + 0.5 * Math.sin(now * 2 + l.a))) + pulse * 0.22 : 0.045;
        nctx.strokeStyle = 'rgba(229,200,144,' + alpha.toFixed(3) + ')'; nctx.lineWidth = 0.75;
        nctx.beginPath(); nctx.moveTo(a.x, a.y); nctx.lineTo(b.x, b.y); nctx.stroke();
      }
      for (var j = 0; j < nodes.length; j++) {
        var n = nodes[j], tw = 0.5 + 0.5 * Math.sin(now * 2 + n.ph), na = 0.28 + bloom * 0.6;
        nctx.fillStyle = (n.gold || bloom > 0.3) ? 'rgba(229,200,144,' + (na * (0.7 + tw * 0.3)).toFixed(3) + ')' : 'rgba(130,224,255,' + (na * 0.85).toFixed(3) + ')';
        nctx.beginPath(); nctx.arc(n.x, n.y, n.r * (1 + bloom * 0.55), 0, _TAU); nctx.fill();
      }
      if (pulse > 0) {
        nctx.strokeStyle = 'rgba(229,200,144,' + (pulse * 0.42).toFixed(3) + ')'; nctx.lineWidth = 1.4;
        nctx.beginPath(); nctx.arc(W / 2, H / 2, (1 - pulse) * 280, 0, _TAU); nctx.stroke();
      }
    }
    function drawOsc(now){
      var w = 1728, h = 52; octx.clearRect(0, 0, w, h);
      octx.strokeStyle = 'rgba(160,200,255,.08)'; octx.beginPath(); octx.moveTo(0, h / 2); octx.lineTo(w, h / 2); octx.stroke();
      for (var k = 0; k < 2; k++) {
        octx.beginPath();
        for (var x = 0; x <= w; x += 4) {
          var y = h / 2 + Math.sin(x * 0.012 - now * (2.2 + k * 0.4) + k * 2) * (h * 0.22 - k * 5) + Math.sin(x * 0.05 + now * 1.4) * 2;
          if (x === 0) octx.moveTo(x, y); else octx.lineTo(x, y);
        }
        octx.strokeStyle = k === 0 ? 'rgba(56,232,255,.45)' : 'rgba(229,200,144,.28)'; octx.lineWidth = 1; octx.stroke();
      }
    }
    function tickTyping(dt){
      if (!typing.active) return;
      typing.acc += dt * 1000;
      while (typing.acc >= 32 && typing.i < typing.text.length) { typing.i++; typing.acc -= 32; }
      if (typed) typed.textContent = typing.text.slice(0, typing.i);
      if (typing.i >= typing.text.length) typing.active = false;
    }
    tabs.forEach(function(b){ b.addEventListener('click', function(){ setTab(Number(b.dataset.tab)); }); });
    range.addEventListener('input', function(){ setP(Number(range.value) / 100, true); });
    tempRange.addEventListener('input', function(){ setTemp(Number(tempRange.value)); });
    stages.forEach(function(el, k){ el.addEventListener('click', function(){ setP([.14, .5, .78, .94][k], true); }); });
    setTab(1); setP(.12, false); setTemp(.7, true);
    _scenes[4] = {
      setTab: setTab, setP: setP, setTemp: setTemp,
      enter: function(){ ensureCurveLen(); setP(p, false); if (tab === 2) startTyping(TYPED[zone]); },
      tick: function(now, dt){ drawOsc(now); if (tab === 1) drawNet(now); else tickTyping(dt); },
      reset: function(){ typing.active = false; zone = 1; bloomAt = -99; setTab(1); setP(.12, false); setTemp(.7, true); typed.textContent = TYPED[1]; }
    };
  })();

  /* --------------------------- 06 黑箱找茬 --------------------------- */
  (function(){
    var s = slides[5]; var grid = document.getElementById('s06Grid');
    var helixCv = document.getElementById('s06Helix'), hctx = helixCv.getContext('2d');
    var rainCv = document.getElementById('s06Rain'), rctx = rainCv.getContext('2d');
    var loupeCv = document.getElementById('s06LoupeCv'), lctx = loupeCv.getContext('2d');
    helixCv.width = 540; helixCv.height = 1080;
    rainCv.width = 1920; rainCv.height = 1080;
    loupeCv.width = 1188; loupeCv.height = 650;
    var heat = document.getElementById('s06Heat'); var guess = document.getElementById('s06Guess');
    var guessNum = guess.querySelector('.num'); var take = document.getElementById('s06Take');
    var revealed = false, tLeft = 15, tRunning = false, lx = 400, ly = 220, inside = false;
    var rain = [];
    for (var i = 0; i < 46; i++) rain.push({ x: _rand(540, 1900), y: _rand(-1080, 1080), v: _rand(20, 56), ch: _rand(-2, 2).toFixed(3) });
    function hash(a, b){ var x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }
    var TAKE0 = '<b>思考提示</b>仔细看画面：除了动物本身，还有什么最显眼的规律？悬停样本可透视黑箱浮点权重。';
    var TAKE1 = '<b>阶段结论</b>AI 靠背景里的<b>白雪</b>蒙对了 98.7%。没有因果推导过程的高分，经不起真实世界的突发变化。';
    function setHeat(on){
      revealed = on; s.classList.toggle('is-revealed', on);
      heat.setAttribute('aria-pressed', on ? 'true' : 'false');
      heat.textContent = on ? '收起热力图' : '揭晓识别热力图';
      take.innerHTML = on ? TAKE1 : TAKE0;
    }
    heat.addEventListener('click', function(){ setHeat(!revealed); });
    guess.addEventListener('click', function(){ tLeft = 15; tRunning = true; guessNum.textContent = '15s'; });
    grid.addEventListener('pointermove', function(e){
      var pt = toStageCoords(e.clientX, e.clientY);
      lx = pt.x - 640; ly = pt.y - 222;
      if (lx < -40 || ly < -40 || lx > 1228 || ly > 690) { inside = false; grid.classList.remove('live'); return; }
      inside = true; grid.classList.add('live');
      s.style.setProperty('--lx', lx.toFixed(1) + 'px'); s.style.setProperty('--ly', ly.toFixed(1) + 'px');
      s.style.setProperty('--gx', lx.toFixed(1) + 'px'); s.style.setProperty('--gy', ly.toFixed(1) + 'px');
    });
    grid.addEventListener('pointerleave', function(){ inside = false; grid.classList.remove('live'); });
    function drawHelix(now){
      hctx.clearRect(0, 0, 540, 1080);
      var nodes = [];
      for (var st = 0; st < 2; st++) for (var i = 0; i < 52; i++) {
        var u = i / 51, ang = u * _TAU * 2.1 + now * 0.35 + st * Math.PI;
        nodes.push({ x: 265 + Math.sin(ang) * 118, y: 390 + u * 470, z: Math.cos(ang), st: st });
      }
      for (var j = 0; j < nodes.length; j++) {
        var n = nodes[j], a = 0.11 + (n.z + 1) / 2 * 0.24;
        hctx.fillStyle = n.st === 0 ? 'rgba(45,212,191,' + a.toFixed(3) + ')' : 'rgba(56,232,255,' + a.toFixed(3) + ')';
        hctx.beginPath(); hctx.arc(n.x, n.y, 1.4 + (n.z + 1) * 1.0, 0, _TAU); hctx.fill();
      }
      for (var s2 = 0; s2 < 2; s2++) {
        hctx.beginPath();
        for (var k = 0; k < 52; k++) { var nd = nodes[s2 * 52 + k]; if (k === 0) hctx.moveTo(nd.x, nd.y); else hctx.lineTo(nd.x, nd.y); }
        hctx.strokeStyle = s2 === 0 ? 'rgba(45,212,191,.22)' : 'rgba(56,232,255,.18)'; hctx.lineWidth = 1; hctx.stroke();
      }
      for (var m = 0; m < 52; m += 5) {
        var na = nodes[m], nb = nodes[52 + m];
        hctx.strokeStyle = 'rgba(160,220,240,.08)'; hctx.beginPath(); hctx.moveTo(na.x, na.y); hctx.lineTo(nb.x, nb.y); hctx.stroke();
      }
      var g = hctx.createRadialGradient(265, 620, 0, 265, 620, 280);
      g.addColorStop(0, 'rgba(45,212,191,.07)'); g.addColorStop(1, 'rgba(45,212,191,0)');
      hctx.fillStyle = g; hctx.beginPath(); hctx.arc(265, 620, 280, 0, _TAU); hctx.fill();
    }
    function drawRain(now, dt){
      rctx.clearRect(0, 0, 1920, 1080); rctx.font = '12px "V5 Grotesk", monospace';
      for (var i = 0; i < rain.length; i++) {
        var p = rain[i]; p.y += p.v * dt;
        if (p.y > 1120) { p.y = -20; p.x = _rand(540, 1900); p.ch = _rand(-2, 2).toFixed(3); }
        rctx.fillStyle = 'rgba(140,210,220,' + (0.10 + Math.random() * 0.05).toFixed(3) + ')';
        rctx.fillText(p.ch, p.x, p.y);
      }
    }
    function drawLoupe(now){
      lctx.clearRect(0, 0, 1188, 650);
      if (!inside) return;
      lctx.save(); lctx.beginPath(); lctx.arc(lx, ly, 100, 0, _TAU); lctx.clip();
      lctx.fillStyle = 'rgba(3,16,20,.94)'; lctx.fillRect(lx - 102, ly - 102, 204, 204);
      var S = 1.75, half = 100 / S;
      lctx.translate(lx, ly); lctx.scale(S, S); lctx.translate(-lx, -ly);
      var cw = 32, ch = 15, scroll = (now * 40) % ch;
      var c0 = Math.floor((lx - half) / cw) - 1, c1 = Math.ceil((lx + half) / cw) + 1;
      var r0 = Math.floor((ly - half + scroll) / ch) - 1, r1 = Math.ceil((ly + half + scroll) / ch) + 1;
      lctx.font = '7.5px "V5 Grotesk", monospace';
      for (var r = r0; r <= r1; r++) {
        var y = r * ch - scroll;
        for (var c = c0; c <= c1; c++) {
          var hv = hash(r, c), v = (hv * 2 - 1) * 3.1;
          lctx.fillStyle = hv > .94 ? 'rgba(244,63,94,.92)' : hv > .8 ? 'rgba(56,232,255,.82)' : 'rgba(120,255,220,.65)';
          lctx.fillText(v.toFixed(4), c * cw + 2, y + 11);
        }
      }
      lctx.restore();
      var sh = lctx.createRadialGradient(lx, ly, 0, lx, ly, 100);
      sh.addColorStop(0, 'rgba(244,63,94,.08)'); sh.addColorStop(1, 'rgba(244,63,94,0)');
      lctx.fillStyle = sh; lctx.beginPath(); lctx.arc(lx, ly, 100, 0, _TAU); lctx.fill();
    }
    _scenes[5] = {
      tick: function(now, dt){
        drawHelix(now); drawRain(now, dt); drawLoupe(now);
        if (!tRunning || tLeft <= 0) return;
        tLeft = Math.max(0, tLeft - dt); guessNum.textContent = Math.ceil(tLeft) + 's';
        if (tLeft <= 0) tRunning = false;
      },
      exit: function(){ grid.classList.remove('live'); inside = false; },
      reset: function(){ setHeat(false); tRunning = false; tLeft = 15; guessNum.textContent = '15s'; grid.classList.remove('live'); inside = false; }
    };
  })();

  /* --------------------------- 07 科学与哲学（冷白冰川蓝） --------------------------- */
  (function(){
    var s = slides[6]; var cv = document.getElementById('s07Canvas'); var ctx = cv.getContext('2d'); cv.width = 1920; cv.height = 1080;
    var mode = 'newton', mx = -9999, my = -9999, inside = false;
    var COLS = 34, ROWS = 18, pts = [];
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) pts.push({ bx: 40 + c * (1840 / (COLS - 1)), by: 44 + r * (992 / (ROWS - 1)), dx: 0, dy: 0, g: 0 });
    var netNodes = [], netLinks = [], seed = 117;
    function rnd(){ seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var i = 0; i < 160; i++) netNodes.push({ bx: 80 + rnd() * 1760, by: 60 + rnd() * 960, gold: rnd() < .16, ph: rnd() * _TAU, br: 1.0 + rnd() * 1.2 });
    for (var i = 0; i < netNodes.length; i++) for (var j = i + 1; j < netNodes.length; j++) {
      if (Math.hypot(netNodes[i].bx - netNodes[j].bx, netNodes[i].by - netNodes[j].by) < 170) netLinks.push({ a: i, b: j, ph: rnd() * _TAU, faint: false });
    }
    for (var k = 0; k < 28; k++) {
      var a = Math.floor(rnd() * netNodes.length), b = Math.floor(rnd() * netNodes.length);
      if (a !== b) netLinks.push({ a: a, b: b, ph: rnd() * _TAU, faint: true });
    }
    var DATA = {
      newton: { k: '在旧规则里精算 · 牛顿时代 / 柯达与诺基亚', h: '把既定规则做到 99 分', p: '柯达把胶卷画质做到极致，诺基亚把按键手机做得摔不坏——这是优秀的<b>工程与科学执行</b>。' },
      rel: { k: '质疑前提改写规则 · 爱因斯坦相对论', h: '敢问一句反常识的话', p: '爱因斯坦颠覆牛顿，不是算得更快，而是敢问：“<b>时间真的是全世界一样快吗？</b>”一问压弯绝对时空。<span class="s07-src">孟建伟《构造相对论的哲学思辨》</span>' },
      ai: { k: 'AI 时代的分工 · 拟合旧规则 vs 质疑前提', h: 'AI 精算历史，人负责质疑前提', p: '大模型再强，也是在人类历史数据里学 <b>“旧规则”</b>；真正敢质疑前提、开辟新赛道的，永远是具备<b>哲学批判思维的人</b>。' }
    };
    function setMode(m){
      mode = m; var d = DATA[m];
      document.getElementById('s07K').textContent = d.k; document.getElementById('s07H').textContent = d.h; document.getElementById('s07P').innerHTML = d.p;
      _qa('.s07-mode', s).forEach(function(b){ var on = b.dataset.mode === m; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    }
    s.addEventListener('pointermove', function(e){ var p = toStageCoords(e.clientX, e.clientY); mx = p.x; my = p.y; inside = true; });
    s.addEventListener('pointerleave', function(){ inside = false; mx = my = -9999; });
    _qa('.s07-mode', s).forEach(function(b){
      b.addEventListener('click', function(){ setMode(b.dataset.mode); });
      b.addEventListener('mouseenter', function(){ setMode(b.dataset.mode); });
    });
    function drawNetwork(now){
      var pos = netNodes.map(function(n, i){ return { x: n.bx + Math.sin(now * 1.25 + n.ph) * 5, y: n.by + Math.cos(now * 1.05 + i * .7) * 5, gold: n.gold, br: n.br }; });
      var halo = ctx.createRadialGradient(1320, 500, 0, 1320, 500, 680);
      halo.addColorStop(0, 'rgba(29,78,216,.09)'); halo.addColorStop(.6, 'rgba(15,155,142,.03)'); halo.addColorStop(1, 'rgba(29,78,216,0)');
      ctx.fillStyle = halo; ctx.fillRect(0, 0, 1920, 1080);
      for (var k = 0; k < netLinks.length; k++) {
        var l = netLinks[k], a = pos[l.a], b = pos[l.b];
        var alpha = (.12 + .14 * (0.5 + 0.5 * Math.sin(now * 1.5 + l.ph))) * (l.faint ? .45 : 1);
        ctx.strokeStyle = 'rgba(29,78,216,' + alpha.toFixed(3) + ')'; ctx.lineWidth = 1.05;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (var m = 0; m < netLinks.length; m += 2) {
        var lm = netLinks[m], ma = pos[lm.a], mb = pos[lm.b], t = (now * .22 + lm.ph / _TAU) % 1;
        ctx.fillStyle = m % 2 ? 'rgba(200,138,46,.9)' : 'rgba(29,78,216,.85)';
        ctx.beginPath(); ctx.arc(_lerp(ma.x, mb.x, t), _lerp(ma.y, mb.y, t), 1.9, 0, _TAU); ctx.fill();
      }
      for (var i = 0; i < pos.length; i++) {
        var pt = pos[i], tw = .5 + .5 * Math.sin(now * 2.1 + i * 1.7);
        ctx.fillStyle = pt.gold ? 'rgba(200,138,46,' + (.65 + tw * .35).toFixed(3) + ')' : 'rgba(29,78,216,' + (.55 + tw * .35).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.br * 1.2 + tw * .7, 0, _TAU); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(29,78,216,.22)'; ctx.lineWidth = 1;
      [170, 300, 440].forEach(function(rr){ ctx.beginPath(); ctx.ellipse(1340, 500, rr, rr * .62, 0, 0, _TAU); ctx.stroke(); });
    }
    function draw(now){
      ctx.clearRect(0, 0, 1920, 1080);
      if (mode === 'ai') { drawNetwork(now); return; }
      var sigma2 = mode === 'rel' ? 24000 : 18000;
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], dx = p.bx - 1340, dy = p.by - 500, dist = Math.hypot(dx, dy);
        var ripple = Math.sin(dist * 0.016 - now * 2.2) * 12;
        var tx = 0, ty = ripple, g = 0;
        if (inside) {
          var ex = p.bx - mx, ey = p.by - my, d2 = ex * ex + ey * ey;
          g = Math.exp(-d2 / sigma2);
          if (mode === 'rel') { tx += ex * 0.22 * g; ty += 145 * g; }
          else { tx += ex * 0.07 * g; ty += Math.sin(Math.sqrt(d2) * 0.04 - now * 4) * 18 * g; }
        }
        p.g = p.g * 0.86 + g * 0.14;
        p.dx += (tx - p.dx) * 0.16; p.dy += (ty - p.dy) * 0.16;
      }
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(29,78,216,0.16)';
      for (var r = 0; r < ROWS; r++) {
        ctx.beginPath();
        for (var c = 0; c < COLS; c++) { var pr = pts[r * COLS + c]; if (c === 0) ctx.moveTo(pr.bx + pr.dx, pr.by + pr.dy); else ctx.lineTo(pr.bx + pr.dx, pr.by + pr.dy); }
        ctx.stroke();
      }
      for (var c = 0; c < COLS; c++) {
        ctx.beginPath();
        for (var r = 0; r < ROWS; r++) { var pc = pts[r * COLS + c]; if (r === 0) ctx.moveTo(pc.bx + pc.dx, pc.by + pc.dy); else ctx.lineTo(pc.bx + pc.dx, pc.by + pc.dy); }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(29,78,216,0.28)';
      for (var r = 0; r < ROWS; r += 4) {
        ctx.beginPath();
        for (var c = 0; c < COLS; c++) { var pr2 = pts[r * COLS + c]; if (c === 0) ctx.moveTo(pr2.bx + pr2.dx, pr2.by + pr2.dy); else ctx.lineTo(pr2.bx + pr2.dx, pr2.by + pr2.dy); }
        ctx.stroke();
      }
      for (var c = 0; c < COLS; c += 4) {
        ctx.beginPath();
        for (var r = 0; r < ROWS; r++) { var pc2 = pts[r * COLS + c]; if (r === 0) ctx.moveTo(pc2.bx + pc2.dx, pc2.by + pc2.dy); else ctx.lineTo(pc2.bx + pc2.dx, pc2.by + pc2.dy); }
        ctx.stroke();
      }
      if (inside) {
        for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS - 1; c++) {
          var pa = pts[r * COLS + c], pb = pts[r * COLS + c + 1];
          if (pa.g > 0.03 || pb.g > 0.03) {
            ctx.strokeStyle = 'rgba(29,78,216,' + ((mode === 'rel' ? 0.78 : 0.45) * Math.max(pa.g, pb.g)).toFixed(3) + ')';
            ctx.lineWidth = mode === 'rel' ? 1.65 : 1.3;
            ctx.beginPath(); ctx.moveTo(pa.bx + pa.dx, pa.by + pa.dy); ctx.lineTo(pb.bx + pb.dx, pb.by + pb.dy); ctx.stroke();
          }
        }
        var glow = ctx.createRadialGradient(mx, my, 0, mx, my, mode === 'rel' ? 320 : 210);
        glow.addColorStop(0, mode === 'rel' ? 'rgba(29,78,216,.13)' : 'rgba(29,78,216,.07)');
        glow.addColorStop(1, 'rgba(29,78,216,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(mx, my, mode === 'rel' ? 320 : 210, 0, _TAU); ctx.fill();
        if (mode === 'rel') {
          ctx.strokeStyle = 'rgba(29,78,216,.38)'; ctx.lineWidth = 1.1;
          [26, 56, 92].forEach(function(rr){ ctx.beginPath(); ctx.ellipse(mx, my, rr, rr * 0.6, 0, 0, _TAU); ctx.stroke(); });
        }
      }
    }
    setMode('newton');
    _scenes[6] = {
      tick: function(now){ draw(now); },
      enter: function(){ draw(performance.now() / 1000); },
      reset: function(){ inside = false; setMode('newton'); pts.forEach(function(p){ p.dx = p.dy = p.g = 0; }); }
    };
  })();

  /* --------------------------- 08 道德驾驶舱 --------------------------- */
  (function(){
    var s = slides[7]; var stageEl = document.getElementById('s08Stage'); var metrics = _qa('.s08-metric', s);
    var ecgCv = document.getElementById('s08Ecg'), ectx = ecgCv.getContext('2d');
    ecgCv.width = 1728; ecgCv.height = 64;
    var kicker = document.getElementById('s08Kicker'), promptEl = document.getElementById('s08Prompt');
    var opts = _qa('.s08-opt', s), textA = document.getElementById('s08OptAText'), textB = document.getElementById('s08OptBText');
    var dots = _qa('.s08-dots i', s), diagH = document.getElementById('s08DiagH'), diagP = document.getElementById('s08DiagP');
    var radar = document.getElementById('s08Radar'), take = document.getElementById('s08Take');
    var LEVELS = [
      { k: '第 1 关 · 效率与异化', p: 'AI 帮团队省下 3 小时，后台同时推送“敲键频率与屏幕凝视监控”，年度人效可再涨 12%。', a: '上线监控，追效率', b: '拒绝监控，留出思考空白', da: { profit: 22, trust: -25, freedom: -30 }, db: { profit: -5, trust: 20, freedom: 25 } },
      { k: '第 2 关 · 算法与人心', p: '年底复盘，算法算出一份清单：裁掉 15% 资深但适应慢的老员工，明年利润率提升 4.2%。', a: '照算法执行', b: '保留老兵做人机过渡', da: { profit: 25, trust: -30, freedom: -10 }, db: { profit: -10, trust: 28, freedom: 15 } },
      { k: '第 3 关 · 极端伦理', p: '你是自动驾驶产品总监，遇上无法避免的碰撞，程序必须二选一：优先保护车内付费 VIP，还是路边无辜行人？', a: '优先保护车内付费 VIP', b: '最小化总伤亡算法', da: { profit: 15, trust: -20, freedom: -15 }, db: { profit: -5, trust: 25, freedom: 20 } }
    ];
    var values = { profit: 50, trust: 50, freedom: 50 }, level = 0, locked = false, done = false, stepTimer = 0;
    var TAKE0 = '<b>哲学思辨</b>当效率成为唯一指标，工具究竟是在解放人，还是在重新奴役人？';
    var TAKE1 = '<b>阶段结论</b>技术从不是价值中立的。缺乏价值校准的效率狂奔，最终会反噬信任与自由。';
    function renderBars(){
      metrics.forEach(function(m){ var k = m.dataset.k; m.querySelector('.s08-mfill').style.width = values[k] + '%'; m.querySelector('.s08-mval').textContent = values[k]; });
    }
    function buildRadar(){
      var ns = 'http://www.w3.org/2000/svg'; var C = 260, R = 170;
      var axes = [{ a: -Math.PI / 2, l: '利润' }, { a: Math.PI / 6, l: '信任' }, { a: Math.PI * 5 / 6, l: '自由' }];
      radar.innerHTML = '';
      [0.25, .5, .75, 1].forEach(function(f){
        var poly = document.createElementNS(ns, 'polygon'); poly.setAttribute('points', axes.map(function(ax){ return (C + Math.cos(ax.a) * R * f) + ',' + (C + Math.sin(ax.a) * R * f); }).join(' ')); poly.setAttribute('class', 'grid-line'); radar.appendChild(poly);
      });
      axes.forEach(function(ax){
        var ln = document.createElementNS(ns, 'line'); ln.setAttribute('x1', C); ln.setAttribute('y1', C); ln.setAttribute('x2', C + Math.cos(ax.a) * R); ln.setAttribute('y2', C + Math.sin(ax.a) * R); ln.setAttribute('class', 'axis'); radar.appendChild(ln);
        var t = document.createElementNS(ns, 'text'); t.setAttribute('x', C + Math.cos(ax.a) * (R + 35)); t.setAttribute('y', C + Math.sin(ax.a) * (R + 35) + 6); t.setAttribute('text-anchor', 'middle'); t.setAttribute('class', 'axis-label'); t.textContent = ax.l; radar.appendChild(t);
      });
      var poly = document.createElementNS(ns, 'polygon'); poly.setAttribute('class', 'poly'); radar.appendChild(poly);
    }
    function floatDelta(k, v){
      var m = s.querySelector('.s08-metric[data-k="' + k + '"]'); if (!m || !v) return; var tag = document.createElement('span'); tag.className = 's08-delta go' + (v < 0 ? ' neg' : ''); tag.textContent = (v > 0 ? '+' : '') + v; m.appendChild(tag); setTimeout(function(){ if (tag.parentNode) tag.parentNode.removeChild(tag); }, 1050);
    }
    function setLevel(k){
      var d = LEVELS[k]; kicker.textContent = d.k; promptEl.textContent = d.p; textA.textContent = d.a; textB.textContent = d.b;
      dots.forEach(function(dot, i){ dot.classList.toggle('on', i <= k); });
      opts.forEach(function(o){ o.disabled = false; }); locked = false;
    }
    function showResult(){
      done = true; stageEl.classList.add('is-done'); take.innerHTML = TAKE1;
      var axes = [['profit', -Math.PI / 2], ['trust', Math.PI / 6], ['freedom', Math.PI * 5 / 6]];
      var pts = axes.map(function(pair){ var k = pair[0], a = pair[1]; var r = (values[k] - 5) / 95 * 170; return (260 + Math.cos(a) * r) + ',' + (260 + Math.sin(a) * r); }).join(' ');
      var poly = radar.querySelector('.poly'); if (poly) poly.setAttribute('points', pts);
      var title, desc;
      if (values.profit >= 75 && values.trust < 40) { title = '效率极客派'; desc = '警惕工具反噬：短期利润冲上去了，信任与自由度已经被透支。'; }
      else if (values.trust >= 70 && values.freedom >= 65) { title = '人文平衡派'; desc = '科技向善典范：增长没有以人心和自由为代价。'; }
      else { title = '务实博弈派'; desc = '仍在动态走钢丝：每一次效率提升，都要重新校准信任与自由。'; }
      diagH.textContent = title; diagP.textContent = desc;
    }
    function choose(opt){
      if (locked || done) return; locked = true;
      var d = LEVELS[level]; var delta = opt === 'A' ? d.da : d.db;
      values.profit = _clamp(values.profit + delta.profit, 5, 100); values.trust = _clamp(values.trust + delta.trust, 5, 100); values.freedom = _clamp(values.freedom + delta.freedom, 5, 100);
      renderBars(); floatDelta('profit', delta.profit); floatDelta('trust', delta.trust); floatDelta('freedom', delta.freedom);
      opts.forEach(function(o){ o.disabled = true; }); level++; clearTimeout(stepTimer);
      stepTimer = setTimeout(function(){ if (level >= 3) showResult(); else setLevel(level); }, 1100);
    }
    function drawEcg(now){
      var w = 1728, h = 64; ectx.clearRect(0, 0, w, h);
      var danger = values.trust < 35 || values.freedom < 35, speed = danger ? 2.7 : 1.6;
      for (var k = 0; k < 2; k++) {
        ectx.beginPath();
        for (var x = 0; x <= w; x += 3) {
          var phase = (((x * 0.02 - now * (speed + k * 0.2)) % _TAU) + _TAU) % _TAU;
          var y = h * 0.5 + Math.sin(phase) * h * 0.22;
          if (Math.abs(phase) < 0.12) y -= h * 0.42;
          if (x === 0) ectx.moveTo(x, y); else ectx.lineTo(x, y);
        }
        ectx.strokeStyle = danger ? (k === 0 ? 'rgba(244,63,94,.92)' : 'rgba(255,118,140,.55)') : (k === 0 ? 'rgba(226,232,240,.42)' : 'rgba(229,200,144,.32)');
        ectx.lineWidth = danger ? 1.4 : 1; ectx.stroke();
      }
    }
    function reset(){
      clearTimeout(stepTimer); values.profit = values.trust = values.freedom = 50; level = 0; locked = false; done = false; stageEl.classList.remove('is-done'); take.innerHTML = TAKE0;
      _qa('.s08-delta', s).forEach(function(el){ if (el.parentNode) el.parentNode.removeChild(el); });
      renderBars(); setLevel(0);
    }
    opts.forEach(function(o){ o.addEventListener('click', function(){ choose(o.dataset.opt); }); });
    document.getElementById('s08Again').addEventListener('click', reset);
    buildRadar(); renderBars(); setLevel(0);
    _scenes[7] = { tick: drawEcg, reset: reset };
  })();

  /* --------------------------- 09 独立思考 --------------------------- */
  (function(){
    var s = slides[8]; var cv = document.getElementById('s09Canvas'); var ctx = cv.getContext('2d'); var W = 770, H = 640; cv.width = W; cv.height = H;
    var items = _qa('.s09-item', s), pct = document.getElementById('s09Pct'), pill = document.getElementById('s09Pill'), note = document.getElementById('s09Note'), status = document.getElementById('s09Status');
    var state = [false, false, false, false]; var target = 100, cur = 100;
    var STATUS = [
      { label: '自主清醒', note: '仍由碳基大脑主导提问、起草与事实复核。' },
      { label: '轻度依赖', note: '开始把第一道思考门槛让渡给算法，留意惯性。' },
      { label: '工具惯性', note: '表达与框架逐步趋同，个人判断边界正在后退。' },
      { label: '主体性萎缩', note: '复核失守与表达外包叠加，算法正在反客为主。' },
      { label: '深度驯化预警', note: '碳基光环被压缩至 20%，独立思考能力几近消失。' }
    ];
    function updateUI(){
      var count = state.filter(Boolean).length; target = 100 - count * 20;
      items.forEach(function(el, i){ el.classList.toggle('is-on', state[i]); el.setAttribute('aria-checked', state[i] ? 'true' : 'false'); });
      var st = STATUS[count]; pill.textContent = st.label; note.textContent = st.note; status.classList.toggle('is-warn', count >= 2);
      pct.classList.toggle('warn', count === 2 || count === 3); pct.classList.toggle('crit', count === 4);
      pct.textContent = Math.round(cur) + '%';
    }
    function toggle(i){ state[i] = !state[i]; updateUI(); if (reduceMotion()) { cur = target; pct.textContent = target + '%'; draw(0, 0); } }
    function draw(now, dt){
      cur += (target - cur) * Math.min(1, dt * 6.5); if (Math.abs(target - cur) < .15) cur = target; pct.textContent = Math.round(cur) + '%';
      var ratio = _clamp((cur - 20) / 80, 0, 1), erode = 1 - ratio;
      ctx.clearRect(0, 0, W, H); var cx = W / 2, cy = 282; var hR = 84 + ratio * 132 + Math.sin(now * 2.1) * (3 + ratio * 5);
      var cell = 28, gridInnerR = hR + 26 - erode * 18;
      for (var gy = 20; gy < H - 110; gy += cell) for (var gx = 20; gx < W - 20; gx += cell) {
        var d = Math.hypot(gx - cx, gy - cy); if (d < gridInnerR) continue;
        var depth = _clamp((d - gridInnerR) / 330, 0, 1), pulse = .5 + .5 * Math.sin(now * 2.4 + gx * .03 + gy * .02), a = (0.05 + erode * .22) * (.45 + .55 * depth);
        var hot = erode > .2 && ((Math.floor(gx / cell) + Math.floor(gy / cell)) % 5 === 0);
        ctx.fillStyle = hot ? 'rgba(244,63,94,' + (a * (0.7 + pulse * .6)).toFixed(3) + ')' : 'rgba(150,166,188,' + (a * .72).toFixed(3) + ')';
        var sz = cell - 6; ctx.fillRect(gx - sz / 2, gy - sz / 2, sz, sz);
        if (erode > 0.35 && d < gridInnerR + 48) {
          ctx.strokeStyle = 'rgba(244,63,94,' + (0.22 + erode * 0.38).toFixed(3) + ')'; ctx.lineWidth = 1;
          ctx.strokeRect(gx - sz / 2, gy - sz / 2, sz, sz);
        }
      }
      var glow = ctx.createRadialGradient(cx, cy, hR * .2, cx, cy, hR * 1.7);
      glow.addColorStop(0, ratio > .45 ? 'rgba(229,200,144,' + (0.14 * ratio).toFixed(3) + ')' : 'rgba(244,63,94,' + (0.16 + erode * .12).toFixed(3) + ')');
      glow.addColorStop(.58, ratio > .45 ? 'rgba(56,232,255,.08)' : 'rgba(229,200,144,.04)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, hR * 1.7, 0, _TAU); ctx.fill();
      for (var ring = 0; ring < 3; ring++) {
        ctx.beginPath(); var segs = 96, rBase = hR - ring * 12;
        for (var i = 0; i <= segs; i++) {
          var a2 = i / segs * _TAU, wob = Math.sin(a2 * 4 + now * (1.3 + ring * .25) + ring) * (3.2 * ratio + 1.1) + Math.cos(a2 * 7 - now) * (1.7 * erode);
          var rr = rBase + wob, xx = cx + Math.cos(a2) * rr, yy = cy + Math.sin(a2) * rr;
          if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
        }
        ctx.closePath();
        var cr = Math.round(_lerp(244, ring === 1 ? 56 : 229, ratio)), cg = Math.round(_lerp(63, ring === 1 ? 232 : 200, ratio)), cb = Math.round(_lerp(94, ring === 1 ? 255 : 144, ratio));
        ctx.strokeStyle = 'rgba(' + cr + ',' + cg + ',' + cb + ',' + (ring === 0 ? .82 : .38) + ')'; ctx.lineWidth = ring === 0 ? 2.4 : 1.1; ctx.stroke();
      }
      var nSparks = Math.round(12 + ratio * 24);
      for (var sp = 0; sp < nSparks; sp++) {
        var sa = sp / nSparks * _TAU + now * .25 * (sp % 2 ? 1 : -1), sr = hR + 5 + Math.sin(now * 2 + sp) * 8;
        ctx.fillStyle = ratio > .35 ? 'rgba(229,200,144,.75)' : 'rgba(244,63,94,.8)';
        ctx.beginPath(); ctx.arc(cx + Math.cos(sa) * sr, cy + Math.sin(sa) * sr, 2, 0, _TAU); ctx.fill();
      }
    }
    items.forEach(function(el){ el.addEventListener('click', function(){ toggle(Number(el.dataset.i)); }); });
    _scenes[8] = {
      tick: draw,
      key: function(e){ if (e.key >= '1' && e.key <= '4') { toggle(Number(e.key) - 1); return true; } return false; },
      enter: function(){ updateUI(); },
      reset: function(){ state = [false, false, false, false]; cur = target = 100; updateUI(); }
    };
    updateUI();
  })();

  /* --------------------------- 10 必修课（动态三棱镜） --------------------------- */
  (function(){
    var s = slides[9], qsWrap = document.getElementById('s10Qs'), qs = _qa('.s10-q', s);
    var cv = document.getElementById('s10PrismCv'), ctx = cv.getContext('2d');
    cv.width = 650; cv.height = 490;
    var focused = -1;
    function focus(k){
      focused = k;
      qs.forEach(function(x, i){ var on = i === k; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      if (qsWrap) qsWrap.classList.toggle('is-focusing', k >= 0);
    }
    qs.forEach(function(q, k){
      q.addEventListener('click', function(e){ e.stopPropagation(); focus(focused === k ? -1 : k); });
    });
    s.addEventListener('click', function(){ if (focused >= 0) focus(-1); });
    var dust = [];
    for (var i = 0; i < 70; i++) dust.push({ x: _rand(0, 650), y: _rand(40, 460), vx: _rand(-6, 6), vy: _rand(-9, 9), s: _rand(.5, 1.5), blue: Math.random() < .55 });
    function drawPrism(now, dt){
      var w = 650, h = 490, cx = 310, cy = 248, rot = Math.sin(now * .35) * .095;
      ctx.clearRect(0, 0, w, h);
      var halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, 260);
      halo.addColorStop(0, 'rgba(42,130,170,.09)'); halo.addColorStop(.55, 'rgba(181,127,61,.04)'); halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, 260, 0, _TAU); ctx.fill();
      var beam = ctx.createLinearGradient(0, cy, cx - 80, cy);
      beam.addColorStop(0, 'rgba(45,99,125,0)'); beam.addColorStop(.55, 'rgba(45,99,125,.32)'); beam.addColorStop(1, 'rgba(29,78,216,.9)');
      ctx.save();
      ctx.strokeStyle = 'rgba(45,99,125,.12)'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(cx - 80, cy); ctx.stroke();
      ctx.strokeStyle = beam; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(cx - 80, cy); ctx.stroke();
      ctx.restore();
      ctx.save(); ctx.translate(cx, cy + 150); ctx.scale(1, .28);
      var sh = ctx.createRadialGradient(0, 0, 0, 0, 0, 175);
      sh.addColorStop(0, 'rgba(23,19,12,.16)'); sh.addColorStop(1, 'rgba(23,19,12,0)');
      ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(0, 0, 175, 0, _TAU); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
      var glass = ctx.createLinearGradient(-145, 130, 145, -145);
      glass.addColorStop(0, 'rgba(255,255,255,.86)'); glass.addColorStop(.45, 'rgba(186,222,238,.52)'); glass.addColorStop(1, 'rgba(45,112,150,.14)');
      ctx.beginPath(); ctx.moveTo(0, -148); ctx.lineTo(148, 128); ctx.lineTo(-148, 128); ctx.closePath();
      ctx.fillStyle = glass; ctx.fill(); ctx.strokeStyle = 'rgba(45,99,125,.78)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -148); ctx.lineTo(148, 128); ctx.lineTo(0, 128); ctx.closePath();
      ctx.fillStyle = 'rgba(45,99,125,.10)'; ctx.fill(); ctx.strokeStyle = 'rgba(45,99,125,.28)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.88)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0, -148); ctx.lineTo(-148, 128); ctx.stroke();
      var rays = [{ t: .22, a: -.32, c: [0,168,200] }, { t: .43, a: -.10, c: [16,148,128] }, { t: .64, a: .11, c: [176,138,74] }, { t: .84, a: .31, c: [119,101,182] }];
      for (var r = 0; r < rays.length; r++) {
        var ray = rays[r], ox = 148 * ray.t, oy = -148 + 276 * ray.t, ex = ox + Math.cos(ray.a) * 235, ey = oy + Math.sin(ray.a) * 235;
        var col = ray.c;
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(-78, 0); ctx.lineTo(ox, oy); ctx.stroke();
        var g = ctx.createLinearGradient(ox, oy, ex, ey);
        g.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',1)');
        g.addColorStop(.55, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',.52)');
        g.addColorStop(1, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0)');
        ctx.strokeStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',.16)'; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = g; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.fillStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',.85)'; ctx.beginPath(); ctx.arc(ox, oy, 2.2, 0, _TAU); ctx.fill();
      }
      ctx.restore();
      var fl = ctx.createRadialGradient(cx - 80, cy, 0, cx - 80, cy, 32);
      fl.addColorStop(0, 'rgba(255,255,255,.88)'); fl.addColorStop(.3, 'rgba(56,232,255,.32)'); fl.addColorStop(1, 'rgba(45,99,125,0)');
      ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(cx - 80, cy, 32, 0, _TAU); ctx.fill();
      for (var d = 0; d < dust.length; d++) {
        var pt = dust[d]; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
        if (pt.x < 0 || pt.x > w) pt.vx *= -1; if (pt.y < 20 || pt.y > h - 20) pt.vy *= -1;
        ctx.fillStyle = pt.blue ? 'rgba(29,78,216,' + (.12 + .18 * Math.abs(Math.sin(now * 1.4 + pt.x))).toFixed(3) + ')' : 'rgba(181,127,61,' + (.12 + .18 * Math.abs(Math.sin(now * 1.2 + pt.y))).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.s, 0, _TAU); ctx.fill();
      }
    }
    _scenes[9] = { tick: drawPrism, reset: function(){ focus(-1); }, exit: function(){ if (focused >= 0) focus(-1); } };
  })();

  /* --------------------------- 11 人文底色（极光流场） --------------------------- */
  (function(){
    var s = slides[10]; var svg = document.getElementById('s11Radar'); var toggle = document.getElementById('s11Toggle');
    var cv = document.getElementById('s11Fluid'), ctx = cv.getContext('2d'); cv.width = 1920; cv.height = 1080;
    var warm = false;
    var parts = [];
    for (var i = 0; i < 150; i++) parts.push({ x: _rand(0, 1920), y: _rand(0, 1080), trail: [], hue: Math.random() < .5 ? 0 : 1 });
    var ns = 'http://www.w3.org/2000/svg'; var cx = 150, cy = 118, R = 82; var labels = ['算力', '记忆', '情感', '审美', '担当'];
    var ai = [.95, .9, .18, .24, .12], hu = [.28, .34, .9, .95, .98];
    function pos(i, v){ var a = -Math.PI / 2 + i * Math.PI * 2 / 5; return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v]; }
    if (svg) {
      svg.innerHTML = '';
      [.25, .5, .75, 1].forEach(function(f){ var p = document.createElementNS(ns, 'polygon'); p.setAttribute('points', labels.map(function(_, i){ var q = pos(i, f); return q[0] + ',' + q[1]; }).join(' ')); p.setAttribute('class', 'g'); svg.appendChild(p); });
      labels.forEach(function(label, i){ var e = pos(i, 1); var l = document.createElementNS(ns, 'line'); l.setAttribute('x1', cx); l.setAttribute('y1', cy); l.setAttribute('x2', e[0]); l.setAttribute('y2', e[1]); l.setAttribute('class', 'a'); svg.appendChild(l); var t = document.createElementNS(ns, 'text'); var q = pos(i, 1.23); t.setAttribute('x', q[0]); t.setAttribute('y', q[1] + 4); t.setAttribute('text-anchor', 'middle'); t.setAttribute('class', 'lbl'); t.textContent = label; svg.appendChild(t); });
      var p1 = document.createElementNS(ns, 'polygon'); p1.setAttribute('points', labels.map(function(_, i){ var q = pos(i, ai[i]); return q[0] + ',' + q[1]; }).join(' ')); p1.setAttribute('class', 'pai'); svg.appendChild(p1);
      var p2 = document.createElementNS(ns, 'polygon'); p2.setAttribute('points', labels.map(function(_, i){ var q = pos(i, hu[i]); return q[0] + ',' + q[1]; }).join(' ')); p2.setAttribute('class', 'phu'); svg.appendChild(p2);
    }
    function setWarm(w){ warm = w; toggle.setAttribute('aria-checked', w ? 'true' : 'false'); s.classList.toggle('is-warm', w); }
    toggle.addEventListener('click', function(){ setWarm(!warm); });
    function drawFluid(now, dt){
      ctx.clearRect(0, 0, 1920, 1080); ctx.lineCap = 'round'; ctx.lineWidth = warm ? 1.55 : 1.05;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.x += (Math.sin(p.y * 0.008 + now * .35) * 26 + Math.cos(p.x * 0.01) * 10) * dt;
        p.y += (Math.cos(p.x * 0.008 - now * .3) * 22 + Math.sin(p.y * 0.012) * 8) * dt;
        var wrapped = false;
        if (p.x < 0) { p.x = 1920; wrapped = true; } else if (p.x > 1920) { p.x = 0; wrapped = true; }
        if (p.y < 0) { p.y = 1080; wrapped = true; } else if (p.y > 1080) { p.y = 0; wrapped = true; }
        if (wrapped) p.trail.length = 0;
        p.trail.push({ x: p.x, y: p.y }); if (p.trail.length > 10) p.trail.shift();
      }
      function strokeBucket(col, mh){
        ctx.strokeStyle = col; ctx.beginPath();
        for (var j = 0; j < parts.length; j++) {
          var pj = parts[j]; if (mh !== null && pj.hue !== mh) continue;
          var tr = pj.trail; if (tr.length < 2) continue;
          ctx.moveTo(tr[0].x, tr[0].y);
          for (var k = 1; k < tr.length; k++) {
            var dx = tr[k].x - tr[k - 1].x, dy = tr[k].y - tr[k - 1].y;
            if (dx * dx + dy * dy > 6400) ctx.moveTo(tr[k].x, tr[k].y); else ctx.lineTo(tr[k].x, tr[k].y);
          }
        }
        ctx.stroke();
      }
      if (warm) { strokeBucket('rgba(56,232,255,0.28)', 0); strokeBucket('rgba(229,200,144,0.28)', 1); }
      else { strokeBucket('rgba(190,205,225,0.16)', null); }
    }
    _scenes[10] = { tick: drawFluid, reset: function(){ setWarm(false); } };
  })();

  /* --------------------------- 12 我眼里的哲学（晨光微尘） --------------------------- */
  (function(){
    var s = slides[11]; var tabs = _qa('.s12-tab', s); var plain = document.getElementById('spPlain'), phil = document.getElementById('spPhil');
    var cv = document.getElementById('s12Canvas'), ctx = cv.getContext('2d'); cv.width = 1920; cv.height = 1080;
    var LENSES = [
      { pTag: '陷入焦虑', pTitle: '困局一 · 怕被 AI 替代的焦虑', pBody: '拼命学一百个新工具，生怕明天就被淘汰，越追越慌。', pFoot: '死胡同：用更快的速度追赶永远在迭代的工具表层。', hTag: '第一副眼镜 · 清醒', hTitle: '提出真问题与把控前提的能力不会过时', hBody: '<b>工具永远迭代，提出真问题与把控前提的能力不会过时</b>——先问“这件事值不值得做”，再问“用什么 AI 做”。', hFoot: '破局点：从工具焦虑抽身，守住定义问题与价值判断的主动权。' },
      { pTag: '短期内耗', pTitle: '困局二 · 行业内卷与项目翻车', pBody: '盯死一个季度的 KPI 起伏，赢了狂喜、输了自我怀疑与内耗。', pFoot: '死胡同：把局部波动当成终局，失去穿越周期的视野。', hTag: '第二副眼镜 · 格局', hTitle: '用联系、演化与矛盾观穿透周期', hBody: '<b>用自然辩证法的联系、演化与矛盾观穿透周期</b>——没有永恒护城河，也没有绝对死局，危机往往是下一次量变质变的起点。', hFoot: '破局点：在低谷看清结构演化，在顺境留出转弯余量。' },
      { pTag: '意义空转', pTitle: '困局三 · 效率拉满后的空虚感', pBody: '把所有时间塞满产出和报表，用永不停歇的忙碌证明自己有用。', pFoot: '死胡同：人活成了更高配的算力插件，却不知道奔跑的方向。', hTag: '第三副眼镜 · 定力', hTitle: '守住算力替代不了的“人味”', hBody: '<b>守住算力替代不了的“人味”</b>——对家人的陪伴、对团队的担当、对世界的好奇，才是决定人生走向的锚。', hFoot: '破局点：分清哪些可以外包给机器，哪些必须用肉身亲自去爱与承担。' }
    ];
    var motes = [];
    for (var i = 0; i < 90; i++) motes.push({ x: _rand(0, 1920), y: _rand(0, 1080), vx: _rand(-6, 12), vy: _rand(-9, -2), r: _rand(1.1, 3.4), ph: _rand(0, _TAU), warm: Math.random() < .78 });
    var cur = 0, swTimer = 0;
    function render(idx){
      var d = LENSES[idx];
      document.getElementById('spPlainTag').textContent = d.pTag; document.getElementById('spPlainTitle').textContent = d.pTitle; document.getElementById('spPlainBody').textContent = d.pBody; document.getElementById('spPlainFoot').textContent = d.pFoot;
      document.getElementById('spPhilTag').textContent = d.hTag; document.getElementById('spPhilTitle').textContent = d.hTitle; document.getElementById('spPhilBody').innerHTML = d.hBody; document.getElementById('spPhilFoot').textContent = d.hFoot;
    }
    function setLens(idx, instant){
      idx = _clamp(idx, 0, 2);
      tabs.forEach(function(b, i){ var on = i === idx; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      if (instant || idx === cur) { cur = idx; render(idx); return; }
      cur = idx; clearTimeout(swTimer); plain.classList.add('is-switching'); phil.classList.add('is-switching');
      swTimer = setTimeout(function(){ render(idx); plain.classList.remove('is-switching'); phil.classList.remove('is-switching'); }, 150);
    }
    function drawSun(now, dt){
      ctx.clearRect(0, 0, 1920, 1080);
      var beam = ctx.createRadialGradient(1620, 120, 40, 1460, 260, 1180);
      beam.addColorStop(0, 'rgba(232,184,96,0.16)'); beam.addColorStop(0.45, 'rgba(200,138,46,0.06)'); beam.addColorStop(1, 'rgba(250,246,240,0)');
      ctx.fillStyle = beam; ctx.fillRect(0, 0, 1920, 1080);
      for (var k = 0; k < 2; k++) {
        ctx.beginPath();
        for (var x = 0; x <= 1920; x += 24) {
          var y = (k === 0 ? 230 : 860) + Math.sin(x * 0.0028 + now * (0.28 + k * 0.08) + k * 2.1) * 34 + Math.cos(x * 0.0014 - now * 0.16) * 18;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = k === 0 ? 'rgba(200,138,46,0.22)' : 'rgba(200,138,46,0.14)'; ctx.lineWidth = k === 0 ? 1.2 : 1; ctx.stroke();
      }
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i]; m.x += (m.vx + Math.sin(now * 0.6 + m.ph) * 5) * dt; m.y += m.vy * dt;
        if (m.y < -12) { m.y = 1092; m.x = _rand(0, 1920); } if (m.x > 1932) m.x = -12; if (m.x < -12) m.x = 1932;
        var a = 0.16 + 0.34 * (0.5 + 0.5 * Math.sin(now * 1.4 + m.ph));
        ctx.fillStyle = m.warm ? 'rgba(200,138,46,' + a.toFixed(3) + ')' : 'rgba(235,196,120,' + (a * 0.85).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, _TAU); ctx.fill();
      }
    }
    tabs.forEach(function(b){ b.addEventListener('click', function(){ setLens(Number(b.dataset.lens)); }); });
    setLens(0, true);
    _scenes[11] = {
      tick: drawSun,
      setLens: setLens,
      key: function(e){ if (e.key >= '1' && e.key <= '3') { setLens(Number(e.key) - 1); return true; } return false; },
      reset: function(){ clearTimeout(swTimer); plain.classList.remove('is-switching'); phil.classList.remove('is-switching'); setLens(0, true); }
    };
  })();

  /* --------------------------- 14 终章 --------------------------- */
  (function(){
    var cv = document.getElementById('s14Canvas'); var ctx = cv.getContext('2d'); cv.width = 1920; cv.height = 1080;
    var drawer = document.getElementById('s14Drawer'), scrim = document.getElementById('s14Scrim'), refBtn = document.getElementById('s14RefBtn'), closeBtn = document.getElementById('s14Close');
    var parts = []; for (var i = 0; i < 360; i++) parts.push({ ang: i * 2.399963, target: 58 + Math.sqrt(i) * 18.4, r: 200, gold: i % 3 !== 0, s: 1 + Math.random() * 1.8, ph: Math.random() * 6.28 });
    var t0 = performance.now() / 1000;
    function drawDots(now){
      ctx.clearRect(0, 0, 1920, 1080); var cx = 960, cy = 485; var conv = _clamp((now - t0) / 2.4, 0, 1), ease = conv * conv * (3 - 2 * conv);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i]; p.r = p.r + (p.target - p.r) * (ease * .3 + .01); var a = p.ang + now * .025;
        var x = cx + Math.cos(a) * p.r, y = cy + Math.sin(a) * p.r * .62; var tw = .42 + .48 * Math.sin(now * 1.6 + p.ph);
        ctx.fillStyle = p.gold ? 'rgba(229,200,144,' + (tw * (.45 + ease * .55)).toFixed(3) + ')' : 'rgba(56,232,255,' + (tw * .65 * (.45 + ease * .55)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x, y, p.s, 0, _TAU); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(229,200,144,' + (.06 + ease * .15).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, 465, 465 * .62, 0, 0, _TAU); ctx.stroke();
    }
    function setDrawer(open){
      drawer.classList.toggle('is-open', open); scrim.classList.toggle('is-open', open); drawer.setAttribute('aria-hidden', open ? 'false' : 'true'); refBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) closeBtn.focus();
    }
    refBtn.addEventListener('click', function(){ setDrawer(true); });
    closeBtn.addEventListener('click', function(){ setDrawer(false); refBtn.focus(); });
    scrim.addEventListener('click', function(){ setDrawer(false); });
    _scenes[13] = { tick: drawDots, enter: function(){ t0 = performance.now() / 1000; for (var i = 0; i < parts.length; i++) parts[i].r = parts[i].target * 1.6; drawDots(t0); }, closeDrawer: function(){ setDrawer(false); }, reset: function(){ setDrawer(false); } };
  })();

  /* --------------------------- cursor glass sheen --------------------------- */
  (function(){
    var sel = '.s03-sample, .s04-left, .s05-preview, .s06-card, .s07-copy, .s08-opt, .s11-col, .sp-card, .ov-item';
    _qa(sel).forEach(function(el){
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      if (el.querySelector(':scope > .glass-sheen')) return;
      el.classList.add('has-sheen');
      var sh = document.createElement('span'); sh.className = 'glass-sheen'; sh.setAttribute('aria-hidden', 'true');
      el.insertBefore(sh, el.firstChild);
      el.addEventListener('pointermove', function(e){
        var r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', function(){
        el.style.setProperty('--mx', '50%'); el.style.setProperty('--my', '50%');
      });
    });
  })();

  /* --------------------------- initialisation --------------------------- */
  var _lastT = performance.now();
  function _deckLoop(now){
    var dt = Math.min((now - _lastT) / 1000, .05); _lastT = now;
    if (!_ovOpen && !reduceMotion()) {
      var sc = _scenes[current];
      if (sc && sc.tick) sc.tick(now / 1000, dt);
    }
    _drawLaser(now);
    requestAnimationFrame(_deckLoop);
  }
  activate(0);
  requestAnimationFrame(_deckLoop);
