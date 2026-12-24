
  /* ==================================================================
     V5 FULL DECK · scenes, navigation, overview
     ================================================================== */
  var _qa = function(sel, root){ return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var _clamp = function(v, a, b){ return Math.min(b, Math.max(a, v)); };
  var _scenes = {};
  var _ovOpen = false, _ovBuilt = false;
  var _pageNow = document.getElementById('pageNow');
  var _progressBar = document.getElementById('progressBar');
  var _deckPrev = document.getElementById('deckPrev');
  var _deckNext = document.getElementById('deckNext');
  var _deckOvBtn = document.getElementById('deckOvBtn');
  var _overview = document.getElementById('deckOverview');
  var _ovTitles = ['当 AI 接管答案，我们还需要哲学吗？','三个怪象：越省时越忙碌？','图灵盲测：人的独特性还剩什么？','一般智力：全人类的集体大脑','自然辩证法的两条规律','黑箱找茬：相关性不等于因果','科学与哲学：敢质疑常识','MBA 道德驾驶舱','独立思考：用 AI，还是被 AI 驯化？','哲学是企业管理者的必修课','科学的人文底色：孟建伟的两点启发','我眼里的“哲学”是什么？','人机融合智慧','致敬思想，永葆好奇'];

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
  function _go(i){
    i = _clamp(i, 0, slides.length - 1);
    if (i === current || busy) return;
    if (current === 0 && i === 1) { goFuse(); return; }
    if (current === 1 && i === 0) { backToCover(); return; }
    activate(i);
  }
  function _stepNext(){ if (_ovOpen) return; if (current < slides.length - 1) _go(current + 1); }
  function _stepPrev(){ if (_ovOpen) return; if (current > 0) _go(current - 1); }
  if (_deckPrev) _deckPrev.addEventListener('click', _stepPrev);
  if (_deckNext) _deckNext.addEventListener('click', _stepNext);
  if (_deckOvBtn) _deckOvBtn.addEventListener('click', function(){ _setOverview(!_ovOpen); });
  if (_overview) _overview.addEventListener('click', function(e){ if (e.target === _overview) _setOverview(false); });

  function afterActivate(i){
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
    if (_ovOpen) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); _stepNext(); return; }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); _stepPrev(); return; }
    if (e.key === 'Home') { e.preventDefault(); _go(0); return; }
    if (e.key === 'End') { e.preventDefault(); _go(slides.length - 1); return; }
    if (e.key === ' ') {
      if (t && t.closest && t.closest('button,a,[role="button"],[role="switch"]')) return;
      e.preventDefault(); _stepNext(); return;
    }
    var sc = _scenes[current];
    if (sc && sc.key && sc.key(e)) e.preventDefault();
  });

  /* --------------------------- 02 三个怪象 --------------------------- */
  (function(){
    var s = slides[1]; var rows = _qa('.s02-row', s); var tag = document.getElementById('s02DialTag');
    var labels = ['工具与效率','真假与边界','焦虑与主体'];
    function focus(i){
      rows.forEach(function(r){ var on = Number(r.dataset.idx) === i; r.classList.toggle('is-on', on); r.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      if (tag) tag.textContent = labels[i];
    }
    rows.forEach(function(r){ r.addEventListener('click', function(){ focus(Number(r.dataset.idx)); }); r.addEventListener('mouseenter', function(){ focus(Number(r.dataset.idx)); }); });
    focus(0);
    _scenes[1] = { focus: focus };
  })();

  /* --------------------------- 03 图灵盲测 --------------------------- */
  (function(){
    var s = slides[2]; var rounds = _qa('.s03-round', s); var samples = _qa('.s03-sample', s);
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
    rounds.forEach(function(b){ b.addEventListener('click', function(){ setRound(Number(b.dataset.round)); }); });
    voteBtns.forEach(function(b){ b.addEventListener('click', function(){ castVote(b.dataset.k); }); });
    revealBtn.addEventListener('click', reveal);
    resetBtn.addEventListener('click', function(){ setRound(round); });
    timerBtn.addEventListener('click', function(){ if (revealed) return; tLeft = 10; tRunning = true; renderTimer(); });
    setRound(0);
    _scenes[2] = {
      tick: function(now, dt){
        if (!tRunning || tLeft <= 0) return;
        tLeft = Math.max(0, tLeft - dt);
        renderTimer();
        if (tLeft <= 0) tRunning = false;
      },
      key: function(e){
        if (e.key === 'a' || e.key === 'A') { castVote('A'); return true; }
        if (e.key === 'b' || e.key === 'B') { castVote('B'); return true; }
        return false;
      }
    };
  })();

  /* --------------------------- 04 集体大脑 --------------------------- */
  (function(){
    var s = slides[3]; var cv = document.getElementById('s04Flow'); var ctx = cv.getContext('2d');
    cv.width = 1920; cv.height = 1080;
    var fire = document.getElementById('s04Fire'); var mult = document.getElementById('s04Mult');
    var active = false, progress = 0; var parts = [];
    for (var i = 0; i < 110; i++) { parts.push({ sx: Math.random() < .5 ? Math.random() * 760 : 1200 + Math.random() * 700, sy: 180 + Math.random() * 740, d: Math.random(), sp: .28 + Math.random() * .38, a: Math.random() * Math.PI * 2, r: 1.2 + Math.random() * 2.2, g: Math.random() < .45 }); }
    function draw(now, dt){
      ctx.clearRect(0, 0, 1920, 1080);
      if (!active) return;
      if (progress < 1) progress = Math.min(1, progress + dt * .42);
      var eased = 1 - Math.pow(1 - progress, 3);
      mult.innerHTML = Math.round(1 + eased * 9) + '×<small>生产力跃迁</small>';
      var cx = 960, cy = 520;
      for (var k = 0; k < parts.length; k++) {
        var p = parts[k]; var phase = (progress * p.sp + p.d) % 1;
        var x = p.sx + (cx - p.sx) * Math.pow(phase, 1.7); var y = p.sy + (cy - p.sy) * Math.pow(phase, 1.7);
        var ang = phase * 3.6 + p.a;
        var xx = x + Math.cos(ang) * 70 * phase; var yy = y + Math.sin(ang) * 60 * phase;
        var alpha = Math.max(0, 1 - phase) * .62;
        ctx.fillStyle = p.g ? 'rgba(181,127,61,' + alpha.toFixed(3) + ')' : 'rgba(37,126,158,' + alpha.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(xx, yy, p.r * (1 - phase * .5), 0, Math.PI * 2); ctx.fill();
      }
      if (progress >= 1) {
        var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 230);
        g.addColorStop(0, 'rgba(65,161,191,.08)'); g.addColorStop(1, 'rgba(65,161,191,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 230, 0, Math.PI * 2); ctx.fill();
      }
    }
    fire.addEventListener('click', function(){
      if (active) return; active = true; progress = 0; fire.setAttribute('aria-pressed', 'true'); fire.textContent = '一般智力已接入';
    });
    _scenes[3] = { tick: draw, reset: function(){ active = false; progress = 0; fire.setAttribute('aria-pressed', 'false'); fire.textContent = '激活一般智力'; mult.innerHTML = '1×<small>生产力跃迁</small>'; ctx.clearRect(0,0,1920,1080); } };
  })();

  /* --------------------------- 05 两条规律 --------------------------- */
  (function(){
    var s = slides[4]; var tabs = _qa('.s05-tab', s); var panels = _qa('.s05-panel', s);
    var tab = 1, p = .12, temp = .7, zone = 1;
    var range = document.getElementById('s05Range'), val = document.getElementById('s05Val');
    var curve = document.getElementById('s05Curve'), dot = document.getElementById('s05Dot');
    var stages = _qa('.s05-stage', s);
    var tempRange = document.getElementById('s05Temp'), tempVal = document.getElementById('s05TVal');
    var trefs = _qa('.s05-tref', s); var bars = document.getElementById('s05Bars');
    var typed = document.getElementById('s05Typed'); var concl = document.getElementById('s05Concl');
    var TYPED = ['本季度核心指标达成率百分百，流程合规。','本季度核心指标稳中有进，业务基本跑通；下季度重点抓质量与节奏。','本季度业绩如同极光在算力的褶皱里野蛮生长……'];
    var curveLen = 0;
    if (curve && curve.getTotalLength) { curveLen = curve.getTotalLength(); curve.style.strokeDasharray = String(curveLen); }
    var barEls = [];
    for (var i = 0; i < 8; i++) { var b = document.createElement('i'); bars.appendChild(b); barEls.push(b); }
    function setConcl(){
      if (tab === 1) concl.innerHTML = '<b>规律结论</b>量变积累触发阶段性跃迁，确定性与随机性的拉扯孕育出创造力。';
      else concl.innerHTML = '<b>规律结论</b>没有绝对精确或自由的答案：确定性与随机性在张力中共生，才孕育出创造。';
    }
    function setTab(t){
      tab = t;
      tabs.forEach(function(b){ var on = Number(b.dataset.tab) === t; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
      panels.forEach(function(pn){ pn.classList.toggle('is-on', Number(pn.dataset.panel) === t); });
      setConcl();
    }
    function setP(v){
      p = _clamp(v, 0, 1); range.value = String(Math.round(p * 100)); val.textContent = Math.round(p * 100) + '%';
      var idx = p < .28 ? 0 : (p < .7 ? 1 : (p < .86 ? 2 : 3));
      stages.forEach(function(el, k){ el.classList.toggle('is-on', k === idx); });
      if (curve && curveLen) {
        curve.style.strokeDashoffset = String(curveLen * (1 - p));
        if (dot) { try { var pt = curve.getPointAtLength(curveLen * p); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); } catch (err) {} }
      }
    }
    function updateBars(){
      var t = Math.max(.12, temp); var logits = [3.2, 2.0, .8, -.2, -1, -1.7, -2.4, -3.1];
      var ex = logits.map(function(l){ return Math.exp(l / t); }); var sum = ex.reduce(function(a, b){ return a + b; }, 0); var max = Math.max.apply(null, ex.map(function(x){ return x / sum; }));
      ex.forEach(function(x, k){ barEls[k].style.height = (6 + (x / sum) / max * 88).toFixed(1) + '%'; });
    }
    function setTemp(v, quiet){
      temp = _clamp(v, 0, 1.5); tempRange.value = String(temp); tempVal.textContent = temp.toFixed(2); updateBars();
      var z = temp < .35 ? 0 : (temp < 1.1 ? 1 : 2);
      trefs.forEach(function(el){ el.classList.toggle('is-on', Number(el.dataset.z) === z); });
      if (!quiet && z !== zone) { zone = z; typed.textContent = TYPED[z]; }
      if (quiet) zone = z;
    }
    tabs.forEach(function(b){ b.addEventListener('click', function(){ setTab(Number(b.dataset.tab)); }); });
    range.addEventListener('input', function(){ setP(Number(range.value) / 100); });
    tempRange.addEventListener('input', function(){ setTemp(Number(tempRange.value)); });
    stages.forEach(function(el, k){ el.addEventListener('click', function(){ setP([.14, .5, .78, .94][k]); }); });
    setTab(1); setP(.12); setTemp(.7, true);
    _scenes[4] = { setTab: setTab, setP: setP, setTemp: setTemp };
  })();

  /* --------------------------- 06 黑箱找茬 --------------------------- */
  (function(){
    var s = slides[5]; var grid = document.getElementById('s06Grid'); var loupe = document.getElementById('s06Loupe'); var lg = document.getElementById('s06LoupeGrid');
    var cards = _qa('.s06-card', grid); var heat = document.getElementById('s06Heat'); var guess = document.getElementById('s06Guess');
    var guessNum = guess.querySelector('.num'); var take = document.getElementById('s06Take');
    var revealed = false, tLeft = 15, tRunning = false;
    var html = '';
    for (var i = 0; i < 72; i++) { var v = (Math.sin(i * 12.9898 + 4.1414) * 43758.5453); v = v - Math.floor(v); var num = (v * 6.2 - 3.1).toFixed(4); html += '<span' + (v > .92 ? ' class="hot"' : '') + '>' + num + '</span>'; }
    lg.innerHTML = html;
    var TAKE0 = '<b>思考提示</b>仔细看画面：除了动物本身，还有什么最显眼的规律？悬停样本可透视黑箱浮点权重。';
    var TAKE1 = '<b>阶段结论</b>AI 靠背景里的白雪蒙对了 98.7%。没有因果推导过程的高分，经不起真实世界的突发变化。';
    function setHeat(on){
      revealed = on; s.classList.toggle('is-revealed', on); heat.setAttribute('aria-pressed', on ? 'true' : 'false'); heat.textContent = on ? '收起热力图' : '揭晓识别热力图'; take.innerHTML = on ? TAKE1 : TAKE0;
    }
    heat.addEventListener('click', function(){ setHeat(!revealed); });
    guess.addEventListener('click', function(){ tLeft = 15; tRunning = true; guessNum.textContent = '15s'; });
    cards.forEach(function(card){
      card.addEventListener('pointermove', function(e){
        var r = grid.getBoundingClientRect();
        var k = r.width / 1188;
        var x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / (r.height / 650);
        loupe.classList.add('is-on'); loupe.style.left = (640 - 108 + x) + 'px'; loupe.style.top = (222 - 108 + y) + 'px';
      });
      card.addEventListener('pointerleave', function(){ loupe.classList.remove('is-on'); });
    });
    _scenes[5] = {
      tick: function(now, dt){ if (!tRunning || tLeft <= 0) return; tLeft = Math.max(0, tLeft - dt); guessNum.textContent = Math.ceil(tLeft) + 's'; if (tLeft <= 0) tRunning = false; },
      reset: function(){ setHeat(false); tRunning = false; tLeft = 15; guessNum.textContent = '15s'; loupe.classList.remove('is-on'); }
    };
  })();

  /* --------------------------- 07 科学与哲学 --------------------------- */
  (function(){
    var s = slides[6]; var cv = document.getElementById('s07Canvas'); var ctx = cv.getContext('2d'); cv.width = 1920; cv.height = 1080;
    var mode = 'newton', mouse = { x: 1350, y: 570 };
    var COLS = 36, ROWS = 19, pts = [];
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) pts.push({ x: 340 + c * 45, y: 48 + r * 55 });
    var nodes = [], links = []; var seed = 117;
    function rnd(){ seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var i = 0; i < 130; i++) nodes.push({ x: 560 + rnd() * 1300, y: 65 + rnd() * 940, r: .9 + rnd() * 2.1, gold: rnd() < .12, ph: rnd() * 6.28 });
    for (var i = 0; i < nodes.length; i++) for (var j = i + 1; j < nodes.length; j++) { var dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y; if (Math.hypot(dx, dy) < 152) links.push([i, j]); }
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
    s.addEventListener('pointermove', function(e){ var x = (e.clientX - ox) / scale, y = (e.clientY - oy) / scale; mouse.x = x; mouse.y = y; });
    _qa('.s07-mode', s).forEach(function(b){ b.addEventListener('click', function(){ setMode(b.dataset.mode); }); });
    function draw(now){
      ctx.clearRect(0, 0, 1920, 1080);
      if (mode === 'ai') {
        for (var k = 0; k < links.length; k += 1) {
          var a = nodes[links[k][0]], b = nodes[links[k][1]]; var ax = a.x + Math.sin(now * .8 + a.ph) * 4, ay = a.y + Math.cos(now * .7 + a.ph) * 4, bx = b.x + Math.sin(now * .8 + b.ph) * 4, by = b.y + Math.cos(now * .7 + b.ph) * 4;
          ctx.strokeStyle = (k % 3 === 0) ? 'rgba(139,104,48,' + (0.16 + .08 * Math.sin(now + k)) + ')' : 'rgba(32,92,138,' + (0.11 + .05 * Math.sin(now * 1.1 + k)) + ')';
          ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        }
        for (var k = 0; k < nodes.length; k++) { var n = nodes[k]; var tw = .55 + .45 * Math.sin(now * 1.4 + n.ph); ctx.fillStyle = n.gold ? 'rgba(151,108,43,' + (.55 + tw * .35) + ')' : 'rgba(23,102,146,' + (.45 + tw * .35) + ')'; ctx.beginPath(); ctx.arc(n.x + Math.sin(now * .8 + n.ph) * 4, n.y + Math.cos(now * .7 + n.ph) * 4, n.r * (.8 + tw * .6), 0, 6.283); ctx.fill(); }
        ctx.strokeStyle = 'rgba(29,95,140,.23)';
        for (var z = 0; z < 3; z++) { ctx.beginPath(); ctx.ellipse(1360, 510, 360 + z * 110, (360 + z * 110) * .58, 0, 0, 6.283); ctx.stroke(); }
        return;
      }
      var warp = mode === 'rel';
      // rows
      for (var r = 0; r < ROWS; r++) {
        ctx.beginPath();
        for (var c = 0; c < COLS; c++) {
          var p = pts[r * COLS + c]; var x = p.x, y = p.y;
          if (warp) { var dx = x - mouse.x, dy = y - mouse.y, d2 = dx * dx + dy * dy, g = Math.exp(-d2 / 21000); x += dx * .18 * g; y += dy * .18 * g + 75 * g * Math.cos(now * .8) ; }
          else { y += Math.sin(x * .013 + now * .45) * 3.1; }
          if (c === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(32,95,138,' + (warp ? .19 : .15) + ')'; ctx.lineWidth = 1.1; ctx.stroke();
      }
      for (var c = 0; c < COLS; c++) {
        ctx.beginPath();
        for (var r = 0; r < ROWS; r++) { var p = pts[r * COLS + c]; var x = p.x, y = p.y; if (warp) { var dx = x - mouse.x, dy = y - mouse.y, d2 = dx * dx + dy * dy, g = Math.exp(-d2 / 21000); x += dx * .18 * g; y += dy * .18 * g + 75 * g * Math.cos(now * .8); } else y += Math.sin(x * .013 + now * .45) * 3.1; if (r === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.strokeStyle = 'rgba(32,95,138,' + (warp ? .19 : .15) + ')'; ctx.lineWidth = 1.1; ctx.stroke();
      }
      if (warp) {
        var g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 340); g.addColorStop(0, 'rgba(160,112,48,.13)'); g.addColorStop(1, 'rgba(160,112,48,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 340, 0, 6.283); ctx.fill();
        ctx.strokeStyle = 'rgba(154,108,44,.22)';
        [42, 82, 124].forEach(function(rr){ ctx.beginPath(); ctx.ellipse(mouse.x, mouse.y, rr, rr * .6, 0, 0, 6.283); ctx.stroke(); });
      }
    }
    setMode('newton');
    _scenes[6] = { tick: function(now){ draw(now); }, enter: function(){ draw(performance.now() / 1000); } };
  })();

  /* --------------------------- 08 道德驾驶舱 --------------------------- */
  (function(){
    var s = slides[7]; var stage = document.getElementById('s08Stage'); var metrics = _qa('.s08-metric', s);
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
      done = true; stage.classList.add('is-done'); take.innerHTML = TAKE1;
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
    function reset(){
      clearTimeout(stepTimer); values.profit = values.trust = values.freedom = 50; level = 0; locked = false; done = false; stage.classList.remove('is-done'); take.innerHTML = TAKE0;
      _qa('.s08-delta', s).forEach(function(el){ if (el.parentNode) el.parentNode.removeChild(el); });
      renderBars(); setLevel(0);
    }
    opts.forEach(function(o){ o.addEventListener('click', function(){ choose(o.dataset.opt); }); });
    document.getElementById('s08Again').addEventListener('click', reset);
    buildRadar(); renderBars(); setLevel(0);
    _scenes[7] = { reset: reset };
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
      pct.textContent = Math.round(cur) + '%';
    }
    function toggle(i){ state[i] = !state[i]; updateUI(); if (reduceMotion()) draw(0, 0); }
    function draw(now, dt){
      cur += (target - cur) * Math.min(1, dt * 6.5); if (Math.abs(target - cur) < .15) cur = target; pct.textContent = Math.round(cur) + '%';
      var ratio = _clamp((cur - 20) / 80, 0, 1), erode = 1 - ratio;
      ctx.clearRect(0, 0, W, H); var cx = W / 2, cy = 282; var hR = 84 + ratio * 132 + Math.sin(now * 2.1) * (3 + ratio * 5);
      var cell = 28;
      for (var gy = 20; gy < H - 110; gy += cell) for (var gx = 20; gx < W - 20; gx += cell) {
        var d = Math.hypot(gx - cx, gy - cy); if (d < hR + 22) continue;
        var depth = _clamp((d - hR - 22) / 330, 0, 1), pulse = .5 + .5 * Math.sin(now * 2.4 + gx * .03 + gy * .02), a = (0.06 + erode * .17) * (.45 + .55 * depth);
        var hot = erode > .22 && ((Math.floor(gx / cell) + Math.floor(gy / cell)) % 5 === 0);
        ctx.fillStyle = hot ? 'rgba(244,63,94,' + (a * (0.7 + pulse * .5)).toFixed(3) + ')' : 'rgba(150,166,188,' + (a * .7).toFixed(3) + ')';
        var sz = cell - 6; ctx.fillRect(gx - sz / 2, gy - sz / 2, sz, sz);
      }
      var glow = ctx.createRadialGradient(cx, cy, hR * .2, cx, cy, hR * 1.7);
      glow.addColorStop(0, ratio > .45 ? 'rgba(229,200,144,' + (0.13 * ratio).toFixed(3) + ')' : 'rgba(244,63,94,' + (0.14 + erode * .11).toFixed(3) + ')');
      glow.addColorStop(.58, ratio > .45 ? 'rgba(56,232,255,.07)' : 'rgba(229,200,144,.04)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, hR * 1.7, 0, 6.283); ctx.fill();
      for (var ring = 0; ring < 3; ring++) {
        ctx.beginPath(); var segs = 96; var rBase = hR - ring * 12;
        for (var i = 0; i <= segs; i++) { var a = i / segs * 6.283; var wob = Math.sin(a * 4 + now * (1.3 + ring * .25) + ring) * (3 * ratio + 1.1) + Math.cos(a * 7 - now) * (1.6 * erode); var rr = rBase + wob; var xx = cx + Math.cos(a) * rr, yy = cy + Math.sin(a) * rr; if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); }
        ctx.closePath(); var cr = Math.round(244 + (ring === 1 ? 56 : 229 - 244) * ratio), cg = Math.round(63 + (ring === 1 ? 232 : 200 - 63) * ratio), cb = Math.round(94 + (ring === 1 ? 255 : 144 - 94) * ratio);
        ctx.strokeStyle = 'rgba(' + cr + ',' + cg + ',' + cb + ',' + (ring === 0 ? .82 : .38) + ')'; ctx.lineWidth = ring === 0 ? 2.3 : 1.05; ctx.stroke();
      }
      for (var i = 0; i < 30; i++) { var a = i / 30 * 6.283 + now * .25 * (i % 2 ? 1 : -1); var rr = hR + 5 + Math.sin(now * 2 + i) * 8; ctx.fillStyle = ratio > .35 ? 'rgba(229,200,144,.72)' : 'rgba(244,63,94,.75)'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 1.8, 0, 6.283); ctx.fill(); }
    }
    items.forEach(function(el){ el.addEventListener('click', function(){ toggle(Number(el.dataset.i)); }); });
    _scenes[8] = { tick: draw, key: function(e){ if (e.key >= '1' && e.key <= '4') { toggle(Number(e.key) - 1); return true; } return false; }, enter: function(){ updateUI(); } };
    updateUI();
  })();

  /* --------------------------- 10 必修课 --------------------------- */
  (function(){
    var qs = _qa('.s10-q', slides[9]);
    qs.forEach(function(q){ q.addEventListener('click', function(){ qs.forEach(function(x){ var on = x === q; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); }); }); });
  })();

  /* --------------------------- 11 人文底色 --------------------------- */
  (function(){
    var s = slides[10]; var svg = document.getElementById('s11Radar'); var toggle = document.getElementById('s11Toggle');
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
    toggle.addEventListener('click', function(){ var on = toggle.getAttribute('aria-checked') !== 'true'; toggle.setAttribute('aria-checked', on ? 'true' : 'false'); s.classList.toggle('is-warm', on); });
  })();

  /* --------------------------- 12 我眼里的哲学 --------------------------- */
  (function(){
    var s = slides[11]; var tabs = _qa('.s12-tab', s); var plain = document.getElementById('spPlain'), phil = document.getElementById('spPhil');
    var LENSES = [
      { pTag: '陷入焦虑', pTitle: '困局一 · 怕被 AI 替代的焦虑', pBody: '拼命学一百个新工具，生怕明天就被淘汰，越追越慌。', pFoot: '死胡同：用更快的速度追赶永远在迭代的工具表层。', hTag: '第一副眼镜 · 清醒', hTitle: '提出真问题与把控前提的能力不会过时', hBody: '<b>工具永远迭代，提出真问题与把控前提的能力不会过时</b>——先问“这件事值不值得做”，再问“用什么 AI 做”。', hFoot: '破局点：从工具焦虑抽身，守住定义问题与价值判断的主动权。' },
      { pTag: '短期内耗', pTitle: '困局二 · 行业内卷与项目翻车', pBody: '盯死一个季度的 KPI 起伏，赢了狂喜、输了自我怀疑与内耗。', pFoot: '死胡同：把局部波动当成终局，失去穿越周期的视野。', hTag: '第二副眼镜 · 格局', hTitle: '用联系、演化与矛盾观穿透周期', hBody: '<b>用自然辩证法的联系、演化与矛盾观穿透周期</b>——没有永恒护城河，也没有绝对死局，危机往往是下一次量变质变的起点。', hFoot: '破局点：在低谷看清结构演化，在顺境留出转弯余量。' },
      { pTag: '意义空转', pTitle: '困局三 · 效率拉满后的空虚感', pBody: '把所有时间塞满产出和报表，用永不停歇的忙碌证明自己有用。', pFoot: '死胡同：人活成了更高配的算力插件，却不知道奔跑的方向。', hTag: '第三副眼镜 · 定力', hTitle: '守住算力替代不了的“人味”', hBody: '<b>守住算力替代不了的“人味”</b>——对家人的陪伴、对团队的担当、对世界的好奇，才是决定人生走向的锚。', hFoot: '破局点：分清哪些可以外包给机器，哪些必须用肉身亲自去爱与承担。' }
    ];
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
    tabs.forEach(function(b){ b.addEventListener('click', function(){ setLens(Number(b.dataset.lens)); }); });
    setLens(0, true);
    _scenes[11] = { setLens: setLens };
  })();

  /* --------------------------- 14 终章 --------------------------- */
  (function(){
    var s = slides[13]; var cv = document.getElementById('s14Canvas'); var ctx = cv.getContext('2d'); cv.width = 1920; cv.height = 1080;
    var drawer = document.getElementById('s14Drawer'), scrim = document.getElementById('s14Scrim'), refBtn = document.getElementById('s14RefBtn'), closeBtn = document.getElementById('s14Close');
    var parts = []; for (var i = 0; i < 360; i++) parts.push({ ang: i * 2.399963, target: 58 + Math.sqrt(i) * 18.4, r: 200, gold: i % 3 !== 0, s: 1 + Math.random() * 1.8, ph: Math.random() * 6.28 });
    var t0 = performance.now() / 1000;
    function drawDots(now){
      ctx.clearRect(0, 0, 1920, 1080); var cx = 960, cy = 485; var conv = _clamp((now - t0) / 2.4, 0, 1), ease = conv * conv * (3 - 2 * conv);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i]; p.r = p.r + (p.target - p.r) * (ease * .3 + .01); var a = p.ang + now * .025;
        var x = cx + Math.cos(a) * p.r, y = cy + Math.sin(a) * p.r * .62; var tw = .42 + .48 * Math.sin(now * 1.6 + p.ph);
        ctx.fillStyle = p.gold ? 'rgba(229,200,144,' + (tw * (.45 + ease * .55)).toFixed(3) + ')' : 'rgba(56,232,255,' + (tw * .65 * (.45 + ease * .55)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x, y, p.s, 0, 6.283); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(229,200,144,' + (.06 + ease * .15).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, 465, 465 * .62, 0, 0, 6.283); ctx.stroke();
    }
    function setDrawer(open){
      drawer.classList.toggle('is-open', open); scrim.classList.toggle('is-open', open); drawer.setAttribute('aria-hidden', open ? 'false' : 'true'); refBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) closeBtn.focus();
    }
    refBtn.addEventListener('click', function(){ setDrawer(true); });
    closeBtn.addEventListener('click', function(){ setDrawer(false); refBtn.focus(); });
    scrim.addEventListener('click', function(){ setDrawer(false); });
    _scenes[13] = { tick: drawDots, enter: function(){ t0 = performance.now() / 1000; for (var i = 0; i < parts.length; i++) parts[i].r = parts[i].target * 1.6; drawDots(t0); }, closeDrawer: function(){ setDrawer(false); } };
  })();

  /* --------------------------- initialisation --------------------------- */
  var _lastT = performance.now();
  function _deckLoop(now){
    var dt = Math.min((now - _lastT) / 1000, .05); _lastT = now;
    if (!_ovOpen && !reduceMotion()) { var sc = _scenes[current]; if (sc && sc.tick) sc.tick(now / 1000, dt); }
    requestAnimationFrame(_deckLoop);
  }
  activate(0);
  requestAnimationFrame(_deckLoop);