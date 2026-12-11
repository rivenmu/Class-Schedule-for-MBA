import * as THREE from 'three';
import { buildLadder, buildSand, buildRing } from './scenes.js';

const deck = window.__deck;
if (deck) start();

function start() {
  const D = deck.data;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;

  const TARGETS = {
    7: { el: '#s08 .pane', build: () => buildRing(D.s08_ap_scenes.weekly_gmv_wan, D.s08_ap_scenes.quarters) },
    8: { el: '#s09Pane1 .chartcard', build: () => buildLadder(D.s09_ap_fold.tiers) },
    9: { el: '#s10 .mod.wave', build: () => buildSand(D.s10_sandbox.portfolio.buckets, D.s10_sandbox.portfolio.week_labels) },
  };
  const on = { 7: true, 8: true, 9: true };   // 每页默认立体
  let mode8 = 'vol';
  let page = -1;
  let api = null;
  let host = null;
  let labels = [];
  let tip = null;
  const clock = new THREE.Clock();
  let time = 0;
  let hoverIdx = -1;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function makeLabel(text, color) {
    const el = document.createElement('span');
    el.className = 'g3d-lb';
    el.textContent = text;
    el.style.color = color || '#2A2F3A';
    host.appendChild(el);
    return { el };
  }

  function refreshLadderLabels() {
    if (!api || page !== 8) return;
    api.bars.forEach((b) => {
      if (b.labelEl) b.labelEl.el.textContent = api.labelFor(b.tier);
    });
  }

  function project(v, cam, w, h) {
    const p = v.clone().project(cam);
    return { x: (p.x * 0.5 + 0.5) * w, y: (-p.y * 0.5 + 0.5) * h, vis: p.z < 1 };
  }

  function attach(i) {
    const t = TARGETS[i];
    if (!t) return false;
    const el = document.querySelector(t.el);
    if (!el) return false;
    host = el;
    host.style.position = 'relative';
    canvas.style.cssText = 'flex:1 1 auto;width:100%;min-height:0;display:block';
    host.appendChild(canvas);
    const svg = host.querySelector('svg');
    if (svg) svg.style.display = 'none';

    api = t.build();
    api.scene.add(new THREE.AmbientLight(0xffffff, 0.18));

    const w = Math.max(2, host.clientWidth);
    const h = Math.max(2, host.clientHeight);
    renderer.setSize(w, h, false);
    api.camera.aspect = w / h;
    api.camera.updateProjectionMatrix();

    labels.forEach((l) => l.el.remove());
    labels = [];
    if (i === 8) api.setMode(mode8);

    if (i === 7) {
      const ct = host.querySelector('.ct');
      if (ct) { ct.dataset.orig = ct.textContent; ct.textContent = '最近 52 周闭环（万元/周，均值归一）'; }
      api.seasonAnchors.forEach((a) => {
        const l = makeLabel(a.text, a.color);
        l.pos = a.pos.clone().add(new THREE.Vector3(0, 2.0, 0));
        l.el.style.fontSize = '15px';
        labels.push(l);
      });
      const cv = makeLabel(`CV ${D.s08_ap_scenes.cv.toFixed(2)} · 最近 52 周`, '#A65A00');
      cv.pos = new THREE.Vector3(0, 2.0, 0.2);
      cv.el.style.fontSize = '13.5px';
      labels.push(cv);
    }

    if (i === 8) {
      api.bars.forEach((b) => {
        const v = makeLabel(api.labelFor(b.tier), '#0B0D13');
        v.pos = new THREE.Vector3(b.mesh.position.x, b.h + 0.34, 0.5);
        v.el.style.fontSize = '14px';
        labels.push(v);
        b.labelEl = v;
        const n = makeLabel(b.tier.label.replace('-', '–'), '#6B7280');
        n.pos = new THREE.Vector3(b.mesh.position.x, -0.38, 0.6);
        n.el.style.fontSize = '13px';
        labels.push(n);
      });
    }

    if (i === 9) {
      const names = ['强季节', '大促主机', '耗材'];
      api.tracks.forEach((tr, k) => {
        const l = makeLabel(names[k], ['#C2410C', '#3B54D6', '#0E7490'][k]);
        const v = tr.b.wave_52w[0];
        l.pos = new THREE.Vector3(-4.95, 0.55 + v * 0.82 + 0.95, tr.z);
        l.el.style.fontSize = '13.5px';
        labels.push(l);
      });
      const c = makeLabel('组合现金流', '#A65A00');
      c.pos = new THREE.Vector3(-4.95, 2.75, 1.9);
      c.el.style.fontSize = '13.5px';
      labels.push(c);
    }

    ensureToggle(i);
    ensureTip();
    return true;
  }

  function ensureToggle(i) {
    if (host.querySelector('.g3d-toggle')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'g3d-toggle';
    b.textContent = on[i] ? '平面视图' : '立体视图';
    b.setAttribute('aria-pressed', String(on[i]));
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      on[i] = !on[i];
      b.textContent = on[i] ? '平面视图' : '立体视图';
      b.setAttribute('aria-pressed', String(on[i]));
      if (on[i]) enter(i, true); else detach(i);
    });
    host.appendChild(b);
  }

  function ensureTip() {
    if (host.querySelector('.g3d-tip')) return;
    tip = document.createElement('div');
    tip.className = 'g3d-tip';
    host.appendChild(tip);
  }

  function detach(i) {
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    const hostEl = TARGETS[i] && document.querySelector(TARGETS[i].el);
    if (hostEl) {
      const svg = hostEl.querySelector('svg');
      if (svg) svg.style.display = '';
      const ct = hostEl.querySelector('.ct');
      if (ct && ct.dataset.orig) ct.textContent = ct.dataset.orig;
    }
    labels.forEach((l) => { l.el.style.opacity = '0'; });
    if (tip) tip.classList.remove('on');
    api = null;
  }

  function enter(i, force = false) {
    if (!TARGETS[i]) { page = i; api = null; if (canvas.parentNode) canvas.parentNode.removeChild(canvas); return; }
    if (i === page && !force) return;
    page = i;
    labels.forEach((l) => l.el.remove());
    labels = [];
    if (!on[i]) { detach(i); return; }
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    attach(i);
  }

  /* 页面控件 → 3D 联动 */
  document.querySelectorAll('#s09Modes button').forEach((b) => {
    b.addEventListener('click', () => {
      mode8 = b.dataset.mode;
      if (api && page === 8) { api.setMode(mode8); refreshLadderLabels(); }
    });
  });
  const s10s = ['s10S1', 's10S2', 's10S3'].map((id) => document.getElementById(id));
  const readW = () => {
    const v = s10s.map((el) => +el.value || 0);
    const sum = v[0] + v[1] + v[2] || 1;
    return v.map((x) => x / sum);
  };
  s10s.forEach((el) => el && el.addEventListener('input', () => {
    if (api && page === 9) api.setWeights(readW());
  }));
  document.querySelectorAll('#s10 .pst').forEach((b) => b.addEventListener('click', () => {
    setTimeout(() => { if (api && page === 9) api.setWeights(readW()); }, 0);
  }));
  const q = document.getElementById('s08Slider');
  if (q) q.addEventListener('input', () => {
    if (api && page === 7) api.setQuarter(+q.value);
  });

  window.__gl3d = { enter };

  /* 渲染循环 */
  function tick() {
    requestAnimationFrame(tick);
    if (!api || !on[page] || document.hidden) return;
    if (page === 8 && !document.getElementById('s09Pane1').classList.contains('on')) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;
    api.update(time, dt);
    const w = Math.max(2, host.clientWidth);
    const h = Math.max(2, host.clientHeight);
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
      renderer.setSize(w, h, false);
      api.camera.aspect = w / h;
      api.camera.updateProjectionMatrix();
    }
    labels.forEach((l) => {
      const p = project(l.pos, api.camera, w, h);
      l.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`;
      l.el.style.opacity = p.vis && p.x > -20 && p.x < w + 20 && p.y > -10 && p.y < h + 10 ? '1' : '0';
    });
    renderer.render(api.scene, api.camera);
  }
  requestAnimationFrame(tick);

  /* 价格带悬停读数 */
  canvas.addEventListener('pointermove', (e) => {
    if (page !== 8 || !api) return;
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, api.camera);
    const hit = raycaster.intersectObjects(api.hitTargets, false)[0];
    const idx = hit ? api.bars.findIndex((b) => b.mesh === hit.object) : -1;
    if (idx === hoverIdx) return;
    hoverIdx = idx;
    if (!tip) return;
    if (idx === -1) { tip.classList.remove('on'); return; }
    const t = api.bars[idx].tier;
    tip.innerHTML = `<b>${t.label} 元</b> · 台数 ${t.vol_share}% · 金额 ${t.gmv_share}% · 同比 ${t.yoy > 0 ? '+' : ''}${t.yoy}%`;
    tip.classList.add('on');
  });
  canvas.addEventListener('pointerleave', () => {
    hoverIdx = -1;
    if (tip) tip.classList.remove('on');
  });

  /* 初次进入 */
  enter(0);
  const q0 = document.getElementById('s08Slider');
  if (q0) setTimeout(() => { if (api && page === 7) api.setQuarter(+q0.value); }, 300);
}
