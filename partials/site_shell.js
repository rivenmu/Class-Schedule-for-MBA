/* 统一通栏脚本（唯一来源：partials/site_shell.js，用 scripts/sync_site_shell.py 注入各页）
   职责：账号状态渲染 / 登录登出转发 / 在线人数 / 班级记忆与首次选班 / 登录后偏好读写。
   各页只通过 window.MBA 取状态，不直接摸 localStorage 键名。 */
(function(){
  var TOK = "mba-id-token", RFT = "mba-refresh-token";
  var CLS = "mba-class", VIS = "mba-visitor-id", MODAL_OFF = "mba-login-modal-off";
  var host = document.querySelector(".site-head");
  var classAware = !!(host && host.getAttribute("data-shell") === "class");

  var CLASSES = [
    { id: "quanji",   short: "全集班",     note: "全日制集中班 · 每月集中 4 天" },
    { id: "zonghe",   short: "综合班",     note: "周末班" },
    { id: "feiji",    short: "非集班",     note: "非全日制集中班 · 三学期" },
    { id: "zhineng",  short: "人工智能班", note: "人工智能与应用班 · 周末班" },
    { id: "shuzihua", short: "数字化班",   note: "数字化转型与数字化创业班" },
    { id: "tuocan",   short: "脱产班",     note: "工作日脱产" },
    { id: "jinrong",  short: "金融班",     note: "周末班" }
  ];

  function lsGet(k){ try{ return localStorage.getItem(k) || ""; }catch(e){ return ""; } }
  function lsSet(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
  function lsDel(k){ try{ localStorage.removeItem(k); }catch(e){} }
  function payload(t){
    try{
      var b = atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"));
      var a = new Uint8Array(b.length);
      for(var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
      return JSON.parse(new TextDecoder().decode(a));
    }catch(e){ return null; }
  }
  function decode(t){
    var p = payload(t);
    if(!p) return null;
    return { sub: p.sub || "", name: p.name || p.username || p.preferred_username || p.sub || "" };
  }
  function token(){ var t = lsGet(TOK); return t && decode(t) ? t : ""; }
  function account(){
    var t = token();
    if(!t) return { authed: false, name: "" };
    var d = decode(t);
    return { authed: true, sub: d.sub, name: d.name };
  }

  /* ---------- 账号胶囊 ---------- */
  var loginBtn = document.getElementById("loginBtn");
  var userChip = document.getElementById("userChip");
  var userName = document.getElementById("userName");
  var userInitial = document.getElementById("userInitial");

  var lastIdentified = "";
  function identifyUmami(a){
    if(!a || !a.authed || !a.sub || lastIdentified === a.sub) return;
    if(window.umami && typeof window.umami.identify === "function"){
      try{
        window.umami.identify(a.sub, { name: a.name });
        lastIdentified = a.sub;
      }catch(e){}
    }
  }
  function loadUmami(){
    var h = location.hostname, p = location.protocol;
    if((p !== "https:" && p !== "http:") || h === "127.0.0.1" || h === "localhost") return;
    if(document.querySelector('script[data-website-id="4b4faa3c-ff68-4c50-be08-b96fa53e4b2c"]')) return;
    var s = document.createElement("script");
    s.defer = true;
    s.src = "/u/script.js";
    s.setAttribute("data-website-id", "4b4faa3c-ff68-4c50-be08-b96fa53e4b2c");
    s.setAttribute("data-host-url", "/u");
    s.onload = function(){ identifyUmami(account()); };
    document.head.appendChild(s);
  }
  function paint(){
    var a = account();
    if(!loginBtn) return;
    loginBtn.textContent = a.authed ? "登出" : "登录";
    loginBtn.title = a.authed ? "退出登录" : "账号：姓名全拼 · 密码：姓名首字母+身份证后四位";
    if(userChip) userChip.hidden = !a.authed;
    if(userName) userName.textContent = a.name;
    if(userInitial) userInitial.textContent = (a.name || "R").slice(0, 1).toUpperCase();
    identifyUmami(a);
  }
  function setStatus(text, tone){
    if(!userChip) return;
    userChip.classList.toggle("syncing", tone === "syncing");
    userChip.classList.toggle("error", tone === "error");
    userChip.title = text || "";
  }
  function endLogtoSession(){
    fetch("/api/auth/config", { headers: { Accept: "application/json" } })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(c){
        if(c && c.issuer && c.clientId){
          location.href = c.issuer.replace(/\/$/, "") + "/session/end?client_id=" + encodeURIComponent(c.clientId)
            + "&post_logout_redirect_uri=" + encodeURIComponent(location.origin + "/");
        }else{ location.href = "/"; }
      })
      .catch(function(){ location.href = "/"; });
  }
  function logoutLocal(){
    lsDel(TOK); lsDel(RFT); lsDel("mba-seen");
    lsSet("mba-silent-failed", String(Date.now()));
    paint();
    var ev = new CustomEvent("mba:logout", { cancelable: true });
    // 课表页自己结束 Logto 会话；其他页面由通栏兜底。只清本地令牌会让下次登录被静默登回。
    if(document.dispatchEvent(ev)) endLogtoSession();
  }
  function proceedLogin(){
    var ev = new CustomEvent("mba:login", { cancelable: true });
    var keep = !document.dispatchEvent(ev);
    if(keep) return; // 页面自己处理（课表页原地 PKCE 登录）
    location.href = "/schedule?login=1&from=" + encodeURIComponent(location.pathname + location.search);
  }
  var loginModalEl = null;
  function openLoginModal(){
    if(loginModalEl) return;
    loginModalEl = document.createElement("div");
    loginModalEl.className = "sh-login-modal";
    loginModalEl.id = "shLoginModal";
    loginModalEl.innerHTML = '<div class="sh-login-card" role="dialog" aria-modal="true" aria-labelledby="shLoginTitle">'
      + '<h3 id="shLoginTitle">登录提示</h3>'
      + '<div class="sh-login-rules">'
      + '<div>登录账号：<b>姓名全拼</b><span>例：张三 → zhangsan</span></div>'
      + '<div>初始密码：<b>姓名首字母 + 身份证后四位</b><span>例：张三 → zs1234</span></div>'
      + '</div>'
      + '<label class="sh-login-opt"><input type="checkbox" id="shLoginNoMore"> 下次不再提示</label>'
      + '<div class="sh-login-acts">'
      + '<button type="button" class="sh-login-cancel" id="shLoginCancel">取消</button>'
      + '<button type="button" class="sh-login-go" id="shLoginGo">知道了，去登录</button>'
      + '</div></div>';
    var close = function(){
      if(loginModalEl){ loginModalEl.remove(); loginModalEl = null; }
      document.removeEventListener("keydown", onKey);
    };
    var onKey = function(e){
      if(e.key === "Escape") close();
    };
    loginModalEl.onclick = function(e){ if(e.target === loginModalEl) close(); };
    loginModalEl.querySelector("#shLoginCancel").onclick = close;
    loginModalEl.querySelector("#shLoginGo").onclick = function(){
      var cb = loginModalEl.querySelector("#shLoginNoMore");
      if(cb && cb.checked) lsSet(MODAL_OFF, "1");
      close();
      proceedLogin();
    };
    document.addEventListener("keydown", onKey);
    document.body.appendChild(loginModalEl);
    var goBtn = loginModalEl.querySelector("#shLoginGo");
    if(goBtn) goBtn.focus();
  }
  if(loginBtn) loginBtn.onclick = function(){
    if(account().authed){ logoutLocal(); return; }
    if(lsGet(MODAL_OFF)){ proceedLogin(); return; }
    openLoginModal();
  };

  /* ---------- 在线人数（公开心跳，合并课表+会计） ---------- */
  function visitorId(){
    var v = lsGet(VIS);
    if(!v){
      v = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
      lsSet(VIS, v);
    }
    return v;
  }
  var onlineEl = document.getElementById("onlineChip"), onlineNum = document.getElementById("onlineCount");
  async function heartbeat(){
    if(!onlineEl) return;
    var uid = account().sub || "";
    try{
      var r = await fetch("/api/study/online?id=" + encodeURIComponent(visitorId()) + "&uid=" + encodeURIComponent(uid), { headers: { Accept: "application/json" } });
      if(!r.ok) throw new Error("http");
      var j = await r.json();
      var n = j.online || 0;
      onlineEl.hidden = false;
      onlineEl.classList.toggle("off", n <= 0);
      if(onlineNum) onlineNum.textContent = n + " 人在线";
    }catch(e){
      onlineEl.hidden = true;
    }
  }
  if(onlineEl){
    heartbeat();
    setInterval(function(){ if(!document.hidden) heartbeat(); }, 60000);
    document.addEventListener("visibilitychange", function(){ if(!document.hidden) heartbeat(); });
  }

  /* ---------- 班级：一处记忆，两页共用 ---------- */
  function classId(){
    var id = lsGet(CLS);
    for(var i = 0; i < CLASSES.length; i++) if(CLASSES[i].id === id) return id;
    return "";
  }
  function setClass(id, source){
    if(!id) return;
    var known = CLASSES.some(function(c){ return c.id === id; });
    if(!known) return;
    lsSet(CLS, id);
    document.dispatchEvent(new CustomEvent("mba:class", { detail: { classId: id, source: source || "api" } }));
    if(gateEl) closeGate(); // 云端偏好/URL 已给了班级，选班门让开
    if(account().authed && source !== "cloud") putPrefs({ classId: id }).catch(function(){});
  }

  /* 首次选班：班级敏感的页面、没有记忆、不是离线单文件、URL 也没指定班级 */
  var gateEl = null, gateQueue = [];
  function gateNeeded(){
    if(!classAware || window.__SAVED_STATE) return false;
    var q = new URLSearchParams(location.search);
    if(q.get("class")) return false;
    if(q.get("pick") === "1") return true;
    return !classId();
  }
  function runQueue(){
    var q = gateQueue; gateQueue = [];
    q.forEach(function(fn){ try{ fn(); }catch(e){} });
  }
  function closeGate(){
    if(gateEl){ gateEl.remove(); gateEl = null; }
    var q = new URLSearchParams(location.search);
    if(q.get("pick") === "1"){ q.delete("pick"); var s = q.toString(); history.replaceState(null, "", location.pathname + (s ? "?" + s : "")); }
    runQueue();
  }
  function openGate(){
    if(gateEl || window.__MBA_GATE_CANCELLED) return;
    gateEl = document.createElement("div");
    gateEl.className = "sh-gate";
    gateEl.innerHTML = '<div class="sh-gate-card" role="dialog" aria-modal="true" aria-labelledby="shGateTitle">'
      + '<h2 id="shGateTitle">先选你在哪个班</h2>'
      + '<p class="sh-gate-sub">课表与同窗进度按班级记，之后可在页面里随时换。</p>'
      + '<div class="sh-gate-grid">' + CLASSES.map(function(c){
          return '<button type="button" data-class="' + c.id + '"><b>' + c.short + '</b><span>' + c.note + '</span></button>';
        }).join("") + '</div>'
      + '<p class="sh-gate-login-note">登录账号：<b>姓名全拼</b> · 初始密码：<b>姓名首字母 + 身份证后四位</b></p></div>';
    gateEl.querySelectorAll("[data-class]").forEach(function(btn){
      btn.onclick = function(){
        var id = btn.getAttribute("data-class");
        setClass(id, "gate");
        closeGate();
      };
    });
    document.body.appendChild(gateEl);
  }
  function onClassPicked(fn){
    if(gateEl) gateQueue.push(fn);
    else setTimeout(fn, 0);
  }
  // 页面已有状态（已有卡槽 / 下载固化态）时，选班门不该出现
  function cancelClassGate(){
    window.__MBA_GATE_CANCELLED = true;
    closeGate();
  }

  /* ---------- 登录后偏好（服务端只存一份，目前只有班级） ---------- */
  var _cfg = null;
  async function authConfig(){
    if(_cfg) return _cfg;
    var r = await fetch("/api/auth/config", { headers: { Accept: "application/json" } });
    if(!r.ok) throw new Error("config");
    _cfg = await r.json();
    return _cfg;
  }
  async function refreshToken(){
    var rt = lsGet(RFT);
    if(!rt) return false;
    try{
      var cfg = await authConfig();
      var body = new URLSearchParams({ grant_type: "refresh_token", refresh_token: rt, client_id: cfg.clientId });
      var r = await fetch(cfg.issuer.replace(/\/$/, "") + "/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: body });
      if(r.status === 400 || r.status === 401){ lsDel(RFT); return false; }
      if(!r.ok) return false;
      var t = await r.json();
      if(!t.id_token) return false;
      lsSet(TOK, t.id_token);
      if(t.refresh_token) lsSet(RFT, t.refresh_token);
      paint();
      return true;
    }catch(e){ return false; }
  }
  async function fetchAuth(path, opts){
    opts = opts || {};
    var send = function(){
      var h = Object.assign({}, opts.headers || {});
      var t = token();
      if(t) h.Authorization = "Bearer " + t;
      return fetch(path, Object.assign({}, opts, { headers: h }));
    };
    var r = await send();
    if(r.status === 401 && await refreshToken()) r = await send();
    if(r.status === 401) paint();
    return r;
  }
  async function getPrefs(){
    if(!account().authed) return null;
    try{
      var r = await fetchAuth("/api/prefs", { headers: { Accept: "application/json" } });
      if(!r.ok) return null;
      var j = await r.json();
      return j && j.data ? j.data : null;
    }catch(e){ return null; }
  }
  async function putPrefs(data){
    if(!account().authed) return false;
    try{
      var r = await fetchAuth("/api/prefs", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data: data }) });
      return r.ok;
    }catch(e){ return false; }
  }

  window.MBA = {
    classes: CLASSES,
    classId: classId,
    setClass: setClass,
    onClassPicked: onClassPicked,
    cancelClassGate: cancelClassGate,
    account: { get: account, paint: paint, setStatus: setStatus, logout: logoutLocal },
    prefs: { get: getPrefs, put: putPrefs },
    fetchAuth: fetchAuth
  };

  /* 启动：URL 指定班级 > 首次选班；账号先画，登录态由各页按需刷新 */
  (function boot(){
    loadUmami();
    var q = new URLSearchParams(location.search);
    var fromUrl = q.get("class");
    if(fromUrl) setClass(fromUrl, "url");
    paint();
    if(gateNeeded()) setTimeout(function(){ if(gateNeeded()) openGate(); else runQueue(); }, 0);
    else runQueue();
  })();
})();
