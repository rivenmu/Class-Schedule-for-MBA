/*
 * 决策看板 · 轻量 SVG 图表（无外部依赖，自适应当前容器宽度）
 * 所有图表在容器宽度变化时由 app.js 重新绘制，保证 360px 手机上文字仍是真实像素字号。
 */
(function (root) {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function niceTicks(min, max, count) {
    if (min === max) { min -= 1; max += 1; }
    var span = max - min;
    var step = Math.pow(10, Math.floor(Math.log10(span / count)));
    var err = (span / count) / step;
    if (err >= 7.5) step *= 10;
    else if (err >= 3.5) step *= 5;
    else if (err >= 1.5) step *= 2;
    var start = Math.ceil(min / step) * step;
    var ticks = [];
    for (var v = start; v <= max + step * 0.001; v += step) {
      ticks.push(Math.abs(v) < 1e-9 ? 0 : v);
    }
    return ticks;
  }

  function svgOpen(w, h, aria) {
    return '<svg class="chart-svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h
      + '" role="img" aria-label="' + esc(aria || '') + '" xmlns="' + NS + '">';
  }

  function el(tag, attrs, inner) {
    var a = '';
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (attrs[k] !== null && attrs[k] !== undefined) a += ' ' + k + '="' + esc(attrs[k]) + '"';
    });
    return '<' + tag + a + (inner === undefined ? '/>' : '>' + inner + '</' + tag + '>');
  }

  function measure(container, fallback) {
    return Math.max(280, Math.round(container.clientWidth || fallback || 640));
  }

  /* -----------------------------------------------------------------------
   * 折线图：labels + 多条 series
   * cfg = { labels, series:[{name, values, color, width, dash, showDots, area}],
   *         height, yFmt, unit, includeZero, splitIndex, splitLabel, aria, yTickCount }
   * --------------------------------------------------------------------- */
  function drawLineChart(container, cfg) {
    var W = measure(container, cfg.widthFallback);
    var H = cfg.height || 260;
    var m = { l: 58, r: 28, t: 18, b: 38 };
    var iw = W - m.l - m.r;
    var ih = H - m.t - m.b;
    var labels = cfg.labels || [];
    var all = [];
    cfg.series.forEach(function (s) {
      s.values.forEach(function (v) { if (v !== null && v !== undefined && isFinite(v)) all.push(v); });
    });
    if (cfg.refLine && isFinite(cfg.refLine.value)) all.push(cfg.refLine.value);
    if (!all.length) all = [0, 1];
    var min = Math.min.apply(null, all);
    var max = Math.max.apply(null, all);
    if (cfg.includeZero) { min = Math.min(min, 0); max = Math.max(max, 0); }
    var pad = (max - min) * 0.10 || Math.abs(max) * 0.1 || 1;
    min -= pad; max += pad;
    if (cfg.includeZero && min > 0) min = 0;
    var ticks = niceTicks(min, max, cfg.yTickCount || 4);
    min = Math.min(min, ticks[0]);
    max = Math.max(max, ticks[ticks.length - 1]);
    var x = function (i) {
      return labels.length <= 1 ? m.l + iw / 2 : m.l + iw * (i / (labels.length - 1));
    };
    var y = function (v) { return m.t + ih * (1 - (v - min) / (max - min || 1)); };
    var out = svgOpen(W, H, cfg.aria || '');

    // 非计分区间 shading
    if (cfg.splitIndex !== undefined && cfg.splitIndex !== null && labels.length > 1) {
      var sx = (x(cfg.splitIndex) + x(cfg.splitIndex + 1)) / 2;
      out += el('rect', { x: m.l, y: m.t, width: Math.max(0, sx - m.l), height: ih, fill: '#F1F3F7', rx: 4 });
      if (cfg.splitLabel) {
        out += el('text', { x: m.l + 6, y: m.t + 13, fill: '#8A94A6', 'font-size': 10.5 }, esc(cfg.splitLabel));
      }
    }

    ticks.forEach(function (t) {
      var yy = y(t);
      out += el('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: '#E9EDF3', 'stroke-width': 1 });
      out += el('text', { x: m.l - 8, y: yy + 3.5, 'text-anchor': 'end', 'font-size': 11, fill: '#6B7280', class: 'tnum' }, esc(cfg.yFmt ? cfg.yFmt(t) : t));
    });
    if (cfg.zeroLine && min < 0 && max > 0) {
      out += el('line', { x1: m.l, x2: W - m.r, y1: y(0), y2: y(0), stroke: '#AEB7C6', 'stroke-width': 1, 'stroke-dasharray': '3 3' });
    }
    labels.forEach(function (lab, i) {
      out += el('text', { x: x(i), y: H - 14, 'text-anchor': 'middle', 'font-size': 11.5, fill: '#5A616D' }, esc(lab));
    });

    cfg.series.forEach(function (s) {
      var pts = [];
      s.values.forEach(function (v, i) {
        if (v !== null && v !== undefined && isFinite(v)) pts.push([x(i), y(v), v, i]);
      });
      if (pts.length > 1) {
        var d = pts.map(function (p, j) { return (j ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
        if (s.area) {
          var dArea = d + ' L ' + pts[pts.length - 1][0].toFixed(1) + ' ' + y(Math.max(min, 0)).toFixed(1)
            + ' L ' + pts[0][0].toFixed(1) + ' ' + y(Math.max(min, 0)).toFixed(1) + ' Z';
          out += el('path', { d: dArea, fill: s.color, opacity: 0.07 });
        }
        out += el('path', {
          d: d, fill: 'none', stroke: s.color, 'stroke-width': s.width || 2.2,
          'stroke-linecap': 'round', 'stroke-linejoin': 'round',
          'stroke-dasharray': s.dash || null, opacity: s.opacity == null ? 1 : s.opacity
        });
      }
      if (s.showDots !== false) {
        pts.forEach(function (p) {
          var tip = (s.name ? s.name + ' · ' : '') + labels[p[3]] + '：' + (cfg.tipFmt ? cfg.tipFmt(p[2]) : p[2]);
          out += el('circle', {
            cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: s.width >= 2.8 ? 4 : 3,
            fill: s.color, stroke: '#fff', 'stroke-width': 1.3,
            'data-tip': esc(tip), style: 'cursor:pointer'
          });
        });
      }
    });

    if (cfg.refLine) {
      var ry = y(cfg.refLine.value);
      out += el('line', { x1: m.l, x2: W - m.r, y1: ry, y2: ry, stroke: cfg.refLine.color || '#B45309', 'stroke-width': 1, 'stroke-dasharray': '4 4' });
      out += el('text', { x: W - m.r, y: ry - 5, 'text-anchor': 'end', 'font-size': 10.5, fill: cfg.refLine.color || '#B45309' }, esc(cfg.refLine.label || ''));
    }
    out += '</svg>';
    container.innerHTML = out;
  }

  /* -----------------------------------------------------------------------
   * 直方图：bins=[{from,to,count}] + 标线 markers
   * --------------------------------------------------------------------- */
  function drawHistogram(container, cfg) {
    var W = measure(container);
    var H = cfg.height || 220;
    var markers = cfg.markers || [];
    var m = { l: 42, r: 16, t: markers.length > 1 ? 44 : 24, b: 40 };
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var bins = cfg.bins || [];
    var xMin = bins[0].from, xMax = bins[bins.length - 1].to;
    var maxCount = Math.max.apply(null, bins.map(function (b) { return b.count; })) || 1;
    maxCount = Math.ceil(maxCount / 10) * 10;
    var x = function (v) { return m.l + iw * (v - xMin) / (xMax - xMin); };
    var y = function (c) { return m.t + ih * (1 - c / maxCount); };
    var out = svgOpen(W, H, cfg.aria || '');
    niceTicks(0, maxCount, 4).forEach(function (t) {
      out += el('line', { x1: m.l, x2: W - m.r, y1: y(t), y2: y(t), stroke: '#E9EDF3', 'stroke-width': 1 });
      out += el('text', { x: m.l - 7, y: y(t) + 3.5, 'text-anchor': 'end', 'font-size': 10.5, fill: '#6B7280' }, esc(t));
    });
    bins.forEach(function (b) {
      var bx = x(b.from), bw = Math.max(2, x(b.to) - bx - 2);
      var by = y(b.count), bh = Math.max(0, m.t + ih - by);
      var tip = (cfg.binTip ? cfg.binTip(b) : (b.from + '–' + b.to + '：' + b.count + ' 队'));
      out += el('rect', {
        x: bx + 1, y: by, width: bw, height: bh, rx: 3,
        fill: cfg.barColor || '#BCD0EF', opacity: 0.95, 'data-tip': esc(tip), style: 'cursor:pointer'
      });
      if (b.count > 0 && bw >= 22) {
        out += el('text', { x: bx + bw / 2 + 1, y: by - 5, 'text-anchor': 'middle', 'font-size': 10.5, fill: '#5A616D', class: 'tnum' }, esc(b.count));
      }
    });
    (cfg.xTicks || []).forEach(function (v) {
      out += el('text', { x: x(v), y: H - 16, 'text-anchor': 'middle', 'font-size': 10.5, fill: '#6B7280', class: 'tnum' }, esc(cfg.xFmt ? cfg.xFmt(v) : v));
    });
    markers.forEach(function (mk, mi) {
      var mx = x(mk.value);
      out += el('line', { x1: mx, x2: mx, y1: m.t - 6, y2: m.t + ih, stroke: mk.color || '#1A5FD0', 'stroke-width': 1.6, 'stroke-dasharray': '4 3' });
      out += el('circle', { cx: mx, cy: m.t - 8, r: 3.5, fill: mk.color || '#1A5FD0' });
      var ly = markers.length > 1 ? 12 + (mi % 2) * 14 : 12;
      out += el('text', {
        x: Math.min(W - m.r - 2, Math.max(m.l + 30, mx)), y: ly, 'text-anchor': 'middle',
        'font-size': 10.5, 'font-weight': 600, fill: mk.color || '#1A5FD0'
      }, esc(mk.label));
    });
    out += '</svg>';
    container.innerHTML = out;
  }

  /* -----------------------------------------------------------------------
   * 散点图：points=[{x,y,r,label,color,showLabel,tip}]
   * --------------------------------------------------------------------- */
  function drawScatter(container, cfg) {
    var W = measure(container);
    var H = cfg.height || 300;
    var m = { l: 56, r: 20, t: 18, b: 40 };
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var pts = cfg.points || [];
    var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; });
    var xMin = Math.min.apply(null, xs), xMax = Math.max.apply(null, xs);
    var yMin = Math.min.apply(null, ys), yMax = Math.max.apply(null, ys);
    var xp = (xMax - xMin) * 0.12 || 1, yp = (yMax - yMin) * 0.16 || 1;
    xMin -= xp; xMax += xp; yMin -= yp; yMax += yp;
    var x = function (v) { return m.l + iw * (v - xMin) / (xMax - xMin); };
    var y = function (v) { return m.t + ih * (1 - (v - yMin) / (yMax - yMin)); };
    var out = svgOpen(W, H, cfg.aria || '');
    niceTicks(xMin, xMax, 4).forEach(function (t) {
      out += el('line', { x1: x(t), x2: x(t), y1: m.t, y2: m.t + ih, stroke: '#EEF1F5', 'stroke-width': 1 });
    });
    niceTicks(yMin, yMax, 4).forEach(function (t) {
      out += el('line', { x1: m.l, x2: W - m.r, y1: y(t), y2: y(t), stroke: '#E9EDF3', 'stroke-width': 1 });
      out += el('text', { x: m.l - 8, y: y(t) + 3.5, 'text-anchor': 'end', 'font-size': 10.5, fill: '#6B7280' }, esc(cfg.yFmt ? cfg.yFmt(t) : t));
    });
    niceTicks(xMin, xMax, 4).forEach(function (t) {
      if (t < xMin || t > xMax) return;
      out += el('text', { x: x(t), y: H - 16, 'text-anchor': 'middle', 'font-size': 10.5, fill: '#6B7280' }, esc(cfg.xFmt ? cfg.xFmt(t) : t));
    });
    if (yMin < 0 && yMax > 0) {
      out += el('line', { x1: m.l, x2: W - m.r, y1: y(0), y2: y(0), stroke: '#AEB7C6', 'stroke-dasharray': '3 3' });
    }
    if (cfg.xLabel) out += el('text', { x: m.l + iw / 2, y: H - 2, 'text-anchor': 'middle', 'font-size': 10.5, fill: '#6B7280' }, esc(cfg.xLabel));
    if (cfg.yLabel) out += el('text', { x: 12, y: m.t + ih / 2, 'text-anchor': 'middle', 'font-size': 10.5, fill: '#6B7280', transform: 'rotate(-90 12 ' + (m.t + ih / 2) + ')' }, esc(cfg.yLabel));
    pts.forEach(function (p) {
      out += el('circle', {
        cx: x(p.x).toFixed(1), cy: y(p.y).toFixed(1), r: p.r || 6,
        fill: p.color || '#1A5FD0', opacity: p.highlight ? 0.95 : 0.72,
        stroke: p.highlight ? '#fff' : 'none', 'stroke-width': p.highlight ? 2 : 0,
        'data-tip': esc(p.tip || (p.label + '：' + p.x + ' / ' + p.y)), style: 'cursor:pointer'
      });
      if (p.showLabel) {
        var anchor = x(p.x) > W - 90 ? 'end' : 'start';
        var dx = anchor === 'end' ? -9 : 9;
        out += el('text', {
          x: x(p.x) + dx, y: y(p.y) + 4, 'text-anchor': anchor,
          'font-size': 11, 'font-weight': p.highlight ? 700 : 500, fill: p.color || '#1F2329'
        }, esc(p.label));
      }
    });
    out += '</svg>';
    container.innerHTML = out;
  }

  /* -----------------------------------------------------------------------
   * 横向堆叠条：capacityBars
   * items=[{label, a, b, highlight, suffix}] — a 浅色（厂房壳），b 深色（旧机器）
   * --------------------------------------------------------------------- */
  function drawCapacityBars(container, cfg) {
    var W = measure(container);
    var rowH = 30, top = 26, bottom = 14;
    var H = top + bottom + (cfg.items || []).length * rowH;
    var left = Math.min(96, Math.max(62, W * 0.18));
    var right = 58;
    var iw = W - left - right;
    var max = Math.max.apply(null, (cfg.items || []).map(function (d) { return Math.max(d.a, d.b); })) || 1;
    var out = svgOpen(W, H, cfg.aria || '');
    out += el('text', { x: left, y: 14, 'font-size': 10.5, fill: '#6B7280' }, esc(cfg.legendA || '厂房壳'));
    out += el('rect', { x: left + 44, y: 6, width: 10, height: 10, rx: 2, fill: '#D9E4F5' });
    out += el('text', { x: left + 60, y: 14, 'font-size': 10.5, fill: '#6B7280' }, esc(cfg.legendB || '旧机器基数'));
    out += el('rect', { x: left + 122, y: 6, width: 10, height: 10, rx: 2, fill: '#1A5FD0' });
    (cfg.items || []).forEach(function (d, i) {
      var yy = top + i * rowH;
      var wa = iw * d.a / max, wb = iw * d.b / max;
      out += el('text', { x: left - 7, y: yy + 14, 'text-anchor': 'end', 'font-size': 11, fill: d.highlight ? '#1A5FD0' : '#3D4656', 'font-weight': d.highlight ? 700 : 500 }, esc(d.label));
      out += el('rect', { x: left, y: yy + 3, width: Math.max(1.5, wa), height: 8, rx: 2.5, fill: d.highlight ? '#C9DBF7' : '#E2E9F4', 'data-tip': esc(d.label + ' · ' + (cfg.tipA || '厂房壳') + ' ' + d.a.toFixed(1) + 'k') });
      out += el('rect', { x: left, y: yy + 13, width: Math.max(1.5, wb), height: 8, rx: 2.5, fill: d.highlight ? '#1A5FD0' : '#7189AE', 'data-tip': esc(d.label + ' · ' + (cfg.tipB || '旧机器基数') + ' ' + d.b.toFixed(1) + 'k') });
      out += el('text', { x: W - 4, y: yy + 15, 'text-anchor': 'end', 'font-size': 10.5, fill: '#5A616D', class: 'tnum' }, esc(d.a.toFixed(0) + ' / ' + d.b.toFixed(0) + 'k'));
    });
    out += '</svg>';
    container.innerHTML = out;
  }

  /* -----------------------------------------------------------------------
   * 瀑布图：items=[{label, value, type:'total'|'delta'|'subtotal'}]
   * --------------------------------------------------------------------- */
  function drawWaterfall(container, cfg) {
    var W = measure(container);
    var H = cfg.height || 250;
    var m = { l: 14, r: 14, t: 34, b: 44 };
    var items = cfg.items || [];
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var running = 0, points = [];
    items.forEach(function (it) {
      if (it.type === 'total' || it.type === 'subtotal') {
        points.push({ it: it, start: 0, end: it.value });
        running = it.value;
      } else {
        points.push({ it: it, start: running, end: running + it.value });
        running = running + it.value;
      }
    });
    var all = [0];
    points.forEach(function (p) { all.push(p.start, p.end); });
    var min = Math.min.apply(null, all), max = Math.max.apply(null, all);
    var pad = (max - min) * 0.12 || 1;
    min -= pad; max += pad;
    var y = function (v) { return m.t + ih * (1 - (v - min) / (max - min)); };
    var n = points.length;
    var slot = iw / n;
    var bw = Math.min(52, slot * 0.62);
    var fs = n >= 7 ? 9.5 : 10.5;
    var out = svgOpen(W, H, cfg.aria || '');
    out += el('line', { x1: m.l, x2: W - m.r, y1: y(0), y2: y(0), stroke: '#CBD3E0', 'stroke-width': 1 });
    var prevEnd = null;
    points.forEach(function (p, i) {
      var cx = m.l + slot * (i + 0.5);
      var y1 = y(Math.max(p.start, p.end)), y2 = y(Math.min(p.start, p.end));
      var h = Math.max(2, y2 - y1);
      var col = p.it.type === 'total' ? '#1A5FD0' : p.it.type === 'subtotal' ? '#0B7C7C' : (p.it.value >= 0 ? '#0B7C7C' : '#C42C74');
      out += el('rect', {
        x: cx - bw / 2, y: y1, width: bw, height: h, rx: 3, fill: col,
        'data-tip': esc(p.it.label + '：' + (p.it.value >= 0 ? '+' : '') + p.it.value.toFixed(2) + ' k€'), style: 'cursor:pointer'
      });
      if (prevEnd !== null) {
        out += el('line', { x1: cx - slot / 2 - bw / 2, x2: cx - bw / 2, y1: y(prevEnd), y2: y(prevEnd), stroke: '#AEB7C6', 'stroke-dasharray': '3 3' });
      }
      prevEnd = p.end;
      out += el('text', { x: cx, y: y1 - 6, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600, fill: col, class: 'tnum' },
        esc((p.it.type === 'delta' && p.it.value > 0 ? '+' : '') + (cfg.valueFmt ? cfg.valueFmt(p.it.value) : p.it.value.toFixed(0))));
      out += el('text', { x: cx, y: H - 22, 'text-anchor': 'middle', 'font-size': fs, fill: '#5A616D' }, esc(p.it.label));
    });
    out += '</svg>';
    container.innerHTML = out;
  }

  root.Charts = {
    drawLineChart: drawLineChart,
    drawHistogram: drawHistogram,
    drawScatter: drawScatter,
    drawCapacityBars: drawCapacityBars,
    drawWaterfall: drawWaterfall,
    esc: esc
  };
})(typeof window !== 'undefined' ? window : this);
