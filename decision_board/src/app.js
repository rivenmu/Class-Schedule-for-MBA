/*
 * 决策透明化看板 · 应用层（无外部依赖）
 * 数据：window.SITE_DATA（由 scripts/sync_data.py 生成，build.py 内联）
 * 模型：window.DecisionModel（r3_calibrated_model.py 逐式移植）
 */
(function () {
  'use strict';

  var D = window.SITE_DATA;
  var Charts = window.Charts;
  var esc = Charts.esc;
  var engine = window.DecisionModel.createEngine(D.model);
  var C = engine.constants;
  var S = engine.state;

  var $ = function (id) { return document.getElementById(id); };
  var NS = 'http://www.w3.org/2000/svg';

  function num(v, d) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    return Number(v).toLocaleString('en-US', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d });
  }
  function fmt0(v) { return num(v, 0); }
  function fmt1(v) { return num(v, 1); }
  function fmt2(v) { return num(v, 2); }
  function pct(v, d) { return (v === null || v === undefined || !isFinite(v)) ? '—' : num(v, d == null ? 2 : d) + '%'; }
  function sign(v, d) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    var a = Math.abs(v);
    var body = num(a, d == null ? 2 : d);
    if (a < 0.005) return '±' + body;
    return (v > 0 ? '+' : '−') + body;
  }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function s(v) { return esc(v === null || v === undefined ? '' : String(v)); }
  function set(id, html) { var el = $(id); if (el) el.innerHTML = html; }
  function setText(id, text) { var el = $(id); if (el) el.textContent = text; }
  function roundOf(id) { return D.our_series.filter(function (r) { return r.id === id; })[0]; }
  function rivalOf(name, id) {
    var arr = D.rival_series[name] || [];
    return arr.filter(function (r) { return r.id === id; })[0] || {};
  }

  var O = { ir: roundOf('IR00'), pr: roundOf('PR01'), r1: roundOf('R1'), r2: roundOf('R2') };
  var R2 = D.r2_teams.filter(function (t) { return t.is_us; })[0];
  var GG = D.r2_teams.filter(function (t) { return t.is_gogogo; })[0];
  var TOP = D.r2_teams[0];
  var V12 = D.versions.filter(function (v) { return v.id === 'r3_v12'; })[0];
  var V11 = D.versions.filter(function (v) { return v.id === 'r3_v11'; })[0];
  var V10 = D.versions.filter(function (v) { return v.id === 'r3_v10'; })[0];
  var R2V = D.versions.filter(function (v) { return v.id === 'r2_v10'; })[0];
  var R1V = D.versions.filter(function (v) { return v.id === 'r1_v07'; })[0];
  var BASE_DEC = engine.makeDecision(D.model.baseline.decision);
  var BASE_RESULTS = {};
  Object.keys(engine.scenarios).forEach(function (sid) {
    BASE_RESULTS[sid] = engine.simulate(BASE_DEC, engine.scenarios[sid], false);
  });
  var BASE_BASE = BASE_RESULTS.base_fi700;

  var state = {
    traj: 'cumulative',
    version: 'r3_v12',
    rowFilter: 'all',
    rowsQuery: '',
    routeScenario: null,
    scenario: 'base_fi700',
    preset: 'v12',
    bidWon: false,
    showBaseline: true,
    dec: engine.makeDecision(D.model.baseline.decision)
  };

  /* =====================================================================
   * Chrome · Hero · Footer
   * ===================================================================== */
  function renderChrome() {
    setText('versionBadge', D.meta.version + ' · ' + D.meta.data_cutoff.slice(5, 16));
    setText('footCutoff', D.meta.data_cutoff);
    setText('footBuilt', D.meta.generated_at);
    setText('footVersion', D.meta.version);
  }

  function chip(cls, text) {
    return '<span class="chip ' + cls + '">' + s(text) + '</span>';
  }

  function renderHero() {
    set('heroChips', [
      chip('truth', 'A 类 · 官方实结'),
      chip('frozen', '冻结送审 · v1.2'),
      chip('model', '校准近似模型 · 0 误差对账'),
      chip('pred', '竞对预测只给区间')
    ].join(''));

    var gap = TOP.cumulative - O.r2.cumulative;
    set('heroStats', [
      '<div class="hs-item"><div class="hs-label">正式 R2 · 累计收益</div><div class="hs-value">' + fmt2(O.r2.cumulative) +
        '<span class="kpi-unit">k€</span></div><div class="hs-note">10 队第 <b>' + R2.rank_cumulative + '</b> · 距第 1 <b>' + fmt2(gap) + 'k€</b></div></div>',
      '<div class="hs-item"><div class="hs-label">正式 R2 · 本回合净利</div><div class="hs-value">' + fmt2(O.r2.profit) +
        '<span class="kpi-unit">k€</span></div><div class="hs-note">模型 <b>' + fmt2(R2V.model.profit) + '</b> · 偏差 <b>' + sign(O.r2.profit - R2V.model.profit) + 'k€</b></div></div>',
      '<div class="hs-item"><div class="hs-label">R3 送审候选 · 基准净利</div><div class="hs-value">' + fmt2(BASE_BASE.profit) +
        '<span class="kpi-unit">k€</span></div><div class="hs-note">现金 <b>' + fmt2(BASE_BASE.cash_end) + 'k€</b> · 零短贷 · 非实结</div></div>'
    ].join(''));

    var dec = BASE_DEC;
    set('heroCompass', [
      ['目标', '稳前 4 晋级'],
      ['财务底线', '零财务崩溃'],
      ['核心杠杆', (D.strategy.levers || []).join(' + ')],
      ['头号对标', D.strategy.target],
      ['评分结构', '模拟 70% · PDF 30%'],
      ['R3 候选', '厂房 +' + fmt0(dec.plant_inv) + ' · 机器 +' + fmt0(dec.mach_inv)]
    ].map(function (x) {
      return '<div class="hc-item"><span>' + s(x[0]) + '</span><b>' + s(x[1]) + '</b></div>';
    }).join(''));
  }

  /* =====================================================================
   * 01 Overview
   * ===================================================================== */
  function statusCard(o) {
    return '<article class="status-card tone-' + o.tone + '"><div class="status-top"><span class="status-label">' + s(o.label) +
      '</span><span class="chip ' + o.tagClass + '">' + s(o.tag) + '</span></div><div class="status-value">' + o.value +
      '</div><div class="status-note">' + o.note + '</div></article>';
  }

  function renderStatus() {
    var readback = D.meta.platform_readback || {};
    var team = readback.team || {};
    var personal = readback.personal || {};
    var teamProfit = isFinite(team.profit_keur) ? fmt0(team.profit_keur) : '4,645';
    var personalProfit = isFinite(personal.profit_keur) ? fmt0(personal.profit_keur) : '4,596';
    set('statusGrid', [
      statusCard({
        tone: 'truth', tag: 'A 类实结', tagClass: 'truth', label: '最近已结算 · R2',
        value: '净利 <span class="sv-num">' + fmt2(O.r2.profit) + '</span> · 累计 <span class="sv-num">' + fmt2(O.r2.cumulative) + '</span>',
        note: '2026-12-23 23:00 结算 · results-r02.xls · 10/10 平账'
      }),
      statusCard({
        tone: 'warn', tag: '平台实见', tagClass: 'frozen', label: 'R3 团队列实见',
        value: 'v1.1 · 平台派生 <span class="sv-num">' + s(teamProfit) + '</span>',
        note: '长贷 +5,300k€ · 利率 4.33% · 平台 15:06 两条新保存；23:57 只读复核未变'
      }),
      statusCard({
        tone: 'focus', tag: '个人列', tagClass: 'focus', label: 'R3 队长个人列',
        value: 'v1.2 · 平台派生 <span class="sv-num">' + s(personalProfit) + '</span>',
        note: '长贷 +6,800k€ · 利率 4.64% · 17:41 预填 43/43 读回；未保存为小组决策'
      }),
      statusCard({
        tone: 'truth', tag: '冻结送审', tagClass: 'frozen', label: 'R3 送审候选 v1.2',
        value: '模型净利 <span class="sv-num">' + fmt2(BASE_BASE.profit) + '</span>k€',
        note: '红队 CONDITIONAL PASS · 43/43 行 · 待委托人正式书面确认'
      }),
      statusCard({
        tone: 'muted', tag: '待结算', tagClass: 'muted', label: 'R3 官方 Results',
        value: '尚未结算',
        note: '截止 ' + s(D.meta.deadline) + '；结算后先跑平账，再校准 R4 参数'
      }),
      statusCard({
        tone: 'audit', tag: '口径待核实', tagClass: 'audit', label: '活台账口径',
        value: 'CURRENT.md 仍写 v1.0',
        note: '与团队列 v1.1 / 个人列 v1.2 不一致；以平台读回与 MANIFEST 为准，待总协调核实'
      })
    ].join(''));
  }

  function kpiCard(o) {
    return '<article class="kpi-card ' + (o.tone ? 'tone-' + o.tone : '') + '"><div class="kpi-top"><span class="kpi-label">' +
      s(o.label) + '</span><span class="kpi-chip">' + s(o.chip || 'A 类 · R2') + '</span></div><div class="kpi-value">' + o.value +
      '<span class="kpi-unit">' + s(o.unit || '') + '</span></div><div class="kpi-note">' + o.note + '</div></article>';
  }

  function renderKpis() {
    var revGrowth = (O.r2.revenue / O.r1.revenue - 1) * 100;
    var ebitDelta = O.r2.ebit_margin - O.r1.ebit_margin;
    var roeDelta = O.r1.roe - O.r2.roe;
    set('kpiGrid', [
      kpiCard({
        label: '营业收入', value: fmt2(O.r2.revenue), unit: 'k€', tone: 'teal',
        note: '较 R1 <span class="up">' + sign(revGrowth, 1) + '%</span> · 10 队第 ' + R2.rank_revenue
      }),
      kpiCard({
        label: '本回合净利', value: fmt2(O.r2.profit), unit: 'k€',
        note: '10 队第 ' + R2.rank_profit + ' · 净利率 ' + pct(O.r2.net_margin)
      }),
      kpiCard({
        label: '累计收益', value: fmt2(O.r2.cumulative), unit: 'k€',
        note: '10 队第 ' + R2.rank_cumulative + ' · 距第 1 <span class="down">−' + fmt2(TOP.cumulative - O.r2.cumulative) + 'k€</span>'
      }),
      kpiCard({
        label: '期末现金', value: fmt2(O.r2.cash), unit: 'k€', tone: 'amber',
        note: '最低现金 300k€ · 长贷 ' + fmt0(O.r2.long) + 'k€ · 零短贷'
      }),
      kpiCard({
        label: '股东权益回报 ROE', value: fmt2(O.r2.roe), unit: '%', tone: 'teal',
        note: '较 R1 回落 ' + fmt1(roeDelta) + 'pp · 平均权益口径'
      }),
      kpiCard({
        label: '投入资本回报 ROCE', value: fmt2(O.r2.roce), unit: '%',
        note: 'EBIT ' + fmt0(EBIT_R2()) + 'k€ · 平均资本口径'
      }),
      kpiCard({
        label: 'EBIT 利润率', value: fmt2(O.r2.ebit_margin), unit: '%',
        note: '较 R1 <span class="down">' + sign(ebitDelta, 2) + 'pp</span> · 折旧与效率拖累'
      }),
      kpiCard({
        label: '长期贷款利率', value: fmt2(O.r2.rate), unit: '%', tone: 'amber',
        note: '较 R1 下降 ' + fmt2(O.r1.rate - O.r2.rate) + 'pp · 长贷 ' + fmt0(O.r2.long) + 'k€'
      })
    ].join(''));
  }
  function EBIT_R2() {
    var ebit = R2.ebit_margin / 100 * R2.revenue;
    return ebit;
  }

  var TRAJ_ROUNDS = ['IR00', 'PR01', 'R1', 'R2'];
  var TRAJ_LABELS = ['初始 0', '练习 1', '正式 R1', '正式 R2'];
  var TRAJ_DEFS = {
    cumulative: {
      tab: '累计收益', title: '累计收益：第 ' + R2.rank_cumulative + ' 名，距第 1 ' + fmt2(TOP.cumulative - O.r2.cumulative) + 'k€',
      multi: true, includeZero: true, unit: 'k€'
    },
    profit: {
      tab: '回合净利', title: '回合净利：R2 ' + fmt2(O.r2.profit) + 'k€，高于 GoGoGo ' + fmt2(O.r2.profit - GG.profit) + 'k€',
      multi: true, includeZero: true, unit: 'k€'
    },
    revenue: {
      tab: '营业收入', title: '营业收入：R2 ' + fmt2(O.r2.revenue) + 'k€，10 队规模第 ' + R2.rank_revenue,
      multi: true, includeZero: true, unit: 'k€'
    },
    cash: {
      tab: '期末现金', title: '期末现金：R2 ' + fmt2(O.r2.cash) + 'k€，安全垫偏薄',
      multi: true, includeZero: false, unit: 'k€'
    },
    roe: {
      tab: 'ROE', title: 'ROE：R2 ' + pct(O.r2.roe) + '%，较 R1 回落 ' + fmt2(O.r1.roe - O.r2.roe) + 'pp',
      multi: false, includeZero: false, unit: '%'
    },
    roce: {
      tab: 'ROCE', title: 'ROCE：R2 ' + pct(O.r2.roce) + '%，较 R1 提升 ' + fmt2(O.r2.roce - O.r1.roce) + 'pp',
      multi: false, includeZero: false, unit: '%'
    },
    ebit_margin: {
      tab: 'EBIT 率', title: 'EBIT 利润率：R2 ' + pct(O.r2.ebit_margin) + '%，较 R1 回落 ' + fmt2(O.r1.ebit_margin - O.r2.ebit_margin) + 'pp',
      multi: false, includeZero: false, unit: '%'
    },
    rate: {
      tab: '长期利率', title: '长期利率：R2 ' + pct(O.r2.rate) + '%，较 R1 下降 ' + fmt2(O.r1.rate - O.r2.rate) + 'pp',
      multi: false, includeZero: false, unit: '%'
    }
  };
  var TRAJ_SERIES = [
    { key: 'us', name: '末刻奇兵', color: '#1A5FD0', width: 3.2 },
    { key: 'gg', name: 'GoGoGo', color: '#C42C74', width: 2.2 },
    { key: 'bear', name: '熊熊上分队', color: '#0B7C7C', width: 1.8 },
    { key: 'long', name: '陇途卓航队', color: '#B45309', width: 1.8 }
  ];

  function renderTrajectory() {
    set('trajectoryTabs', Object.keys(TRAJ_DEFS).map(function (k) {
      return '<button type="button" class="tab ' + (state.traj === k ? 'active' : '') + '" data-traj="' + k + '" role="tab" aria-selected="' +
        (state.traj === k ? 'true' : 'false') + '">' + TRAJ_DEFS[k].tab + '</button>';
    }).join(''));
    var def = TRAJ_DEFS[state.traj];
    setText('trajectoryTitle', def.title);

    var isPct = def.unit === '%';
    var series = [];
    var legend = [];
    if (def.multi) {
      TRAJ_SERIES.forEach(function (sd) {
        var vals;
        if (sd.key === 'us') {
          vals = TRAJ_ROUNDS.map(function (id) { var r = roundOf(id); return r ? r[state.traj] : null; });
        } else {
          var name = sd.name;
          vals = TRAJ_ROUNDS.map(function (id) { var r = rivalOf(name, id); return r ? r[state.traj] : null; });
        }
        series.push({ name: sd.name, values: vals, color: sd.color, width: sd.width, showDots: true, area: false });
        legend.push('<span class="legend-item"><i class="legend-line" style="background:' + sd.color + '"></i>' + s(sd.name) +
          ' <b class="tnum" style="color:#1F2329">' + (isPct ? pct(vals[3]) : fmt2(vals[3])) + '</b></span>');
      });
    } else {
      var vals = TRAJ_ROUNDS.map(function (id) { var r = roundOf(id); return r ? r[state.traj] : null; });
      series.push({ name: '末刻奇兵', values: vals, color: '#1A5FD0', width: 3, showDots: true, area: true });
      legend.push('<span class="legend-item"><i class="legend-line" style="background:#1A5FD0"></i>末刻奇兵 ' +
        '<b class="tnum" style="color:#1F2329">' + (isPct ? pct(vals[3]) : fmt2(vals[3])) + '</b></span>');
      legend.push('<span class="legend-item" style="color:#8A94A6">仅我方有该指标的官方导出口径</span>');
    }
    set('trajectoryLegend', legend.join(''));
    set('trajectoryFoot', '来源：results-ir00.xls / results-pr01.xls / results-r01.xls / results-r02.xls；初始与练习回合不计分，灰色区间仅作起点参考。');

    Charts.drawLineChart($('trajectoryChart'), {
      labels: TRAJ_LABELS,
      series: series,
      height: 286,
      yFmt: isPct ? function (v) { return fmt1(v) + '%'; } : function (v) { return fmt0(v); },
      tipFmt: isPct ? function (v) { return fmt2(v) + '%'; } : function (v) { return fmt2(v) + 'k€'; },
      includeZero: def.includeZero,
      zeroLine: true,
      splitIndex: 1,
      splitLabel: '不计分起点',
      aria: def.title + '。折线图，横轴为初始、练习、正式 R1、正式 R2；数据来自官方 Results 导出。'
    });
  }

  function renderOverviewExtras() {
    set('goalList', D.strategy.goals.map(function (g, i) {
      return '<div class="goal-item"><span class="goal-idx">0' + (i + 1) + '</span><div class="goal-body"><b>' + s(g.title) +
        '</b><span>' + s(g.text) + '</span></div></div>';
    }).join(''));

    set('roundCards', D.rounds.map(function (r) {
      var t = r.teams[D.meta.team] || {};
      return '<article class="round-card ' + (r.official ? 'official' : '') + '"><div class="round-top"><span class="round-label">' + s(r.label) +
        '</span><span class="round-badge ' + (r.official ? 'official' : 'practice') + '">' + (r.official ? '正式 · 计分' : '不计分') +
        '</span></div><div class="round-note">' + s(r.note) + '</div><div class="round-metrics">' +
        '<div class="round-metric"><span>营业收入</span><b>' + fmt2(t.revenue) + '</b></div>' +
        '<div class="round-metric"><span>回合净利</span><b>' + fmt2(t.profit) + '</b></div>' +
        '<div class="round-metric"><span>累计收益</span><b>' + fmt2(t.cumulative) + '</b></div>' +
        '<div class="round-metric"><span>期末现金</span><b>' + fmt2(t.cash) + '</b></div>' +
        '</div><div class="round-file" title="' + s(r.file) + '">' + s(r.file) + '</div></article>';
    }).join(''));
  }

  function renderR2Bridge() {
    var b = {};
    D.r2_bridge.forEach(function (x) { b[x.item] = x; });
    var modelProfit = R2V.model.profit;
    var actualProfit = R2V.actual.profit;
    var items = [
      { label: '模型净利', value: modelProfit, type: 'total' },
      { label: '可变成本', value: -b['可变成本'].delta, type: 'delta' },
      { label: '利息净额', value: b['利息净额'].delta, type: 'delta' },
      { label: '直接税', value: b['直接税'].delta, type: 'delta' },
      { label: '实结净利', value: actualProfit, type: 'total' }
    ];
    Charts.drawWaterfall($('r2BridgeChart'), {
      items: items,
      height: 262,
      valueFmt: function (v) { return fmt2(v); },
      aria: 'R2 模型净利 ' + fmt2(modelProfit) + ' 到实结净利 ' + fmt2(actualProfit) + ' 的偏差桥：可变成本 ' + sign(-b['可变成本'].delta) + '，利息净额 ' + sign(b['利息净额'].delta) + '，直接税 ' + sign(b['直接税'].delta) + '。'
    });
  }

  /* =====================================================================
   * 02 Lineage + Versions + 43 rows
   * ===================================================================== */
  function renderLineage() {
    function kClass(kind) {
      if (/A 类|官方|实结/.test(kind)) return 'k-truth';
      if (/审核/.test(kind)) return 'k-audit';
      if (/模型|校验/.test(kind)) return 'k-model';
      return '';
    }
    set('lineageList', D.lineage_r3.map(function (it) {
      return '<article class="lineage-item ' + kClass(it.kind) + '">' +
        '<div class="lin-head"><span class="lin-num">STEP ' + String(it.n).padStart(2, '0') + '</span><span class="lin-stage">' + s(it.stage) + '</span></div>' +
        '<div class="lin-owner">' + s(it.owner) + ' · ' + s(it.date) + '</div>' +
        '<h4 class="lin-title">' + s(it.title) + '</h4>' +
        '<ul class="lin-facts">' + (it.facts || []).map(function (f) { return '<li>' + s(f) + '</li>'; }).join('') + '</ul>' +
        '<div class="lin-foot"><span class="lin-status">' + s(it.kind) + ' · ' + s(it.status) + '</span>' +
        '<div class="lin-source">来源：' + s(it.source) + '</div></div></article>';
    }).join(''));
  }

  function versionChip(tone) {
    if (tone === 'truth') return 'truth';
    if (tone === 'focus') return 'focus';
    if (tone === 'warn') return 'frozen';
    return 'muted';
  }

  function renderVersionRail() {
    set('versionRail', D.versions.map(function (v) {
      return '<button type="button" class="v-pill ' + (state.version === v.id ? 'active' : '') + ' tone-' + s(v.tone) +
        '" data-version="' + s(v.id) + '" role="tab" aria-selected="' + (state.version === v.id ? 'true' : 'false') + '">' +
        '<span class="v-round">' + s(v.round) + ' · ' + s(v.fields_count) + ' 行</span>' +
        '<span class="v-label">' + s(v.label) + '</span><span class="v-date">' + s(v.date) + '</span></button>';
    }).join(''));
  }

  function renderVersionDetail() {
    var v = D.versions.filter(function (x) { return x.id === state.version; })[0] || V12;
    var metrics = [];
    if (v.model) {
      metrics.push({ label: '模型净利', value: fmt2(v.model.profit) + 'k€' });
      metrics.push({ label: '模型现金', value: fmt2(v.model.cash) + 'k€' });
      metrics.push({ label: '模型利率', value: fmt1(v.model.rate) + '%' });
      if (v.model.eq != null) metrics.push({ label: '模型权益比', value: fmt2(v.model.eq) + '%' });
    }
    if (v.actual) {
      metrics.push({ label: '实结净利', value: fmt2(v.actual.profit) + 'k€', tone: 'pos' });
      metrics.push({ label: '实结累计', value: fmt2(v.actual.cumulative) + 'k€' });
      metrics.push({ label: '实结现金', value: fmt2(v.actual.cash) + 'k€' });
      metrics.push({ label: '实结营收', value: fmt2(v.actual.revenue) + 'k€' });
      metrics.push({ label: '实结利率', value: fmt2(v.actual.rate) + '%' });
    }
    if (v.delta_profit != null) {
      metrics.push({ label: '净利偏差（实结−模型）', value: sign(v.delta_profit) + 'k€', tone: v.delta_profit < 0 ? 'neg' : 'pos' });
    }
    var changes = (v.changes || []).map(function (c) {
      return '<div class="change-item"><div class="change-field">' + s(c.field) + '</div><div class="change-flow"><span class="cf-from">' +
        s(c.from) + '</span><span class="cf-arrow">→</span><span class="cf-to">' + s(c.to) + '</span></div><div class="change-why">' +
        s(c.why) + '</div></div>';
    }).join('');
    var notes = (v.notes || []).map(function (n) { return '<li>' + s(n) + '</li>'; }).join('');
    var fieldsHtml = '';
    if (v.fields && v.fields.length) {
      var rows = v.fields.map(function (f, i) {
        var note = f.change ? (f.change + ' · ' + f.range) : f.range;
        return '<tr><td class="num">' + (f.id || (i + 1)) + '</td><td><b>' + s(f.field) + '</b>' + (f.code ? '<small>' + s(f.code) + '</small>' : '') +
          '</td><td class="num">' + s(f.old) + '</td><td class="num"><b>' + s(f.value) + '</b></td><td>' + s(note) + '</td><td>' + s(f.rationale) + '</td></tr>';
      }).join('');
      fieldsHtml = '<details class="vd-fields"><summary>展开 ' + v.fields.length + ' 行冻结字段与依据</summary><div class="table-wrap"><table class="data-table" style="min-width:820px">' +
        '<thead><tr><th class="num">#</th><th>冻结字段</th><th class="num">原值</th><th class="num">冻结值</th><th>说明 / 范围</th><th>依据</th></tr></thead><tbody>' +
        rows + '</tbody></table></div></details>';
    }
    var action = v.round === 'R3'
      ? '<button type="button" class="link-btn" data-goto="rowsSearch">查看 R3 全 43 行冻结值 ↓</button>'
      : '';
    if (v.round === 'R3' && v.id !== 'r3_v12') {
      action = '<button type="button" class="link-btn" data-version-jump="r3_v12">跳到送审候选 v1.2 →</button>' + action;
    }
    set('versionDetail', '<div class="vd-head"><div class="vd-title-wrap"><div class="vd-meta">' +
      '<span class="chip ' + versionChip(v.tone) + '">' + s(v.kind) + '</span>' +
      '<span class="chip muted">' + s(v.round) + ' · ' + s(v.label) + '</span>' +
      '<span class="chip muted">' + s(v.date) + '</span></div><h3 class="vd-title">' + s(v.headline) + '</h3>' +
      '<div class="vd-source">来源：' + s(v.source) + (v.sha256 ? ' · 文件 SHA-256 ' + s(v.sha256.slice(0, 16)) + '…' : '') + '</div></div></div>' +
      (metrics.length ? '<div class="vd-metrics">' + metrics.map(function (m) {
        return '<div class="vd-metric ' + (m.tone || '') + '"><span>' + s(m.label) + '</span><b>' + s(m.value) + '</b></div>';
      }).join('') + '</div>' : '') +
      '<div class="vd-body"><div class="vd-section"><h4>改了什么 · 为什么改</h4><div class="change-list">' + changes + '</div></div>' +
      '<div class="vd-section"><h4>备注 · 证据链</h4><ul class="vd-notes">' + notes + '</ul></div></div>' +
      (action ? '<div class="vd-actions">' + action + '</div>' : '') + fieldsHtml);
  }

  function selectVersion(id) {
    state.version = id;
    renderVersionRail();
    renderVersionDetail();
  }

  var ROW_FILTERS = [
    { id: 'all', label: '全部 43 行' },
    { id: 'changed', label: '有变动' },
    { id: '可填', label: '可填' },
    { id: '派生', label: '派生' },
    { id: '置灰', label: '置灰' }
  ];

  function renderRows() {
    var chips = ROW_FILTERS.map(function (f) {
      return '<button type="button" class="filter-chip ' + (state.rowFilter === f.id ? 'active' : '') + '" data-row-filter="' + f.id + '">' + s(f.label) + '</button>';
    }).join('');
    set('rowsFilters', chips);
    var q = state.rowsQuery.trim().toLowerCase();
    var rows = D.r3_rows43.filter(function (r) {
      if (state.rowFilter === 'changed' && !(r.diff_v10 || r.diff_v11)) return false;
      if (state.rowFilter !== 'all' && state.rowFilter !== 'changed' && r.kind !== state.rowFilter) return false;
      if (q) {
        var hay = [r.label, r.platform_field, r.tab, r.tab_cn, r.rationale, r.range, r.kind].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    set('rowsBody', rows.map(function (r) {
      var changed = r.diff_v10 || r.diff_v11;
      var changeTag = r.diff_v11 ? '<span class="chip frozen">v1.1→v1.2</span>' : (r.diff_v10 ? '<span class="chip muted">v1.0→v1.1</span>' : '—');
      return '<tr class="' + (changed ? 'is-changed' : '') + '"><td>' + r.id + '</td><td>' + s(r.label) +
        '<span class="kind-pill k-' + s(r.kind) + '">' + s(r.kind) + '</span><span class="row-meta">' + s(r.platform_field) +
        '</span></td><td>' + s(r.tab) + '</td><td class="num">' + s(r.v10) + '</td><td class="num ' + (r.diff_v10 ? 'cell-diff-soft' : '') + '">' +
        s(r.v11) + '</td><td class="num ' + (r.diff_v11 ? 'cell-diff' : '') + '">' + s(r.v12) + '</td><td>' + changeTag +
        '</td><td>' + s(r.rationale) + '<span class="row-meta">范围 ' + s(r.range) + ' · 填序 ' + s(r.fill_order) + ' · ' + s(r.unit) + '</span></td></tr>';
    }).join(''));
    var changedCount = D.r3_rows43.filter(function (r) { return r.diff_v11; }).length;
    var filterLabel = ROW_FILTERS.filter(function (f) { return f.id === state.rowFilter; })[0];
    set('rowsFoot', '显示 <b>' + rows.length + ' / 43</b> 行 · 筛选：' + s(filterLabel ? filterLabel.label : state.rowFilter) +
      (q ? ' · 关键词「' + s(state.rowsQuery.trim()) + '」' : '') + ' · v1.2 相对 v1.1 共 <b>' + changedCount + '</b> 行变动（#1 / #30 / #43）。' +
      ' 注：#1 派生利润列为冻结表模型基准取整（v1.1 4,644 / v1.2 4,594）；平台实见读回为 4,645 / 4,596。');
  }

  /* =====================================================================
   * 03 Competitors
   * ===================================================================== */
  function renderTeamTable() {
    set('teamBody', D.r2_teams.map(function (t) {
      var cls = t.is_us ? 'row-us' : (t.is_gogogo ? 'row-gg' : '');
      return '<tr class="' + cls + '"><td class="num">' + t.rank_cumulative + '</td><td><span class="team-name">' + s(t.team) +
        (t.is_us ? '<span class="team-flag us">我方</span>' : '') + (t.is_gogogo ? '<span class="team-flag gg">头号对手</span>' : '') +
        '</span></td><td class="num"><b>' + fmt2(t.cumulative) + '</b></td><td class="num">' + fmt2(t.profit) + '</td><td class="num">' +
        fmt2(t.revenue) + '</td><td class="num">' + fmt2(t.cash) + '</td><td class="num cell-2"><b>' + fmt0(t.long) + '</b><small>' +
        fmt2(t.rate) + '%</small></td><td class="num">' + fmt2(t.equity_ratio) + '%</td><td class="num">' + fmt0(t.capex) +
        '</td><td class="num cell-2"><b>' + fmt1(t.next_factory) + 'k</b><small>当前产能 ' + fmt1(t.capacity) + 'k · 新增 +' +
        fmt1(t.next_factory - t.factory) + 'k</small></td><td class="num">' + fmt0(t.price_p) + ' / ' + fmt0(t.price_r) +
        '</td><td class="num">' + fmt0(t.utilization) + '%</td></tr>';
    }).join(''));
  }

  function renderScatter() {
    var maxCapex = Math.max.apply(null, D.r2_teams.map(function (t) { return t.capex; })) || 1;
    var colors = {
      '末刻奇兵': '#1A5FD0', 'GoGoGo': '#C42C74', '熊熊上分队': '#0B7C7C', '极地领航': '#B45309', '陇途卓航队': '#5A616D'
    };
    var points = D.r2_teams.map(function (t) {
      var highlight = !!colors[t.team];
      return {
        x: t.revenue, y: t.profit,
        r: 5.5 + 15 * Math.sqrt(t.capex / maxCapex),
        label: t.team, color: colors[t.team] || '#AEB7C6', highlight: highlight,
        showLabel: ['末刻奇兵', 'GoGoGo', '熊熊上分队', '极地领航'].indexOf(t.team) >= 0,
        tip: t.team + ' · R2 累计 ' + fmt2(t.cumulative) + 'k€ · 净利 ' + fmt2(t.profit) + 'k€ · 收入 ' + fmt2(t.revenue) +
          'k€ · 现金 ' + fmt2(t.cash) + 'k€ · CapEx ' + fmt0(t.capex) + 'k€ · 利率 ' + fmt2(t.rate) + '%'
      };
    });
    Charts.drawScatter($('scatterChart'), {
      points: points, height: 336,
      xFmt: function (v) { return fmt0(v); }, yFmt: function (v) { return fmt0(v); },
      xLabel: '营业收入（k€）', yLabel: '本回合净利（k€）',
      aria: 'R2 十队营业收入与净利散点图，气泡大小为 CapEx；末刻奇兵净利 1,592.13k€、收入 13,667.72k€，GoGoGo 净利 1,129.22k€、收入 18,094.98k€。'
    });
  }

  function renderCapacity() {
    var items = D.r3_opening.slice().sort(function (a, b) { return b.plant_shell - a.plant_shell; }).map(function (t) {
      return { label: t.team, a: t.plant_shell, b: t.old_machine, highlight: !!(t.is_us || t.is_gogogo) };
    });
    Charts.drawCapacityBars($('capacityChart'), {
      items: items,
      legendA: '厂房壳', legendB: '旧机器基数',
      tipA: '厂房壳', tipB: '旧机器基数',
      aria: 'R3 期初十队厂房壳与旧机器基数并列对比；GoGoGo 厂房壳 247.87k、旧机器 56.48k；末刻奇兵厂房壳 58.37k、旧机器 41.48k。'
    });
  }

  function renderBigThree() {
    var b = D.big_three;
    var html = b.teams.map(function (t) {
      return '<article class="big-card"><div class="big-top"><span class="big-name">' + s(t.team) + '</span><span class="big-kicker">R3 承接</span></div>' +
        '<div class="big-metrics"><div class="big-metric"><span>厂房壳</span><b>' + fmt1(t.shell) + 'k</b></div>' +
        '<div class="big-metric"><span>旧机器基数</span><b>' + fmt1(t.machine_base) + 'k</b></div>' +
        '<div class="big-metric"><span>补齐机器</span><b>' + fmt1(t.fill_machine) + 'k</b></div>' +
        '<div class="big-metric"><span>补齐 CapEx</span><b>' + fmt0(t.fill_capex) + 'k€</b></div>' +
        '<div class="big-metric"><span>恢复 CapEx</span><b>' + fmt0(t.restore_capex) + 'k€</b></div>' +
        '<div class="big-metric"><span>维持 CapEx</span><b>' + fmt0(t.maint_capex) + 'k€</b></div></div>' +
        '<div class="big-foot">恢复 R2 产能只需 ' + fmt2(t.restore_machine) + 'k 机器 / ' + fmt0(t.restore_capex) + 'k€；补齐则要 ' + fmt0(t.fill_capex) + 'k€。</div></article>';
    }).join('');
    html += '<article class="big-card total"><div class="big-top"><span class="big-name">三队合计</span><span class="big-kicker">CapEx 压力</span></div>' +
      '<div class="big-metrics"><div class="big-metric"><span>厂房壳</span><b>' + fmt1(b.total.shell) + 'k</b></div>' +
      '<div class="big-metric"><span>旧机器基数</span><b>' + fmt1(b.total.machine_base) + 'k</b></div>' +
      '<div class="big-metric"><span>补齐机器</span><b>' + fmt1(b.total.fill_machine) + 'k</b></div>' +
      '<div class="big-metric"><span>补齐 CapEx</span><b>' + fmt0(b.total.fill_capex) + 'k€</b></div>' +
      '<div class="big-metric"><span>恢复 CapEx</span><b>' + fmt0(b.total.restore_capex) + 'k€</b></div>' +
      '<div class="big-metric"><span>维持 CapEx</span><b>' + fmt0(b.total.maint_capex) + 'k€</b></div></div>' +
      '<div class="big-foot">恢复 R2 产能仅 ' + fmt1(b.total.restore_machine) + 'k 机器 / ' + fmt0(b.total.restore_capex) +
      'k€；补齐合计 ' + fmt0(b.total.fill_capex) + 'k€，是恢复成本的 ' + fmt1(b.total.fill_capex / b.total.restore_capex) + ' 倍。</div></article>';
    set('bigThreeCards', html);
  }

  function renderForecast() {
    set('forecastBody', D.competitor_forecast.map(function (f) {
      var isGG = f.team === 'GoGoGo';
      return '<tr class="' + (isGG ? 'row-gg' : '') + '"><td><span class="team-name">' + s(f.team) + (isGG ? '<span class="team-flag gg">头号对手</span>' : '') +
        '</span></td><td>' + s(f.archetype) + '</td><td>' + s(f.machine) + '</td><td>' + s(f.price) + '</td><td>' + s(f.market) +
        '</td><td>' + s(f.risk) + '</td></tr>';
    }).join(''));
  }

  function shortScenarioLabel(sc) {
    if (sc === '基准') return '基准';
    if (sc.indexOf('高增') >= 0) return '需求高增';
    if (sc.indexOf('衰退') >= 0) return '衰退 / 价格战';
    return sc;
  }

  function renderRoutes() {
    var scenarios = [];
    D.routes.forEach(function (r) { if (scenarios.indexOf(r.scenario) < 0) scenarios.push(r.scenario); });
    if (!state.routeScenario || scenarios.indexOf(state.routeScenario) < 0) state.routeScenario = scenarios[0];
    set('routeTabs', scenarios.map(function (sc) {
      return '<button type="button" class="tab ' + (state.routeScenario === sc ? 'active' : '') + '" data-route-scen="' + s(sc) +
        '" role="tab" aria-selected="' + (state.routeScenario === sc ? 'true' : 'false') + '">' + s(shortScenarioLabel(sc)) + '</button>';
    }).join(''));
    var rows = D.routes.filter(function (r) { return r.scenario === state.routeScenario; });
    var colors = { A: '#8A98AD', B: '#0B7C7C', C: '#1A5FD0' };
    Charts.drawLineChart($('routesChart'), {
      labels: ['R3', 'R4', 'R5', 'R6', 'R7'],
      series: rows.map(function (r) {
        return {
          name: '路线 ' + r.route,
          values: [r.r3_profit, r.r4, r.r5, r.r6, r.r7],
          color: colors[r.route], width: r.route === 'C' ? 3 : 2, dash: r.route === 'A' ? '5 3' : null, showDots: true
        };
      }),
      height: 258, includeZero: true,
      yFmt: function (v) { return fmt0(v); },
      tipFmt: function (v) { return fmt2(v) + 'k€'; },
      aria: state.routeScenario + '情景：A/B/C 三条路线 R3 至 R7 每回合净利折线。'
    });
    set('routesBody', rows.map(function (r) {
      return '<tr class="' + (r.route === 'C' ? 'route-c' : '') + '"><td><b>路线 ' + s(r.route) + '</b>' + (r.route === 'C' ? ' <span class="chip truth">推荐候选</span>' : '') +
        '</td><td class="num">' + fmt0(r.r3_profit) + '</td><td class="num">' + fmt0(r.r4) + '</td><td class="num">' + fmt0(r.r5) +
        '</td><td class="num">' + fmt0(r.r6) + '</td><td class="num">' + fmt0(r.r7) + '</td><td class="num"><b>' + fmt0(r.r4_r7) +
        '</b></td><td class="num"><b>' + fmt0(r.r1_r7) + '</b></td><td class="num">' + fmt0(r.max_short) + '</td></tr>';
    }).join(''));
    set('routesFoot', '<span class="route-key"><i style="background:#8A98AD"></i>路线 A</span> &nbsp; ' +
      '<span class="route-key"><i style="background:#0B7C7C"></i>路线 B</span> &nbsp; ' +
      '<span class="route-key"><i style="background:#1A5FD0"></i>路线 C（推荐候选）</span> &nbsp; ｜ 口径：k€；每回合净利，非累计。' +
      '基准与高增下 C 的 R1–R7 累计最高；衰退/价格战下 A 最高、C 居中。是否扩产以 R3 结算后的门槛复核为准。');
  }

  function renderBenchmark() {
    var cm = D.cross_market;
    var meds = cm.market_summary.map(function (m) { return m.median_cumulative; }).sort(function (a, b) { return a - b; });
    var medOfMeds = meds[Math.floor(meds.length / 2)];
    var top = cm.top_markets[0];
    var q = cm.quantiles, pc = cm.percentiles, rec = cm.our_record, om = cm.our_market, bm = cm.benchmark_market;
    set('benchmarkStats', [
      { label: '我队 R2 累计 · 310 队', value: fmt0(rec.r2_cumulative) + 'k', note: '跨市场 P' + fmt1(pc.cumulative) + ' · 本市场第 ' + cm.our_rank_in_market + ' / 10' },
      { label: '市场 114 中位累计', value: fmt0(cm.our_market.median_cumulative) + 'k', note: '我队高于中位 +' + fmt0(rec.r2_cumulative - cm.our_market.median_cumulative) + 'k€' },
      { label: '31 市场中位的中位', value: fmt0(medOfMeds) + 'k', note: '最高 #' + top.market + ' ' + fmt1(top.median_cumulative) + 'k · 114 排 ' + om.rank_by_median_cumulative + '/31' },
      { label: '我队 R2 P 价格', value: fmt0(rec.r2_P_price) + '€', note: 'P' + fmt1(pc.p_price) + ' 分位 · 全市场中位 ' + fmt0(q.p_price.median) + '€' },
      { label: '我队 R2 广告投入', value: fmt0(rec.r2_ad) + 'k', note: 'P' + fmt1(pc.ad) + ' 分位 · 全市场中位 ' + fmt0(q.ad.median) + 'k€' }
    ].map(function (x) {
      return '<div class="bench-stat"><div class="bench-label">' + s(x.label) + '</div><div class="bench-value">' + s(x.value) +
        '</div><div class="bench-note">' + s(x.note) + '</div></div>';
    }).join(''));

    Charts.drawHistogram($('priceHistChart'), {
      bins: cm.histograms.p_price,
      markers: [
        { value: rec.r2_P_price, label: '我方 ' + fmt0(rec.r2_P_price) + '€', color: '#1A5FD0' },
        { value: q.p_price.median, label: '中位 ' + fmt0(q.p_price.median) + '€', color: '#B45309' }
      ],
      xTicks: [200, 250, 300, 350, 400, 500],
      xFmt: function (v) { return fmt0(v) + '€'; },
      binTip: function (b) { return b.from + '–' + b.to + '€：' + b.count + ' 队'; },
      height: 250, barColor: '#C5D7F3',
      aria: '跨市场 310 队 R2 Pylenol 价格直方图；我方 263€ 位于 P' + fmt1(pc.p_price) + ' 分位，全市场中位 275€。'
    });

    var rows = [];
    function pushMarket(m, note, cls) {
      rows.push('<tr class="' + (cls || '') + '"><td><b>市场 ' + s(m.market) + '</b></td><td class="num">' + fmt0(m.median_cumulative) +
        '</td><td class="num">' + fmt0(m.median_profit) + '</td><td class="num">' + fmt0(m.median_p_price) + '€</td><td>' + s(note) + '</td></tr>');
    }
    pushMarket(om, '本市场 · 我队第 ' + cm.our_rank_in_market + ' / ' + om.teams + ' · 中位累计排 ' + om.rank_by_median_cumulative + ' / 31', 'row-us');
    pushMarket(bm, '标杆对照市场 · 中位累计排 ' + bm.rank_by_median_cumulative + ' / 31', '');
    cm.top_markets.forEach(function (m) { pushMarket(m, '中位累计 #' + m.rank_by_median_cumulative + ' / 31', ''); });
    set('benchmarkBody', rows.join(''));
  }

  function renderMonitoring() {
    set('monitorBody', D.monitoring.map(function (m) {
      return '<tr><td><b>' + s(m.item) + '</b></td><td>' + s(m.fact) + '</td><td>' + s(m.gap) + '</td><td>' + s(m.rule) + '</td></tr>';
    }).join(''));
  }

  /* =====================================================================
   * 04 Interactive Sandbox
   * ===================================================================== */
  var CTRL_GROUPS = [
    {
      id: 'price', title: '定价 · 四市场 + 大客户', open: true, items: [
        { key: 'price_p_fi', label: 'P · 芬兰 €', min: 220, max: 320, step: 1 },
        { key: 'price_p_us', label: 'P · 美国 $', min: 320, max: 440, step: 1 },
        { key: 'price_r_fi', label: 'R · 芬兰 €', min: 200, max: 300, step: 1 },
        { key: 'price_r_us', label: 'R · 美国 $', min: 310, max: 430, step: 1 },
        { key: 'price_r_bulk', label: 'R · 大客户 €', min: 280, max: 360, step: 1, hint: '中标才计预付款' }
      ]
    },
    {
      id: 'capacity', title: '产能 · 分配 / 投资 / 提效', open: true, items: [
        { key: 'alloc_p', label: '产能分配 · P（%）', min: 30, max: 70, step: 0.5, derived: 'alloc_p' },
        { key: 'plant_inv', label: '厂房投资 千单位', min: 0, max: 140, step: 10 },
        { key: 'mach_inv', label: '机器投资 千单位', min: 0, max: 60, step: 10 },
        { key: 'op', label: '运营改进 / R&D k€', min: 100, max: 300, step: 10 }
      ]
    },
    {
      id: 'marketing', title: '营销 / 质量管控 / 客户关怀', open: false, items: [
        { key: 'ad_p_fi', label: '广告 P 芬兰 k€', min: 0, max: 500, step: 10 },
        { key: 'ad_p_us', label: '广告 P 美国 k€', min: 0, max: 400, step: 10 },
        { key: 'ad_r_fi', label: '广告 R 芬兰 k€', min: 0, max: 400, step: 10 },
        { key: 'ad_r_us', label: '广告 R 美国 k€', min: 0, max: 500, step: 10 },
        { key: 'qual_p', label: '质量 P k€', min: 200, max: 900, step: 10 },
        { key: 'qual_r', label: '质量 R k€', min: 100, max: 700, step: 10 },
        { key: 'care_p_fi', label: '关怀 P 芬兰 k€', min: 0, max: 250, step: 10 },
        { key: 'care_p_us', label: '关怀 P 美国 k€', min: 0, max: 200, step: 10 },
        { key: 'care_r_fi', label: '关怀 R 芬兰 k€', min: 0, max: 200, step: 10 },
        { key: 'care_r_us', label: '关怀 R 美国 k€', min: 0, max: 200, step: 10 },
        { key: 'care_r_bulk', label: '关怀 R 大客户 k€', min: 0, max: 60, step: 5 }
      ]
    },
    {
      id: 'finance', title: '融资 · 长贷变化与出货优先级', open: true, items: [
        { key: 'lt_change', label: '长期贷款变化 k€', min: -12000, max: 14000, step: 100, hint: '负值 = 还贷' },
        { key: 'prio_p', label: 'P 出货优先级', type: 'select', options: [['US', '美国优先'], ['FI', '芬兰优先']] },
        { key: 'prio_r', label: 'R 出货优先级', type: 'select', options: [['US', '美国优先'], ['FI', '芬兰优先']] }
      ]
    }
  ];
  var CTRL_BY_KEY = {};
  CTRL_GROUPS.forEach(function (g) {
    g.items.forEach(function (it) { CTRL_BY_KEY[it.key] = it; });
  });

  function ctrlHtml(it) {
    if (it.type === 'select') {
      return '<div class="ctrl-row"><div class="ctrl-label"><span>' + s(it.label) + '</span></div>' +
        '<select class="ctrl-select" data-key="' + it.key + '" aria-label="' + s(it.label) + '">' +
        it.options.map(function (o) { return '<option value="' + o[0] + '">' + s(o[1]) + '</option>'; }).join('') + '</select></div>';
    }
    return '<div class="ctrl-row"><div class="ctrl-label"><span>' + s(it.label) + '</span>' +
      (it.hint ? '<em>' + s(it.hint) + '</em>' : '') + '</div>' +
      '<div class="ctrl-range-row"><input type="range" data-key="' + it.key + '" data-kind="range" min="' + it.min + '" max="' + it.max +
      '" step="' + it.step + '" aria-label="' + s(it.label) + '"><input type="number" class="ctrl-num" data-key="' + it.key +
      '" data-kind="num" min="' + it.min + '" max="' + it.max + '" step="' + it.step + '" aria-label="' + s(it.label) + ' 数值"></div>' +
      (it.derived ? '<span class="ctrl-derived" data-derived="' + it.derived + '"></span>' : '') + '</div>';
  }

  function renderControls() {
    set('controlsBody', CTRL_GROUPS.map(function (g) {
      return '<details class="ctrl-section" ' + (g.open ? 'open' : '') + '><summary>' + s(g.title) + '</summary><div class="controls-grid">' +
        g.items.map(ctrlHtml).join('') + '</div></details>';
    }).join(''));
    syncControls();
  }

  function syncControls() {
    var root = $('controlsBody');
    if (!root) return;
    root.querySelectorAll('[data-key]').forEach(function (el) {
      var k = el.getAttribute('data-key');
      if (state.dec[k] !== undefined) el.value = state.dec[k];
    });
    updateDerived();
  }

  function updateDerived() {
    document.querySelectorAll('[data-derived="alloc_p"]').forEach(function (el) {
      el.textContent = 'R 自动分配 ' + fmt1(100 - Number(state.dec.alloc_p)) + '%';
    });
  }

  function renderScenarioSelect() {
    var sel = $('scenarioSelect');
    if (!sel) return;
    sel.innerHTML = D.model.scenario_order.map(function (sid) {
      return '<option value="' + sid + '">' + s(engine.scenarios[sid].label) + '</option>';
    }).join('');
    updateScenarioUI();
  }

  function updateScenarioUI() {
    var sel = $('scenarioSelect');
    if (sel) sel.value = state.scenario;
    var sc = engine.scenarios[state.scenario];
    set('scenarioNote', '芬兰 P×' + sc.fi_p_mult + ' · R×' + sc.fi_r_mult + ' · 竞争 ' + sc.fi_comp + ' ｜ 美国 ' + sc.us_p_market + '/' + sc.us_r_market +
      ' · 竞争 ' + sc.us_comp + ' · ref ' + fmt0(sc.us_ref_p * 100) + '%');
  }

  function renderPresetBar() {
    set('presetBar', D.presets.map(function (p) {
      return '<button type="button" class="preset-btn ' + (state.preset === p.id ? 'active' : '') + '" data-preset="' + p.id +
        '" title="' + s(p.desc) + '"><b>' + s(p.label) + '</b><small>' + s(p.desc) + '</small></button>';
    }).join(''));
  }

  function applyPreset(id, keepBid) {
    var p = D.presets.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    var merged = Object.assign({}, D.model.baseline.decision, p.dec);
    state.dec = engine.makeDecision(merged);
    state.dec.alloc_r = 100 - Number(state.dec.alloc_p);
    state.scenario = p.scenario || 'base_fi700';
    state.preset = id;
    if (!keepBid) state.bidWon = false;
    $('bidWon').checked = state.bidWon;
    renderPresetBar();
    syncControls();
    updateScenarioUI();
    renderSandbox();
  }

  function sandboxKpi(label, value, unit, note, tone) {
    return '<article class="kpi-card ' + (tone || '') + '"><div class="kpi-top"><span class="kpi-label">' + s(label) +
      '</span><span class="kpi-chip">实时联动</span></div><div class="kpi-value">' + value + '<span class="kpi-unit">' + s(unit) +
      '</span></div><div class="kpi-note">' + note + '</div></article>';
  }

  function renderSandbox() {
    var scen = engine.scenarios[state.scenario];
    var r = engine.simulate(state.dec, scen, state.bidWon);
    var b = state.bidWon ? engine.simulate(BASE_DEC, scen, true) : BASE_RESULTS[state.scenario];
    var dProfit = r.profit - b.profit;
    var hasShort = r.short > 0.005;

    /* Risk banner */
    var riskCls = '', riskIcon = '✓', riskTitle = '', riskText = '';
    if (hasShort) {
      riskCls = 'danger'; riskIcon = '!';
      riskTitle = '财务预警：触发短贷 ' + fmt2(r.short) + 'k€';
      riskText = '短贷利率 ' + fmt2(r.rate) + '% · 短贷利息 ' + fmt2(r.st_interest) + 'k€ · 期末现金被补至最低现金 ' + fmt2(r.cash_end) +
        'k€。调整长贷、价格、投资或成本，把缺口补上。';
    } else if (r.cash_end < 800) {
      riskCls = 'warn'; riskIcon = '△';
      riskTitle = '现金安全垫偏薄：期末现金 ' + fmt2(r.cash_end) + 'k€';
      riskText = '尚未触发短贷（最低现金 ' + fmt0(C.MIN_CASH) + 'k€），但缓冲低于 800k€；权益比 ' + pct(r.eq_ratio * 100) + '，利率 ' + fmt2(r.rate) + '%。';
    } else {
      riskTitle = '零短贷 · 现金安全垫 ' + fmt2(r.cash_end) + 'k€';
      riskText = '权益比 ' + pct(r.eq_ratio * 100) + ' · 长期利率 ' + fmt2(r.rate) + '% · 短贷 0；最低现金 ' + fmt0(C.MIN_CASH) + 'k€ 未触发。';
    }
    if (state.scenario === 'us_fail') riskText += ' 当前为「美国失效」情景：美国需求 0，固定投入与长贷利息仍发生。';
    if (state.bidWon) riskText += ' 已计入大客户 10% 预付款 ' + fmt2(r.prepay) + 'k€。';
    set('riskBanner', '<div class="risk-banner ' + riskCls + '"><div class="rb-icon">' + riskIcon + '</div><div><b>' + s(riskTitle) + '</b><span>' + s(riskText) + '</span></div></div>');

    /* KPIs */
    var dCls = dProfit >= 0 ? 'up' : 'down';
    var deltaTxt = Math.abs(dProfit) < 0.005 ? '±0.00' : sign(dProfit);
    set('sandboxKpis', [
      sandboxKpi('R3 本回合净利', fmt2(r.profit), 'k€', '相对 v1.2 同情景 <span class="' + dCls + '">' + deltaTxt + 'k€</span> · 净利率 ' + pct(r.net_margin), ''),
      sandboxKpi('期末现金', fmt2(r.cash_end), 'k€', '长贷期末 ' + fmt0(r.lt_end) + 'k€ · 现金桥闭合', 'tone-teal'),
      sandboxKpi('股东回报 ROE', r.roe == null ? '—' : fmt2(r.roe), '%', '权益比 ' + pct(r.eq_ratio * 100) + ' · ROCE ' + pct(r.roce), ''),
      sandboxKpi('长期利率 · 短贷', fmt2(r.rate), '%', hasShort ? '<span class="down">短贷 ' + fmt2(r.short) + 'k€</span> · 短贷利息 ' + fmt2(r.st_interest) + 'k€' : '短贷 0 · 长贷利息 ' + fmt2(r.lt_interest) + 'k€', hasShort ? 'tone-rose' : 'tone-amber')
    ].join(''));

    /* Profit structure */
    var maxAbs = Math.max(Math.abs(r.revenue), Math.abs(r.profit), 1);
    var stRows = [
      ['营业收入', r.revenue, 'pos', false],
      ['可变成本', -r.variable_cost, 'neg', false],
      ['毛利', r.gross_profit, 'pos', true],
      ['营销+杂项', -(r.marketing + r.misc), 'neg', false],
      ['EBITDA', r.ebitda, 'pos', true],
      ['折旧', -r.depreciation, 'neg', false],
      ['EBIT', r.ebit, 'pos', true],
      ['利息与税', r.int_income - r.lt_interest - r.st_interest - r.tax, 'neutral', false],
      ['净利润', r.profit, r.profit >= 0 ? 'pos' : 'neg', true]
    ];
    set('profitStructure', stRows.map(function (row) {
      var v = row[1], cls = row[2], total = row[3];
      var w = clamp(Math.abs(v) / maxAbs * 100, 1.2, 100);
      var val = v < 0 ? '−' + fmt0(-v) : fmt0(v);
      return '<div class="st-row ' + (total ? 'is-total' : '') + '"><span class="st-label">' + row[0] + '</span><div class="st-track"><div class="st-fill ' + cls +
        '" style="width:' + w.toFixed(1) + '%"></div></div><span class="st-val ' + (v < 0 ? 'neg' : '') + '">' + val + '</span></div>';
    }).join(''));
    set('profitMarginNote', '净利率 ' + pct(r.net_margin) + ' · 毛利率 ' + pct(r.gross_margin));

    /* Cash bridge */
    var cb = r.cash_bridge;
    var wc = cb.delta_ar + cb.end_inv + cb.delta_ap;
    var fin = cb.lt_change + cb.prepay + cb.short;
    var wfItems = [
      { label: '期初现金', value: cb.opening, type: 'total' },
      { label: '净利润', value: cb.profit, type: 'delta' },
      { label: '折旧', value: cb.depreciation, type: 'delta' },
      { label: '营运资本', value: wc, type: 'delta' },
      { label: 'CapEx', value: cb.capex, type: 'delta' },
      { label: '融资/短贷', value: fin, type: 'delta' },
      { label: '期末现金', value: cb.closing, type: 'total' }
    ];
    var bridgeErr = (cb.opening + cb.profit + cb.depreciation + wc + cb.capex + fin) - cb.closing;
    set('cashNote', '7 项聚合 · 闭合误差 ' + fmt2(bridgeErr) + 'k€');
    Charts.drawWaterfall($('cashBridge'), {
      items: wfItems, height: 258, valueFmt: function (v) { return fmt0(v); },
      aria: '现金桥：期初现金 ' + fmt2(cb.opening) + 'k€，加净利、折旧、营运资本、CapEx 与融资后到期末现金 ' + fmt2(cb.closing) + 'k€。'
    });

    /* Price sensitivity */
    var pricePts = [220, 235, 250, 265, 280, 295, 310, 325, 340];
    var priceProfits = pricePts.map(function (p) {
      var d = Object.assign({}, state.dec, { price_p_fi: p });
      return engine.simulate(d, scen, state.bidWon).profit;
    });
    var bestPi = 0;
    priceProfits.forEach(function (v, i) { if (v > priceProfits[bestPi]) bestPi = i; });
    Charts.drawLineChart($('priceCurve'), {
      labels: pricePts.map(String),
      series: [{ name: '净利', values: priceProfits, color: '#1A5FD0', width: 2.5, showDots: true, area: true }],
      height: 204, includeZero: false,
      yFmt: function (v) { return fmt0(v); }, tipFmt: function (v) { return fmt2(v) + 'k€'; },
      refLine: state.showBaseline ? { value: b.profit, label: 'v1.2 基准 ' + fmt0(b.profit), color: '#B45309' } : null,
      aria: 'P 芬兰价格从 220 到 340 欧元的净利敏感曲线；当前 ' + fmt0(state.dec.price_p_fi) + '€，扫描峰值 ' + pricePts[bestPi] + '€。'
    });
    set('priceCurveFoot', '当前 P 芬兰 ' + fmt0(state.dec.price_p_fi) + '€ · 扫描峰值 ' + pricePts[bestPi] + '€ → 净利 ' + fmt2(priceProfits[bestPi]) + 'k€');

    /* Ad sensitivity */
    var adPts = [0, 100, 200, 250, 300, 400, 500];
    var adProfits = adPts.map(function (a) {
      var d = Object.assign({}, state.dec, { ad_r_us: a });
      return engine.simulate(d, scen, state.bidWon).profit;
    });
    var bestAi = 0;
    adProfits.forEach(function (v, i) { if (v > adProfits[bestAi]) bestAi = i; });
    Charts.drawLineChart($('adCurve'), {
      labels: adPts.map(String),
      series: [{ name: '净利', values: adProfits, color: '#0B7C7C', width: 2.5, showDots: true, area: true }],
      height: 204, includeZero: false,
      yFmt: function (v) { return fmt0(v); }, tipFmt: function (v) { return fmt2(v) + 'k€'; },
      refLine: state.showBaseline ? { value: b.profit, label: 'v1.2 基准 ' + fmt0(b.profit), color: '#B45309' } : null,
      aria: 'R 美国广告从 0 到 500k€ 的净利敏感曲线；当前 ' + fmt0(state.dec.ad_r_us) + 'k€，扫描峰值 ' + adPts[bestAi] + 'k€。'
    });
    set('adCurveFoot', '当前 R 美国广告 ' + fmt0(state.dec.ad_r_us) + 'k€ · 扫描峰值 ' + adPts[bestAi] + 'k€ → 净利 ' + fmt2(adProfits[bestAi]) + 'k€');

    /* Scenario bars */
    var scRows = D.model.scenario_order.map(function (sid) {
      var res = engine.simulate(state.dec, engine.scenarios[sid], state.bidWon);
      return { sid: sid, res: res, label: engine.scenarios[sid].label };
    });
    var maxSc = Math.max.apply(null, scRows.map(function (x) { return Math.abs(x.res.profit); })) || 1;
    set('scenarioBars', scRows.map(function (x) {
      var short = x.res.short > 0.005;
      var w = clamp(Math.abs(x.res.profit) / maxSc * 100, 2, 100);
      var active = x.sid === state.scenario;
      return '<button type="button" class="sc-row ' + (active ? 'active ' : '') + (short ? 'has-short' : '') + '" data-scen="' + x.sid +
        '" aria-pressed="' + (active ? 'true' : 'false') + '" title="' + s(x.label) + ' · 点击切换情景">' +
        '<span class="sc-row-main"><span class="sc-topline"><span class="sc-name">' + s(x.label.split('：')[0]) + '</span>' +
        (short ? '<span class="sc-warn">短贷 ' + fmt0(x.res.short) + 'k</span>' : '') + '</span><span class="sc-track"><span class="sc-fill" style="width:' +
        w.toFixed(1) + '%"></span></span></span><span class="sc-val">' + fmt0(x.res.profit) + '</span></button>';
    }).join(''));

    /* Detail grid */
    var util = r.capacity > 0 ? (r.prod_p + r.prod_r) / r.capacity * 100 : 0;
    var sharePfi = r.demand_p_fi / (C.FI_MARKET_P_R2 * scen.fi_p_mult) * 100;
    var shareRfi = r.demand_r_fi / (C.FI_MARKET_R_R2 * scen.fi_r_mult) * 100;
    var details = [
      ['有效产能', fmt2(r.capacity) + 'k', 'P 产 ' + fmt2(r.prod_p) + 'k · R 产 ' + fmt2(r.prod_r) + 'k · 利用率 ' + fmt1(util) + '%'],
      ['Pylenol 销量', fmt2(r.sell_p_fi + r.sell_p_us) + 'k', '芬兰 ' + fmt2(r.sell_p_fi) + 'k · 美国 ' + fmt2(r.sell_p_us) + 'k'],
      ['Revitalox 销量', fmt2(r.sell_r_fi + r.sell_r_us) + 'k', '芬兰 ' + fmt2(r.sell_r_fi) + 'k · 美国 ' + fmt2(r.sell_r_us) + 'k'],
      ['期末库存', fmt2(r.inv_p + r.inv_r) + 'k', 'P ' + fmt2(r.inv_p) + 'k · R ' + fmt2(r.inv_r) + 'k · 价值 ' + fmt0(r.end_inv_val) + 'k€'],
      ['芬兰 P 需求份额', pct(sharePfi), '需求 ' + fmt2(r.demand_p_fi) + 'k · 美国需求 ' + fmt2(r.demand_p_us) + 'k'],
      ['芬兰 R 需求份额', pct(shareRfi), '需求 ' + fmt2(r.demand_r_fi) + 'k · 美国需求 ' + fmt2(r.demand_r_us) + 'k'],
      ['营销 + 关怀', fmt0(r.marketing) + 'k€', '含固定研究费 ' + fmt0(C.RESEARCH) + 'k€；质量/运营另计'],
      ['工资 + 解雇', fmt0(r.wage + r.dismissal) + 'k€', '员工 ' + fmt1(r.workers) + ' 人 · 解雇补偿 ' + fmt1(r.dismissal) + 'k€'],
      ['长期贷款期末', fmt0(r.lt_end) + 'k€', '变化 ' + sign(state.dec.lt_change, 0) + 'k€ · 利率 ' + fmt2(r.rate) + '%'],
      ['大客户预付款', fmt1(r.prepay) + 'k€', '中标 ' + (state.bidWon ? '是' : '否') + ' · 仅计 10% 预付，不含 R4 交付']
    ];
    set('sandboxDetail', details.map(function (d) {
      return '<div class="detail-item"><div class="detail-label">' + s(d[0]) + '</div><div class="detail-value">' + s(d[1]) +
        '</div><div class="detail-note">' + s(d[2]) + '</div></div>';
    }).join(''));
  }

  var sandboxQueued = false;
  function queueSandbox() {
    if (sandboxQueued) return;
    sandboxQueued = true;
    requestAnimationFrame(function () {
      sandboxQueued = false;
      renderSandbox();
    });
  }

  /* =====================================================================
   * 05 Model & Sources
   * ===================================================================== */
  function renderModel() {
    var plantR3 = S.plant_cap * (1 - C.PLANT_DEP);
    var machR3 = S.mach_cap * (1 - C.MACH_DEP);
    var formulas = [
      {
        title: '需求份额 · 锚定弹性', tag: '官方 + 校准',
        expr: 'odds_i = odds_R2 × (P/P_R2)^βp × (A/A_R2)^βa\n         × (C/C_R2)^βc × (Q/Q_R2)^βq ÷ competition\nshare_i = odds_i / (1 + odds_i)',
        desc: '芬兰 P/R 以 R2 实际需求与份额为锚；美国按 ref_share/(1−ref_share) 转 odds，价格 ÷ FX(' + C.FX + ') 后与参照价比较。β 为校准/显式假设，见参数表。'
      },
      {
        title: '需求与出货分配', tag: '产能约束',
        expr: '有效产能 = min(厂房净额, 旧机器基数 + 机器投资)\n产量_P = 有效产能 × alloc_P；产量_R = 有效产能 × (1 − alloc_P)\n美国优先：先卖 min(产量, 需求_US)，余量再卖芬兰',
        desc: 'R3 基准有效产能 ' + fmt2(plantR3) + 'k（厂房壳）对比旧机器 ' + fmt2(machR3) + 'k；不买机器时被旧机器卡住。'
      },
      {
        title: '生产效率与人工', tag: 'R2 实测校准',
        expr: 'eff_P = ' + fmt2(C.EFF_P_R2) + ' + ' + C.EFF_ALPHA + ' × (' + C.EFF_SCALE + ' × op^' + C.EFF_POWER + ' − ' + fmt2(C.EFF_P_R2) + ')\neff_R = eff_P × 26/33\n工资 = 人数 × ' + C.WAGE_BASE + ' × ' + C.WAGE_MULT_3SHIFT.toFixed(4) + '；解雇 = max(0, 留存 − 人数) × ' + C.WAGE_BASE + ' × ' + C.DISMISS_RATE,
        desc: 'R2 实测效率 P 2.6340 / R 2.0753；R 效率 = P × 26/33。人数 = prod_P/eff_P + prod_R/eff_R；留存为上期人数 × 0.90。'
      },
      {
        title: '成本、CapEx 与折旧', tag: 'R3 官方参数',
        expr: '原料 = prod_P × ' + C.RAW_P.toFixed(2) + ' + prod_R × ' + C.RAW_R.toFixed(2) + '\n运输 = 芬兰销量 × ' + C.TR_FI.toFixed(2) + ' + 美国销量 × ' + C.TR_US.toFixed(2) + '\nCapEx = 厂房 × ' + C.PLANT_CAPEX + ' + 机器 × ' + C.MACH_CAPEX.toFixed(2) + '\n折旧 = 期初厂房净额×5% + 期初机器净额×25% + 新机器×106.6×25%',
        desc: '固定研究费 ' + C.RESEARCH + 'k€、行政 ' + C.ADMIN + 'k€、库存持有 ' + C.HOLD_UNIT + '€/单位。厂房投资当年不增产能，R4 才生效。'
      },
      {
        title: '现金桥与短贷触发', tag: '平台口径',
        expr: 'cash_pre = 期初现金 + 净利 + 折旧 − Δ应收 − 期末存货 + Δ应付\n           − CapEx + Δ长贷 + 预付款\nshort = max(0, ' + C.MIN_CASH + ' − cash_pre)；cash_end = cash_pre + short',
        desc: '应收 = 收入 × 30/365；应付 = 原料 × 30/365；预付款仅在大客户中标时计 35k × 价格 × 10%。短贷把现金补到最低 300k€。'
      },
      {
        title: '动态利率曲线', tag: '6 样本拟合',
        expr: 'rate = min(15%, max(2%, 17.0235968 × exp(−4.515 × equity_ratio) + 1.00%))\nequity_ratio = equity_end / assets_end',
        desc: '6 个清洁样本拟合，RMSE 0.168pp；R2 异常高杠杆队不进曲线。权益比越低，利率非线性上升；高杠杆段外推误差放大。'
      },
      {
        title: '税息、净利与回报', tag: '平台口径',
        expr: 'pretax = EBIT + 利息收入 − 长贷利息 − 短贷利息\ntax = max(0, ' + fmt0(C.TAX_RATE * 100) + '% × pretax)；净利 = pretax − tax\nROE = 净利 / 平均权益；ROCE = EBIT / 平均资本',
        desc: '短贷利率 = 基准利率曲线 + ' + C.SHORT_PREMIUM + 'pp；现金收益 ' + (C.CASH_YIELD * 100).toFixed(1) + '%。ROE / ROCE 采用期初期末平均口径。'
      },
      {
        title: '联立迭代与平账', tag: '数值校验',
        expr: '循环 ≤300 次：短贷 → 利率 → 利息 → 税 → 净利，直到 |Δ净利| < 1e-10\n资产 = 厂房净额 + 机器净额 + 存货 + 应收 + 现金',
        desc: 'JS 沙盘与 Python 校准模型逐式对应；六情景净利/现金/短贷对账误差 < 0.01k€；资产负债表平衡误差 0、现金桥闭合误差 0。'
      }
    ];
    set('formulaGrid', formulas.map(function (f) {
      return '<article class="formula-card"><div class="formula-top"><span class="formula-title">' + s(f.title) + '</span><span class="formula-tag">' + s(f.tag) +
        '</span></div><pre class="formula-expr">' + s(f.expr) + '</pre><p class="formula-desc">' + s(f.desc) + '</p></article>';
    }).join(''));

    /* Params table */
    var pRows = D.model.params.map(function (p) {
      var val;
      if (typeof p.value === 'number') {
        val = Number.isInteger(p.value) ? String(p.value) : num(p.value, Math.min(4, Math.max(2, String(p.value).split('.')[1] ? String(p.value).split('.')[1].length : 0)));
      } else val = p.value;
      return '<tr><td><span class="chip muted">' + s(p.group) + '</span></td><td><b>' + s(p.name) + '</b></td><td class="num">' + s(val) +
        '</td><td>' + s(p.unit) + '</td><td>' + s(p.source) + '</td></tr>';
    }).join('');
    set('paramsTable', '<thead><tr><th>分组</th><th>参数</th><th class="num">取值</th><th>单位</th><th>出处 / 性质</th></tr></thead><tbody>' + pRows + '</tbody>');

    /* Scenario defs */
    set('scenarioDefsTable', '<thead><tr><th>情景</th><th class="num">芬兰 P×</th><th class="num">芬兰 R×</th><th class="num">芬兰竞争</th><th class="num">美国 P/R</th><th class="num">美国竞争</th><th class="num">ref P/R</th></tr></thead><tbody>' +
      D.model.scenario_order.map(function (sid) {
        var d = engine.scenarios[sid];
        return '<tr class="' + (sid === 'base_fi700' ? 'row-us' : '') + '"><td><b>' + s(d.label) + '</b></td><td class="num">' + d.fi_p_mult + '</td><td class="num">' + d.fi_r_mult +
          '</td><td class="num">' + d.fi_comp + '</td><td class="num">' + d.us_p_market + ' / ' + d.us_r_market + '</td><td class="num">' + d.us_comp +
          '</td><td class="num">' + fmt0(d.us_ref_p * 100) + '% / ' + fmt0(d.us_ref_r * 100) + '%</td></tr>';
      }).join('') + '</tbody>');

    /* Rate penalty */
    var shifts = [];
    var byShift = {};
    D.model.rate_penalty.forEach(function (x) {
      if (shifts.indexOf(x.shift) < 0) shifts.push(x.shift);
      if (!byShift[x.shift]) byShift[x.shift] = {};
      byShift[x.shift][x.scenario] = x;
    });
    var cols = ['base_fi700', 'headwind', 'race', 'severe', 'us_fail'];
    set('ratePenaltyTable', '<thead><tr><th>再上浮</th>' + cols.map(function (cid) { return '<th class="num">' + s(engine.scenarios[cid].label.split('：')[0]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      shifts.map(function (sh) {
        return '<tr class="' + (sh === 0 ? 'row-us' : '') + '"><td><b>+' + fmt1(sh) + 'pp</b></td>' + cols.map(function (cid) {
          var x = byShift[sh][cid];
          return '<td class="num">' + fmt0(x.profit) + (x.short > 0.5 ? '<small style="color:var(--rose);font-weight:600">短贷 ' + fmt0(x.short) + '</small>' : '') + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody>');

    /* Ref share */
    set('refShareTable', '<thead><tr><th class="num">ref_share</th><th class="num">基准净利</th><th class="num">期末现金</th><th class="num">短贷</th><th>判读</th></tr></thead><tbody>' +
      D.model.ref_share_sensitivity.map(function (x) {
        var isBase = x.ref_share === 10;
        return '<tr class="' + (isBase ? 'row-us' : '') + '"><td class="num"><b>' + x.ref_share + '%</b></td><td class="num">' + fmt2(x.profit) + '</td><td class="num">' +
          fmt2(x.cash) + '</td><td class="num">' + fmt2(x.short) + '</td><td>' + (isBase ? '基准假设（无 A 类锚点）' : (x.short > 0 ? '触发短贷' : '仍零短贷 · 敏感性')) + '</td></tr>';
      }).join('') + '</tbody>');

    /* Limits */
    var ref5 = D.model.ref_share_sensitivity[0];
    var ref75 = D.model.ref_share_sensitivity[1];
    var limits = [
      { title: '美国参考份额', tag: '无 A 类锚点', text: 'ref_share 10% 是显式假设；5% / 7.5% 时净利 ' + fmt2(ref5.profit) + ' / ' + fmt2(ref75.profit) + 'k€、仍零短贷。5% 是整页最重要的不确定性之一。' },
      { title: '美国总需求', tag: '情景假设', text: '基准 700/707 不是官方预测；页面上限 900/990 仅作上行情景；R3 结算后按实际销量与库存重新校准。' },
      { title: '芬兰新竞品', tag: '仅定性', text: '官方只述欧洲新止痛药、芬兰饱和、长期并存；无价格/质量/份额定量，竞争乘数 1.15 是假设。' },
      { title: '需求弹性 β', tag: '校准 + 假设', text: '芬兰锚定 R2 实际；美国 P −3.0 / R −2.5 与广告/关怀/质量为显式假设，不是平台公布参数。' },
      { title: '跨回合滞后', tag: '结构限制', text: '广告、质量、客户关怀只计当期，不含历史投放记忆；对手反应也不进入需求函数。' },
      { title: '对手行为', tag: '概率判断', text: '竞对预测基于历史原型与权重，不是博弈均衡；对手可能突然降价、扩产或加码大客户订单。' },
      { title: '大客户订单', tag: '未建模尾部', text: '35k R 大客户中标概率未知；沙盘开关只计 10% 预付款，不建模 R4 交付挤占产能与违约风险。' },
      { title: '利率与高杠杆', tag: '外推误差', text: '利率曲线由 6 个清洁样本拟合；权益比极低时触及 15% 上限，高杠杆队外推误差放大。' },
      { title: '外包 / 美国本地生产', tag: '无字段', text: 'R3 官方 43 行没有外包或美国本地生产字段；沙盘不提供相关旋钮，避免编造参数。' },
      { title: 'R&D 与运营提效', tag: '口径区分', text: '平台研发费固定 200k€ 计入营销；控件 op 是运营改进，只通过效率公式影响产出，不是研发弹性。' }
    ];
    set('limitsGrid', limits.map(function (l) {
      return '<article class="limit-card"><div class="limit-head"><b>' + s(l.title) + '</b><span class="limit-tag">' + s(l.tag) +
        '</span></div><p class="limit-text">' + s(l.text) + '</p></article>';
    }).join(''));

    /* Sources */
    set('sourcesTable', '<thead><tr><th>文件</th><th>口径</th><th>覆盖 / 用途</th><th>路径（相对根）</th><th>SHA-256</th><th>更新</th></tr></thead><tbody>' +
      D.sources.map(function (src) {
        return '<tr><td><span class="source-name">' + s(src.name) + '</span><small>' + fmt1(src.bytes / 1024) + ' KB</small></td><td>' + s(src.kind) +
          '</td><td>' + s(src.scope) + '</td><td><span class="source-path">' + s(src.path) + '</span></td><td><span class="hash" title="' +
          s(src.sha256) + '">' + s(src.sha256.slice(0, 12)) + '…</span></td><td class="num" style="font-size:10px">' + s(src.updated) + '</td></tr>';
      }).join('') + '</tbody>');

    /* Glossary */
    set('glossaryCard', '<div class="card-kicker">口径词典</div><h3>读图前先对齐五个词</h3><div class="glossary-grid">' +
      D.glossary.map(function (g) {
        return '<div class="glossary-item"><div class="glossary-term">' + s(g.term) + '</div><div class="glossary-def">' + s(g.def) + '</div></div>';
      }).join('') + '</div>');
  }

  /* =====================================================================
   * Global interactions
   * ===================================================================== */
  function bindEvents() {
    /* Tabs */
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-traj],[data-version],[data-row-filter],[data-route-scen],[data-preset],[data-scen],[data-goto],[data-version-jump]') : null;
      if (!t) return;
      if (t.hasAttribute('data-traj')) {
        state.traj = t.getAttribute('data-traj');
        renderTrajectory();
      } else if (t.hasAttribute('data-version')) {
        selectVersion(t.getAttribute('data-version'));
      } else if (t.hasAttribute('data-version-jump')) {
        selectVersion(t.getAttribute('data-version-jump'));
      } else if (t.hasAttribute('data-row-filter')) {
        state.rowFilter = t.getAttribute('data-row-filter');
        renderRows();
      } else if (t.hasAttribute('data-route-scen')) {
        state.routeScenario = t.getAttribute('data-route-scen');
        renderRoutes();
      } else if (t.hasAttribute('data-preset')) {
        applyPreset(t.getAttribute('data-preset'), false);
      } else if (t.hasAttribute('data-scen')) {
        var sid = t.getAttribute('data-scen');
        state.scenario = sid;
        state.preset = null;
        renderPresetBar();
        updateScenarioUI();
        renderSandbox();
      } else if (t.hasAttribute('data-goto')) {
        var el = $(t.getAttribute('data-goto'));
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (el.focus) setTimeout(function () { el.focus({ preventScroll: true }); }, 350);
        }
      }
    });

    /* Rows search */
    var search = $('rowsSearch');
    if (search) search.addEventListener('input', function () {
      state.rowsQuery = search.value || '';
      renderRows();
    });

    /* Reset */
    var reset = $('resetSandbox');
    if (reset) reset.addEventListener('click', function () {
      state.showBaseline = true;
      var sb = $('showBaseline');
      if (sb) sb.checked = true;
      applyPreset('v12', false);
    });

    /* Scenario select */
    var sel = $('scenarioSelect');
    if (sel) sel.addEventListener('change', function () {
      state.scenario = sel.value;
      state.preset = null;
      renderPresetBar();
      updateScenarioUI();
      renderSandbox();
    });

    /* Toggles */
    var bid = $('bidWon');
    if (bid) bid.addEventListener('change', function () {
      state.bidWon = bid.checked;
      queueSandbox();
    });
    var baseT = $('showBaseline');
    if (baseT) baseT.addEventListener('change', function () {
      state.showBaseline = baseT.checked;
      queueSandbox();
    });

    /* Controls */
    var body = $('controlsBody');
    if (body) {
      body.addEventListener('input', function (e) {
        var t = e.target;
        var key = t.getAttribute && t.getAttribute('data-key');
        if (!key) return;
        var cfg = CTRL_BY_KEY[key];
        if (!cfg || cfg.type === 'select') return;
        var raw = parseFloat(t.value);
        if (!isFinite(raw)) return;
        var v = clamp(raw, cfg.min, cfg.max);
        state.dec[key] = v;
        if (key === 'alloc_p') state.dec.alloc_r = 100 - v;
        body.querySelectorAll('[data-key="' + key + '"]').forEach(function (el) {
          if (el !== t) el.value = v;
        });
        if (state.preset) {
          state.preset = null;
          renderPresetBar();
        }
        updateDerived();
        queueSandbox();
      });
      body.addEventListener('change', function (e) {
        var t = e.target;
        var key = t.getAttribute && t.getAttribute('data-key');
        if (!key) return;
        var cfg = CTRL_BY_KEY[key];
        if (!cfg) return;
        if (cfg.type === 'select') {
          state.dec[key] = t.value;
          if (state.preset) { state.preset = null; renderPresetBar(); }
          queueSandbox();
          return;
        }
        var raw = parseFloat(t.value);
        if (!isFinite(raw)) raw = state.dec[key];
        var v = clamp(raw, cfg.min, cfg.max);
        state.dec[key] = v;
        if (key === 'alloc_p') state.dec.alloc_r = 100 - v;
        t.value = v;
        body.querySelectorAll('[data-key="' + key + '"]').forEach(function (el) { el.value = v; });
        updateDerived();
        queueSandbox();
      });
    }

    /* Tooltip */
    var tip = $('chartTip');
    function showTip(e) {
      if (!tip) return;
      var el = e.target && e.target.closest ? e.target.closest('[data-tip]') : null;
      if (!el) {
        tip.classList.remove('show');
        return;
      }
      tip.textContent = el.getAttribute('data-tip');
      tip.classList.add('show');
      var w = tip.offsetWidth, h = tip.offsetHeight;
      var x = clamp(e.clientX + 14, 8, window.innerWidth - w - 8);
      var y = e.clientY - h - 12;
      if (y < 8) y = e.clientY + 16;
      tip.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    }
    document.addEventListener('pointermove', showTip, { passive: true });
    document.addEventListener('pointerdown', showTip, { passive: true });
    document.addEventListener('pointerleave', function () { if (tip) tip.classList.remove('show'); });
    window.addEventListener('scroll', function () { if (tip) tip.classList.remove('show'); }, { passive: true });

    /* Scroll UI */
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var y = window.scrollY || window.pageYOffset || 0;
        var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        var prog = $('topProgress');
        if (prog) prog.style.width = clamp(y / max * 100, 0, 100).toFixed(2) + '%';
        var topBtn = $('toTop');
        if (topBtn) topBtn.classList.toggle('show', y > 540);
        var cur = 'overview';
        ['overview', 'lineage', 'competitors', 'sandbox', 'model'].forEach(function (id) {
          var el = $(id);
          if (el && el.offsetTop <= y + 150) cur = id;
        });
        document.querySelectorAll('#siteNav a').forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + cur);
        });
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* Resize: redraw pixel-based SVG charts */
    var rzTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(rzTimer);
      rzTimer = setTimeout(function () {
        renderTrajectory();
        renderR2Bridge();
        renderScatter();
        renderCapacity();
        renderRoutes();
        renderBenchmark();
        renderSandbox();
      }, 180);
    });
  }

  /* =====================================================================
   * Init
   * ===================================================================== */
  function init() {
    renderHero();
    renderStatus();
    renderKpis();
    renderOverviewExtras();
    renderTrajectory();
    renderR2Bridge();
    renderLineage();
    renderVersionRail();
    renderVersionDetail();
    renderRows();
    renderTeamTable();
    renderScatter();
    renderCapacity();
    renderBigThree();
    renderForecast();
    renderRoutes();
    renderBenchmark();
    renderMonitoring();
    renderPresetBar();
    renderControls();
    renderScenarioSelect();
    renderModel();
    renderChrome();
    renderSandbox();
    bindEvents();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
