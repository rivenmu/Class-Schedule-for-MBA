import * as THREE from 'three';

/* 三张图共用一套浅色布光：白底卡片里，靠阴影和材质读高度 */
export function setupLights(scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9e2ff, 1.25));
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(-5, 11, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -9; key.shadow.camera.right = 9;
  key.shadow.camera.top = 9; key.shadow.camera.bottom = -9;
  key.shadow.camera.near = 1; key.shadow.camera.far = 40;
  key.shadow.bias = -0.0015;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xcfe0ff, 0.55);
  fill.position.set(7, 5, -6);
  scene.add(fill);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.ShadowMaterial({ opacity: 0.11 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);
  return key;
}

const PAL = {
  blue: 0x4d6bfe, orange: 0xff6900, cyan: 0x06b6d4,
  amber: 0xffb020, pink: 0xf43f85, green: 0x10b981, violet: 0x8b5cf6,
};

/* ── 08 价格带：七级阶梯，口径切换=换柱高 ───────────────── */
export function buildLadder(tiers) {
  const scene = new THREE.Scene();
  setupLights(scene);
  const group = new THREE.Group();
  scene.add(group);

  const bars = [];
  const N = tiers.length;
  const K = { gmv: 0.3, vol: 0.142, yoy: 0.055 };  // 三个口径的高度比例
  const baseDepth = 0.72;

  tiers.forEach((t, i) => {
    const color = t.yoy > 2 ? PAL.green : t.yoy < -2 ? PAL.pink : PAL.blue;
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.08 });
    const h0 = Math.max(0.05, t.gmv_share * K.gmv);
    const geo = new THREE.BoxGeometry(0.82, 1, baseDepth);
    geo.translate(0, 0.5, 0);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((i - (N - 1) / 2) * 1.16, 0, 0);
    mesh.scale.y = h0;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.045, baseDepth + 0.04),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0 })
    );
    cap.position.set(mesh.position.x, h0 + 0.024, 0);
    group.add(cap);

    const foot = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 1.3),
      new THREE.MeshBasicMaterial({ color: 0x3b54d6, transparent: true, opacity: 0, depthWrite: false })
    );
    foot.rotation.x = -Math.PI / 2;
    foot.position.set(mesh.position.x, 0.004, 0);
    group.add(foot);

    bars.push({ mesh, cap, foot, tier: t, h: h0, target: h0, dir: 1, labelEl: null });
  });

  // 零轴：同比模式才亮，只留一条细线
  const zeroGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-4.7, 0.004, 0.9), new THREE.Vector3(4.7, 0.004, 0.9),
  ]);
  const zero = new THREE.Line(zeroGeo, new THREE.LineBasicMaterial({
    color: 0x6b7280, transparent: true, opacity: 0,
  }));
  group.add(zero);

  const camera = new THREE.PerspectiveCamera(30, 1.7, 0.1, 60);
  const camBase = { p: new THREE.Vector3(1.4, 5.5, 9.5), t: new THREE.Vector3(-0.2, 1.8, 0) };
  const camUp = { p: new THREE.Vector3(1.6, 4.6, 11.4), t: new THREE.Vector3(-0.2, 1.1, 0) };
  camera.position.copy(camBase.p);
  camera.lookAt(camBase.t);

  let mode = 'vol';
  function geometryFor(t) {
    if (mode === 'vol') return { h: Math.max(0.12, t.vol_share * K.vol), dir: 1, d: baseDepth };
    if (mode === 'yoy') return { h: Math.max(0.08, Math.abs(t.yoy) * K.yoy), dir: t.yoy >= 0 ? 1 : -1, d: baseDepth };
    return { h: Math.max(0.12, t.gmv_share * K.gmv), dir: 1, d: baseDepth };
  }

  return {
    scene, camera, group, bars,
    hitTargets: bars.map((b) => b.mesh),
    get mode() { return mode; },
    setMode(m) {
      mode = m;
      const cam = m === 'yoy' ? camUp : camBase;
      camera.position.copy(cam.p);
      camera.lookAt(cam.t);
      bars.forEach((b) => {
        const g = geometryFor(b.tier);
        b.target = g.h; b.dir = g.dir;
        const yoyUp = b.tier.yoy > 2, yoyDown = b.tier.yoy < -2;
        b.mesh.material.color.setHex(m === 'yoy' ? (yoyUp ? PAL.green : yoyDown ? PAL.pink : PAL.blue) : PAL.blue);
        b.foot.material.opacity = m === 'gmv' ? 0.42 : 0;
        b.foot.scale.z = 0.9 + b.tier.vol_share / 29.1 * 0.5;
      });
      zero.material.opacity = m === 'yoy' ? 0.6 : 0;
    },
    labelFor(t) {
      if (mode === 'vol') return t.vol_share + '%';
      if (mode === 'yoy') return (t.yoy > 0 ? '+' : '') + t.yoy + '%';
      return t.gmv_share + '%';
    },
    update(t, dt) {
      group.rotation.y = Math.sin(t * 0.16) * 0.01;
      bars.forEach((b) => {
        const k = Math.min(1, dt * 7);
        b.h += (b.target - b.h) * k;
        const h = b.h;
        b.mesh.scale.y = h * b.dir;
        b.cap.position.y = h * b.dir + (b.dir > 0 ? 0.022 : -0.022);
        if (b.labelEl) {
          b.labelEl.pos.y = h * b.dir + (b.dir > 0 ? 0.34 : -0.34);
        }
      });
    },
  };
}

/* ── 09 预算：三条真实现金流 + 一条加权组合 ─────────────── */
export function buildSand(buckets, labels) {
  const scene = new THREE.Scene();
  setupLights(scene);
  const group = new THREE.Group();
  scene.add(group);

  const W = 7.9, Y0 = 0.55, YS = 0.82;
  const colors = [PAL.orange, PAL.blue, PAL.cyan];
  const xs = (i) => -W / 2 + (i / (labels.length - 1)) * W;

  const makeTube = (vals, z, color, radius) => {
    const pts = vals.map((v, i) => new THREE.Vector3(xs(i), Y0 + v * YS, z));
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 120, radius, 8, false);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.05 });
    const mesh = new THREE.Mesh(geo, mat);
    return mesh;
  };

  const tracks = buckets.map((b, k) => {
    const mesh = makeTube(b.wave_52w, -k * 1.9, colors[k], 0.035);
    mesh.position.y = 0.5;
    group.add(mesh);
    return { b, mesh, z: -k * 1.9 };
  });

  let combined = makeTube(buckets[0].wave_52w, 1.9, PAL.amber, 0.055);
  combined.position.y = 0.5;
  group.add(combined);

  const camera = new THREE.PerspectiveCamera(30, 1.7, 0.1, 80);
  camera.position.set(4.6, 6.2, 13.6);
  camera.lookAt(-0.3, 1.7, -0.9);

  return {
    scene, camera, group, tracks,
    setWeights(w) {
      const combo = labels.map((_, i) =>
        w[0] * buckets[0].wave_52w[i] + w[1] * buckets[1].wave_52w[i] + w[2] * buckets[2].wave_52w[i]
      );
      combined.geometry.dispose();
      combined.geometry = new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(combo.map((v, i) => new THREE.Vector3(xs(i), Y0 + v * YS, 1.9))),
        120, 0.055, 8, false
      );
    },
    update(t) {
      group.rotation.y = Math.sin(t * 0.12) * 0.02;
    },
  };
}

/* ── 10 四季：最近 52 周闭环 + 季节弧 ───────────────────── */
export function buildRing(weekly, quarters) {
  const scene = new THREE.Scene();
  setupLights(scene);
  const group = new THREE.Group();
  scene.add(group);

  const R = 2.02;
  const raw = weekly.slice(-52);
  const mean = raw.reduce((a, b) => a + b, 0) / raw.length;
  const norm = raw.map((v) => v / mean);
  const pts = norm.map((v, i) => {
    const a = (i / 52) * Math.PI * 2 - Math.PI / 2;
    const r = R * (0.78 + 0.22 * Math.min(v, 1.55));
    return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0);
  });
  pts.push(pts[0].clone());
  const loop = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.028, 8, true),
    new THREE.MeshStandardMaterial({ color: PAL.blue, roughness: 0.4, metalness: 0.05 })
  );
  group.add(loop);

  // 52 周刻度
  const tickMat = new THREE.MeshStandardMaterial({ color: 0x9aa7c7, roughness: 0.8 });
  for (let i = 0; i < 52; i++) {
    const a = (i / 52) * Math.PI * 2 - Math.PI / 2;
    const big = i % 13 === 0;
    const tk = new THREE.Mesh(
      new THREE.BoxGeometry(0.014, big ? 0.2 : 0.09, 0.014),
      big ? new THREE.MeshStandardMaterial({ color: PAL.amber, roughness: 0.5 }) : tickMat
    );
    tk.position.set(Math.cos(a) * (R + 0.42), Math.sin(a) * (R + 0.42), 0);
    tk.rotation.z = a + Math.PI / 2;
    group.add(tk);
  }

  // 四季弧：Q1 春 / Q2 夏 / Q3 秋 / Q4 冬
  const seasons = [
    { n: '春', a0: -0.5, col: PAL.cyan, q: 1 },
    { n: '夏', a0: 0.0, col: PAL.green, q: 2 },
    { n: '秋', a0: 0.5, col: PAL.amber, q: 3 },
    { n: '冬', a0: 1.0, col: PAL.blue, q: 4 },
  ];
  const arcs = seasons.map((s) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(R + 0.58, 0.03, 8, 48, Math.PI * 0.42),
      new THREE.MeshStandardMaterial({ color: s.col, roughness: 0.4, metalness: 0.1, transparent: true, opacity: 0.5 })
    );
    arc.rotation.z = s.a0 * Math.PI;
    group.add(arc);
    return { s, arc };
  });

  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x0b0d13, roughness: 0.3 })
  );
  group.add(center);

  // 环抬高一点，躲开地面阴影平面
  group.position.y = 2.0;
  group.scale.setScalar(0.86);
  const camera = new THREE.PerspectiveCamera(34, 1.7, 0.1, 60);
  camera.position.set(0, 2.3, 9.4);
  camera.lookAt(0, 2.0, 0);

  return {
    scene, camera, group,
    setQuarter(qt) {
      const qn = Number(String(qt).slice(-1));
      arcs.forEach(({ s, arc }) => {
        const on = s.q === qn;
        arc.material.opacity = on ? 0.95 : 0.22;
        arc.scale.setScalar(on ? 1.035 : 1);
      });
    },
    update(t) {
      group.rotation.z = Math.sin(t * 0.1) * 0.02;
    },
    seasonAnchors: seasons.map((s) => {
      const mid = s.a0 * Math.PI + Math.PI * 0.21;
      return {
        text: s.n,
        color: '#' + s.col.toString(16).padStart(6, '0'),
        pos: new THREE.Vector3(Math.cos(mid) * (R + 0.66), Math.sin(mid) * (R + 0.66), 0),
      };
    }),
    quarters,
  };
}
