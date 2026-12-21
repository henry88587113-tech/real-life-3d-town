// 🏙️ 리얼 라이프 3D 마을 — 살아 숨 쉬는 밝고 따뜻한 3D 오픈 타운 (8개 장소 · 광장 분수 · 가로수 · 횡단보도 · 간판)
// · 모든 것이 코드로 만든 절차적 3D (외부 모델·이미지 파일 0개 → 0원 · 빠른 로딩)
// · 8개 가게: 편의점 · 카페 · 영화관 · 식당 · 병원 · 마트 · 버스정류장 · 신발가게
import { THREE, canvasTex, std, makeLabelSprite } from './engine.js?v=20261221-ctrl4';
import {
  PLACES, PLACE_MAP, placePos, frontPos, buildingYaw, RING_R, FRONT_R, SPAWN, TOWN_RADIUS,
} from '../data/town.js?v=20261221-ctrl4';

function makeRng(seed = 20261220) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const DIMS = {
  convenience: { W: 8.2, H: 4.4, D: 5.4 },
  cafe: { W: 7.6, H: 4.2, D: 5.2 },
  cinema: { W: 9.2, H: 5.4, D: 5.8 },
  restaurant: { W: 8.0, H: 4.2, D: 5.2 },
  hospital: { W: 8.6, H: 5.0, D: 5.6 },
  mart: { W: 8.8, H: 4.4, D: 5.4 },
  bus: { W: 5.2, H: 3.4, D: 3.8 },
  shoes: { W: 7.6, H: 4.2, D: 5.2 },
};

// 가게별 그림자·디테일 색
const GLASS = '#bfe9ff';

export function createTown(stage) {
  const { scene, camera } = stage;
  const rng = makeRng(20261220);
  const updaters = [];
  const obstacles = [];

  // ================= 하늘 · 해 · 구름 =================
  const skyGeo = new THREE.SphereGeometry(190, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color('#3f93e6') },
      mid: { value: new THREE.Color('#a8dcff') },
      bot: { value: new THREE.Color('#fff6e6') },
    },
    vertexShader: 'varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vPos; uniform vec3 top; uniform vec3 mid; uniform vec3 bot;
      void main(){ float h = normalize(vPos).y;
        vec3 c = h > 0.2 ? mix(mid, top, clamp((h - 0.2) / 0.6, 0.0, 1.0)) : mix(bot, mid, clamp((h + 0.08) / 0.28, 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  const sunTex = canvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,240,1)');
    g.addColorStop(0.18, 'rgba(255,246,190,0.95)');
    g.addColorStop(0.45, 'rgba(255,230,150,0.35)');
    g.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  sunSprite.position.set(-58, 70, -105); sunSprite.scale.set(70, 70, 1);
  scene.add(sunSprite);

  const cloudTex = canvasTex(512, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const puffs = [[150, 150, 74], [230, 120, 86], [320, 135, 78], [390, 160, 62], [255, 170, 92], [190, 175, 64]];
    puffs.forEach(([x, y, r]) => {
      const g = ctx.createRadialGradient(x, y - r * 0.2, r * 0.15, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.98)');
      g.addColorStop(0.6, 'rgba(255,255,255,0.82)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    });
  });
  const clouds = [];
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.92, depthWrite: false, fog: false }));
    const ang = (i / 10) * Math.PI * 2 + rng() * 0.5;
    const rad = 85 + rng() * 55;
    sp.position.set(Math.cos(ang) * rad, 34 + rng() * 18, Math.sin(ang) * rad);
    const sc = 24 + rng() * 18;
    sp.scale.set(sc, sc * 0.5, 1);
    scene.add(sp);
    clouds.push({ sp, speed: 0.3 + rng() * 0.4 });
  }

  // 먼 언덕
  const hillMat1 = std('#9fce9b', { rough: 1, flat: true });
  const hillMat2 = std('#8cc28d', { rough: 1, flat: true });
  const hillGeo = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + rng() * 0.3;
    const rad = 74 + rng() * 20;
    const m = new THREE.Mesh(hillGeo, i % 2 ? hillMat1 : hillMat2);
    const r = 14 + rng() * 12;
    m.scale.set(r * 1.5, r * 0.5, r * 1.2);
    m.position.set(Math.cos(ang) * rad, -1.5, Math.sin(ang) * rad);
    scene.add(m);
  }

  // ================= 조명 =================
  const hemi = new THREE.HemisphereLight('#e8f5ff', '#9bcb7c', 1.18);
  scene.add(hemi);
  const ambient = new THREE.AmbientLight('#ffffff', 0.34);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight('#fff1d0', 2.05);
  sun.position.set(-24, 34, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -36; sun.shadow.camera.right = 36;
  sun.shadow.camera.top = 36; sun.shadow.camera.bottom = -36;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 110;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035;
  scene.add(sun); scene.add(sun.target);
  updaters.push(() => { sun.position.set(-24, 34, 22); sun.target.position.set(0, 0, 0); });

  // ================= 땅 (잔디 + 광장 타일 + 도로 + 횡단보도 + 길) =================
  const GSIZE = 84; // 월드 [-42, 42]
  const TEX = 1024;
  const k = TEX / GSIZE;
  const uv = (x, z) => [(x + GSIZE / 2) * k, (z + GSIZE / 2) * k];
  const groundTex = canvasTex(TEX, TEX, (ctx, w, h) => {
    // 잔디 기본
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#8ed16b'); g.addColorStop(0.5, '#96d672'); g.addColorStop(1, '#84c962');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const x = rng() * w; const y = rng() * h; const r = 6 + rng() * 26;
      ctx.fillStyle = ['rgba(120,196,86,0.32)', 'rgba(160,224,122,0.3)', 'rgba(106,180,76,0.26)', 'rgba(178,232,140,0.2)'][i % 4];
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.7, rng() * Math.PI, 0, Math.PI * 2); ctx.fill();
    }
    const cx = uv(0, 0);
    const R = (rad) => rad * k;
    // 인도(밝은 돌) 링 — 가게 앞~차도 바깥
    ctx.fillStyle = '#efe6d4';
    ctx.beginPath(); ctx.arc(cx[0], cx[1], R(16.4), 0, Math.PI * 2); ctx.fill();
    // 차도 링 (10.2 ~ 13.6)
    ctx.strokeStyle = '#8a95a1'; ctx.lineWidth = R(3.4);
    ctx.beginPath(); ctx.arc(cx[0], cx[1], R(11.9), 0, Math.PI * 2); ctx.stroke();
    // 차도 가장자리 흰선
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = R(0.16);
    ctx.beginPath(); ctx.arc(cx[0], cx[1], R(13.45), 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx[0], cx[1], R(10.35), 0, Math.PI * 2); ctx.stroke();
    // 중앙 점선
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = R(0.16); ctx.setLineDash([R(0.9), R(0.9)]);
    ctx.beginPath(); ctx.arc(cx[0], cx[1], R(11.9), 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // 횡단보도 (동·서) — 차도를 가로지르는 흰 줄무늬
    [0, Math.PI].forEach((ang) => {
      ctx.save(); ctx.translate(cx[0], cx[1]); ctx.rotate(ang);
      for (let zz = -1.5; zz <= 1.5; zz += 0.5) {
        ctx.fillStyle = 'rgba(255,255,255,0.94)';
        ctx.fillRect(R(10.5), (zz - 0.14) * k, R(3.1), R(0.28));
      }
      ctx.restore();
    });
    // 광장 타일 (반지름 9.4)
    const pg = ctx.createRadialGradient(cx[0], cx[1], R(1), cx[0], cx[1], R(9.4));
    pg.addColorStop(0, '#fbf3e2'); pg.addColorStop(1, '#f0e4cc');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(cx[0], cx[1], R(9.4), 0, Math.PI * 2); ctx.fill();
    // 광장 바닥 타일 줄눈
    ctx.strokeStyle = 'rgba(196,170,128,0.5)'; ctx.lineWidth = 2;
    for (let rr = 2.6; rr < 9.4; rr += 1.7) { ctx.beginPath(); ctx.arc(cx[0], cx[1], R(rr), 0, Math.PI * 2); ctx.stroke(); }
    for (let a = 0; a < 16; a++) {
      ctx.beginPath(); ctx.moveTo(cx[0] + Math.cos(a * Math.PI / 8) * R(1.6), cx[1] + Math.sin(a * Math.PI / 8) * R(1.6));
      ctx.lineTo(cx[0] + Math.cos(a * Math.PI / 8) * R(9.4), cx[1] + Math.sin(a * Math.PI / 8) * R(9.4)); ctx.stroke();
    }
    // 광장 가장자리 테두리
    ctx.strokeStyle = '#d8c8a8'; ctx.lineWidth = R(0.34);
    ctx.beginPath(); ctx.arc(cx[0], cx[1], R(9.4), 0, Math.PI * 2); ctx.stroke();
    // 8개 가게로 이어지는 돌길 (광장 → 가게 앞)
    PLACES.forEach((p) => {
      const a = (p.angle * Math.PI) / 180;
      const x1 = Math.cos(a) * 8.6; const z1 = Math.sin(a) * 8.6;
      const x2 = Math.cos(a) * 16.5; const z2 = Math.sin(a) * 16.5;
      const [u1, v1] = uv(x1, z1); const [u2, v2] = uv(x2, z2);
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(190,170,135,0.55)'; ctx.lineWidth = R(3.5);
      ctx.beginPath(); ctx.moveTo(u1, v1); ctx.lineTo(u2, v2); ctx.stroke();
      ctx.strokeStyle = '#f4ead6'; ctx.lineWidth = R(3.0);
      ctx.beginPath(); ctx.moveTo(u1, v1); ctx.lineTo(u2, v2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = R(0.14); ctx.setLineDash([R(0.5), R(0.5)]);
      ctx.beginPath(); ctx.moveTo(u1, v1); ctx.lineTo(u2, v2); ctx.stroke(); ctx.setLineDash([]);
    });
    // 작은 꽃 점들 (잔디 위)
    for (let i = 0; i < 420; i++) {
      const x = rng() * w; const y = rng() * h;
      const dx = x - cx[0]; const dy = y - cx[1]; const dist = Math.hypot(dx, dy) / k;
      if (dist < 17.2) continue;
      ctx.fillStyle = ['rgba(255,255,255,0.8)', 'rgba(255,224,102,0.85)', 'rgba(255,150,190,0.8)', 'rgba(190,160,255,0.75)'][i % 4];
      ctx.beginPath(); ctx.arc(x, y, 1.6 + rng() * 1.8, 0, Math.PI * 2); ctx.fill();
    }
  });
  const groundMat = new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.94, metalness: 0 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GSIZE, GSIZE, 1, 1), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // ================= 광장 분수 · 타운 사인 =================
  const stone = std('#e8dfcd', { rough: 0.9 });
  const stone2 = std('#d6cab3', { rough: 0.92 });
  const waterMat = new THREE.MeshStandardMaterial({ color: '#6bc8f5', transparent: true, opacity: 0.82, roughness: 0.12, metalness: 0.08, emissive: '#2f86b8', emissiveIntensity: 0.25 });
  {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.2, 0.55, 36), stone);
    basin.position.y = 0.275; basin.castShadow = true; basin.receiveShadow = true; scene.add(basin);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.2, 10, 40), stone2);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.6; rim.castShadow = true; scene.add(rim);
    const water = new THREE.Mesh(new THREE.CircleGeometry(2.78, 36), waterMat);
    water.rotation.x = -Math.PI / 2; water.position.y = 0.52; scene.add(water);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.5, 16), stone);
    pillar.position.y = 1.15; pillar.castShadow = true; scene.add(pillar);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.35, 0.4, 22), stone2);
    bowl.position.y = 1.9; bowl.castShadow = true; scene.add(bowl);
    const water2 = new THREE.Mesh(new THREE.CircleGeometry(1.08, 22), waterMat);
    water2.rotation.x = -Math.PI / 2; water2.position.y = 2.11; scene.add(water2);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 1.3, 10), new THREE.MeshStandardMaterial({ color: '#bfeaff', transparent: true, opacity: 0.8, roughness: 0.1 }));
    spout.position.y = 2.7; scene.add(spout);
    const topBall = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), std('#ffd23f', { rough: 0.4, emissive: '#b8860b', ei: 0.3 }));
    topBall.position.y = 3.4; scene.add(topBall);
    updaters.push((dt, t) => {
      topBall.position.y = 3.4 + Math.sin(t * 2.2) * 0.06;
      spout.scale.y = 1 + Math.sin(t * 5) * 0.06;
      water.position.y = 0.52 + Math.sin(t * 1.8) * 0.012;
      bowl.rotation.y = Math.sin(t * 0.4) * 0.05;
    });
  }
  // 타운 사인 (분수 위 둥둥)
  {
    const sign = makeLabelSprite('🏙️ 리얼 라이프 타운', { bg: 'rgba(255,255,255,0.96)', color: '#2a4a1c', border: '#ffcf5a', fontSize: 56, scale: 1.55, h: 0.5 });
    sign.position.set(0, 5.4, 0); scene.add(sign);
    updaters.push((dt, t) => { sign.position.y = 5.4 + Math.sin(t * 1.4) * 0.12; });
  }
  obstacles.push({ x: 0, z: 0, r: 3.7 });

  // 광장 벤치 4개
  const wood = std('#b07a3f', { rough: 0.88 }); const wood2 = std('#96652f', { rough: 0.9 });
  const iron = std('#4b5563', { rough: 0.6, metal: 0.4 });
  function addBench(x, z, rotY) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.56), wood); seat.position.y = 0.46; seat.castShadow = true; seat.receiveShadow = true; g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 0.1), wood2); back.position.set(0, 0.82, -0.26); back.rotation.x = -0.14; back.castShadow = true; g.add(back);
    [-0.78, 0.78].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.5), iron); leg.position.set(lx, 0.23, 0); g.add(leg);
    });
    scene.add(g); obstacles.push({ x, z, r: 0.95 });
  }
  [45, 135, 225, 315].forEach((deg) => {
    const a = (deg * Math.PI) / 180; const r = 7.6;
    addBench(Math.cos(a) * r, Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a)));
  });

  // ================= 가게 8곳 =================
  function stripeTex(a, b = '#ffffff') {
    return canvasTex(128, 64, (ctx, w, h) => {
      const n = 8;
      for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 === 0 ? a : b; ctx.fillRect((i * w) / n, 0, w / n + 1, h); }
    }, { repeat: [1, 1] });
  }
  const GLASS_MAT = new THREE.MeshStandardMaterial({ color: GLASS, roughness: 0.15, metalness: 0.1, emissive: '#6fb6d9', emissiveIntensity: 0.18, transparent: true, opacity: 0.92 });
  const FRAME = std('#ffffff', { rough: 0.7 });
  const GOLD = std('#ffd23f', { rough: 0.4, metal: 0.25, emissive: '#c8951a', ei: 0.25 });

  const handles = {};

  function addWindow(g, x, y, z, w, h) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, h + 0.24, 0.12), FRAME);
    frame.position.set(x, y, z); g.add(frame);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), GLASS_MAT);
    glass.position.set(x, y, z + 0.03); g.add(glass);
    // 창 살대
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, 0.16), FRAME); barV.position.set(x, y, z + 0.07); g.add(barV);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.16), FRAME); barH.position.set(x, y, z + 0.07); g.add(barH);
  }
  function addDoor(g, x, y, z, w = 1.7, h = 2.5, color = '#7c5a3a') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, h + 0.2, 0.16), FRAME);
    frame.position.set(x, y, z); g.add(frame);
    const door = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), std(color, { rough: 0.55 }));
    door.position.set(x, y, z + 0.04); g.add(door);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, h * 0.52, 0.2), GLASS_MAT);
    glass.position.set(x, y + h * 0.18, z + 0.06); g.add(glass);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), GOLD);
    knob.position.set(x + w * 0.34, y - 0.1, z + 0.14); g.add(knob);
  }
  function addAwning(g, W, color, y = 2.95, depth = 1.25) {
    const tex = stripeTex(color);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, side: THREE.DoubleSide });
    const aw = new THREE.Mesh(new THREE.BoxGeometry(W * 0.88, 0.13, depth), mat);
    aw.position.set(0, y, 2.7 + depth * 0.42); aw.rotation.x = 0.24; aw.castShadow = true; g.add(aw);
    const valance = new THREE.Mesh(new THREE.BoxGeometry(W * 0.88, 0.28, 0.08), std(color, { rough: 0.85 }));
    valance.position.set(0, y - 0.2, 2.7 + depth * 0.88); g.add(valance);
  }
  function addRoofSign(g, p, dims, sprite) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(dims.W * 0.6, 1.08, 0.3), std(p.accent, { rough: 0.6 }));
    frame.position.set(0, dims.H + 0.96, 0.4); frame.castShadow = true; g.add(frame);
    const frameGlow = new THREE.Mesh(new THREE.BoxGeometry(dims.W * 0.64, 0.1, 0.34), GOLD);
    frameGlow.position.set(0, dims.H + 1.54, 0.4); g.add(frameGlow);
    sprite.position.set(0, dims.H + 0.98, 1.35);
    g.add(sprite);
  }
  function addSteps(g, W = 3.8) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(W, 0.16, 1.5), stone2);
    st.position.set(0, 0.08, 3.1); st.receiveShadow = true; g.add(st);
  }

  // ---------- 가게별 꾸밈 ----------
  function extras(p, g, dims) {
    const acc = p.accent;
    if (p.id === 'convenience') {
      // 24시 표시
      const badge = makeLabelSprite('24 🕐', { bg: '#ffffff', color: '#16a566', border: '#16a566', fontSize: 64, scale: 1.1, h: 0.7 });
      badge.position.set(dims.W / 2 + 0.9, dims.H + 0.2, 3.2); g.add(badge);
      // 아이스크림 · 음료 대형 모형
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 14), std('#e0a55c', { rough: 0.8 }));
      cone.position.set(-3.6, 0.5, 4.4); cone.rotation.x = Math.PI; cone.castShadow = true; g.add(cone);
      const scoop = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), std('#ffd0e0', { rough: 0.6 }));
      scoop.position.set(-3.6, 1.22, 4.4); scoop.castShadow = true; g.add(scoop);
      const bottle = new THREE.Group(); bottle.position.set(3.7, 0, 4.4);
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.0, 12), std('#8fd9ff', { rough: 0.3, opacity: 0.9 }));
      b1.position.y = 0.5; b1.castShadow = true; bottle.add(b1);
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.24, 10), std('#2f8ee0', { rough: 0.5 })); b2.position.y = 1.12; bottle.add(b2);
      g.add(bottle);
      // 창가 진열 (과자·도시락 색 박스)
      const cols = ['#ffb84d', '#ff7a7a', '#7ad0ff', '#9be07a'];
      for (let i = 0; i < 4; i++) {
        const bx = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.18), std(cols[i], { rough: 0.7 }));
        bx.position.set(-3.25 + i * 0.72, 1.42, 2.76); g.add(bx);
      }
    }
    if (p.id === 'cafe') {
      // 큰 커피잔 간판
      const cup = new THREE.Group(); cup.position.set(0, dims.H + 0.02, 0.4);
      const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.7, 16), std('#fffaf2', { rough: 0.5 })); c1.position.y = 0.4; c1.castShadow = true; cup.add(c1);
      const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.08, 16), std('#6b3f1d', { rough: 0.5 })); c2.position.y = 0.74; cup.add(c2);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 16, Math.PI), std('#fffaf2', { rough: 0.5 })); handle.position.set(0.58, 0.42, 0); handle.rotation.z = -Math.PI / 2; cup.add(handle);
      g.add(cup);
      // 야외 테라스 테이블 + 파라솔
      const tx = -2.8; const tz = 5.1;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 18), wood); top.position.set(tx, 0.82, tz); top.castShadow = true; g.add(top);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.82, 8), iron); leg.position.set(tx, 0.41, tz); g.add(leg);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 8), iron); pole.position.set(tx, 1.15, tz); g.add(pole);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.55, 10), std('#e2564a', { rough: 0.8 })); umb.position.set(tx, 2.5, tz); umb.castShadow = true; g.add(umb);
      [[0.95, 0], [-0.95, 0]].forEach(([ox, oz]) => {
        const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12), std('#2f9e5b', { rough: 0.8 })); ch.position.set(tx + ox, 0.48, tz + oz); ch.castShadow = true; g.add(ch);
      });
    }
    if (p.id === 'cinema') {
      // 마퀴 전구 줄
      for (let i = 0; i < 14; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshStandardMaterial({ color: '#fff2a8', emissive: '#ffcf5a', emissiveIntensity: 1.4 }));
        b.position.set(-dims.W * 0.42 + (i * dims.W * 0.84) / 13, dims.H - 0.15, 2.86); g.add(b);
      }
      // 영화 포스터 3장
      const posters = [['#2563eb', '#ffcf5a'], ['#e2564a', '#ffffff'], ['#7c3aed', '#a7f3d0']];
      posters.forEach(([bg, fg], i) => {
        const po = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.36, 0.1), std(bg, { rough: 0.6 }));
        po.position.set(-3.3 + i * 1.08, 1.62, 2.9); g.add(po);
        const star = new THREE.Mesh(new THREE.CircleGeometry(0.24, 5), std(fg, { rough: 0.5 })); star.position.set(-3.3 + i * 1.08, 1.75, 2.97); g.add(star);
      });
      // 빨간 카펫
      const carpet = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.05, 3.2), std('#d9432f', { rough: 0.95 }));
      carpet.position.set(0, 0.05, 4.5); g.add(carpet);
      // 팝콘 대형 모형
      const box = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 1.1, 4), new THREE.MeshStandardMaterial({ map: stripeTex('#e2564a', '#ffffff'), roughness: 0.8 }));
      box.position.set(4.6, 0.55, 4.3); box.rotation.y = Math.PI / 4; box.castShadow = true; g.add(box);
      for (let i = 0; i < 7; i++) {
        const pc = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), std('#fff3c4', { rough: 0.8 }));
        pc.position.set(4.6 + (rng() - 0.5) * 0.6, 1.22 + rng() * 0.24, 4.3 + (rng() - 0.5) * 0.6); g.add(pc);
      }
      // 별 장식
      const starTop = makeLabelSprite('⭐', { bg: 'rgba(255,255,255,0)', color: '#fff', border: 'rgba(0,0,0,0)', fontSize: 90, scale: 1.4, h: 1.1 });
      starTop.position.set(-dims.W / 2 - 0.7, dims.H + 0.9, 3.0); g.add(starTop);
    }
    if (p.id === 'restaurant') {
      // 전통 기와 지붕 느낌의 층층 처마
      const eave1 = new THREE.Mesh(new THREE.BoxGeometry(dims.W + 1.8, 0.22, dims.D + 1.6), std('#c4432a', { rough: 0.8 }));
      eave1.position.set(0, dims.H + 0.42, 0.2); eave1.rotation.x = 0; eave1.castShadow = true; g.add(eave1);
      const roof2 = new THREE.Mesh(new THREE.ConeGeometry(dims.W * 0.62, 1.7, 4), std('#a83722', { rough: 0.8 }));
      roof2.position.set(0, dims.H + 1.6, 0); roof2.rotation.y = Math.PI / 4; roof2.castShadow = true; g.add(roof2);
      // 홍등
      [-3.1, 3.1].forEach((lx) => {
        const lan = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshStandardMaterial({ color: '#e2452f', emissive: '#e2452f', emissiveIntensity: 0.45, roughness: 0.6 }));
        lan.position.set(lx, 2.75, 3.35); lan.scale.y = 1.2; g.add(lan);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10), GOLD); cap.position.set(lx, 3.08, 3.35); g.add(cap);
      });
      // 메뉴판
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 0.1), std('#2f2a24', { rough: 0.8 }));
      board.position.set(-3.5, 0.9, 4.6); board.rotation.x = -0.22; g.add(board);
      const boardLeg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.5), wood2); boardLeg.position.set(-3.5, 0.45, 4.6); g.add(boardLeg);
      const menuSpr = makeLabelSprite('🍙 김밥 🍲 비빔밥', { bg: 'rgba(255,250,235,0.96)', color: '#5a3210', border: '#e0a55c', fontSize: 44, scale: 1.0, h: 0.44 });
      menuSpr.position.set(-3.5, 1.32, 4.72); g.add(menuSpr);
      // 큰 그릇 모형
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), std('#ffffff', { rough: 0.5 }));
      bowl.position.set(4.0, 1.0, 4.4); bowl.castShadow = true; g.add(bowl);
      const noodle = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 16), std('#f6c453', { rough: 0.7 })); noodle.position.set(4.0, 1.02, 4.4); g.add(noodle);
      const steam = makeLabelSprite('♨️', { bg: 'rgba(255,255,255,0)', color: '#fff', border: 'rgba(0,0,0,0)', fontSize: 80, scale: 1.1, h: 0.9 });
      steam.position.set(4.0, 2.0, 4.4); g.add(steam);
      updaters.push((dt, t) => { steam.position.y = 2.0 + Math.sin(t * 1.6) * 0.12; steam.material.opacity = 0.7 + Math.sin(t * 2.1) * 0.25; });
    }
    if (p.id === 'hospital') {
      // 큰 빨간 십자가
      const crossMat = new THREE.MeshStandardMaterial({ color: '#e2564a', emissive: '#e2564a', emissiveIntensity: 0.35, roughness: 0.5 });
      const cv = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.5, 0.25), crossMat); cv.position.set(0, dims.H + 0.62, 2.86); g.add(cv);
      const ch = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.25), crossMat); ch.position.set(0, dims.H + 0.62, 2.86); g.add(ch);
      // 구급차 (옆에 주차)
      const van = new THREE.Group(); van.position.set(-5.6, 0, 3.4); van.rotation.y = -0.5;
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.35, 1.3), std('#ffffff', { rough: 0.5 })); body.position.y = 0.95; body.castShadow = true; van.add(body);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 1.24), std('#f2f7fb', { rough: 0.5 })); cab.position.set(1.75, 0.82, 0); van.add(cab);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 1.28), GLASS_MAT); win.position.set(1.95, 1.06, 0); van.add(win);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.26, 1.32), std('#e2564a', { rough: 0.6 })); stripe.position.set(0, 1.0, 0); van.add(stripe);
      const sc = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1.34), crossMat); sc.position.set(-0.2, 0.82, 0); van.add(sc);
      const sc2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.36), std('#ffffff')); sc2.position.set(-0.2, 0.82, 0); van.add(sc2);
      [[-0.8, 0.66], [0.8, 0.66], [1.6, 0.66]].forEach(([wx]) => {
        const wl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14), std('#1f2937', { rough: 0.8 })); wl.rotation.x = Math.PI / 2; wl.position.set(wx, 0.34, 0.62); van.add(wl);
        const wr = wl.clone(); wr.position.z = -0.62; van.add(wr);
      });
      const siren = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 10), new THREE.MeshStandardMaterial({ color: '#ff5a4a', emissive: '#ff5a4a', emissiveIntensity: 1.1 })); siren.position.set(1.3, 1.58, 0); van.add(siren);
      g.add(van);
      g.userData.van = van;
    }
    if (p.id === 'mart') {
      // 과일 상자 진열
      const crate = std('#c9964f', { rough: 0.9 });
      [-3.3, -1.9, 1.9, 3.3].forEach((cx, i) => {
        const c = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.5, 0.8), crate); c.position.set(cx, 0.25, 4.2); c.castShadow = true; g.add(c);
        const col = ['#e2564a', '#ffd23f', '#ff8f4d', '#7ad06a'][i % 4];
        for (let j = 0; j < 6; j++) {
          const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), std(col, { rough: 0.6 }));
          f.position.set(cx - 0.36 + (j % 3) * 0.36, 0.56 + Math.floor(j / 3) * 0.12, 4.08 + (j % 2) * 0.24); g.add(f);
        }
      });
      // 쇼핑카트 모형
      const cart = new THREE.Group(); cart.position.set(4.5, 0, 4.3);
      const basket = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.55, 0.7), std('#dfe7ef', { rough: 0.4, metal: 0.5 })); basket.position.y = 0.75; cart.add(basket);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 6), iron); handle.position.set(-0.56, 1.0, 0); handle.rotation.z = 0.35; cart.add(handle);
      [[-0.36, 0.26], [0.36, 0.26], [-0.36, -0.26], [0.36, -0.26]].forEach(([wx, wz]) => {
        const wl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 10), std('#333')); wl.rotation.x = Math.PI / 2; wl.position.set(wx, 0.12, wz); cart.add(wl);
      });
      g.add(cart);
      const sale = makeLabelSprite('🍎 SALE 50% 🍌', { bg: '#ffe066', color: '#7a3b00', border: '#e2564a', fontSize: 56, scale: 1.15, h: 0.56 });
      sale.position.set(-dims.W / 2 - 1.4, 3.0, 3.6); g.add(sale);
    }
    if (p.id === 'bus') {
      // 버스 정류장 쉘터 + 노선 안내판 + 버스
      const shelter = new THREE.Group(); shelter.position.set(4.3, 0, 0.6); g.add(shelter);
      const sRoof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 1.8), std('#2f6fd6', { rough: 0.6 })); sRoof.position.y = 2.6; sRoof.castShadow = true; shelter.add(sRoof);
      const sBack = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.9, 0.1), GLASS_MAT); sBack.position.set(0, 1.45, 0.82); shelter.add(sBack);
      [-1.6, 1.6].forEach((px) => { const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 0.12), iron); post.position.set(px, 1.3, 0.78); shelter.add(post); });
      const sBench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.5), wood); sBench.position.set(0, 0.5, 0.5); shelter.add(sBench);
      const routeBoard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.5, 0.9), std('#ffffff', { rough: 0.6 })); routeBoard.position.set(-2.2, 1.9, -0.4); shelter.add(routeBoard);
      const routeSpr = makeLabelSprite('🚌 100 · 200 · 300', { bg: '#2563eb', color: '#fff', border: '#ffffff', fontSize: 46, scale: 1.0, h: 0.46 });
      routeSpr.position.set(-2.2, 2.95, -0.4); shelter.add(routeSpr);
      // 파란 버스
      const bus = new THREE.Group(); bus.position.set(7.6, 0, 1.0); bus.rotation.y = -0.12; g.add(bus);
      const bBody = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.0, 2.2), std('#2f6fd6', { rough: 0.5 })); bBody.position.y = 1.45; bBody.castShadow = true; bus.add(bBody);
      const bRoof = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.25, 2.1), std('#e7eef7', { rough: 0.5 })); bRoof.position.y = 2.55; bus.add(bRoof);
      const bWins = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.86, 2.24), GLASS_MAT); bWins.position.y = 1.9; bus.add(bWins);
      const bFront = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 1.9), GLASS_MAT); bFront.position.set(3.12, 1.85, 0); bus.add(bFront);
      const bStripe = new THREE.Mesh(new THREE.BoxGeometry(6.24, 0.34, 2.24), std('#ffd23f', { rough: 0.6 })); bStripe.position.y = 1.0; bus.add(bStripe);
      const bDisp = makeLabelSprite('100', { bg: '#1f2937', color: '#ffe066', border: '#ffe066', fontSize: 54, scale: 0.92, h: 0.42 });
      bDisp.position.set(3.28, 2.2, 0); bus.add(bDisp);
      [[-2.1, 1.12], [2.0, 1.12]].forEach(([wx]) => {
        [1.12, -1.12].forEach((wz) => { const wl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16), std('#1f2937', { rough: 0.8 })); wl.rotation.x = Math.PI / 2; wl.position.set(wx, 0.5, wz); bus.add(wl); });
      });
      // 표지 기둥
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.0, 8), iron); pole.position.set(-1.8, 1.5, 2.4); g.add(pole);
      const stopSign = makeLabelSprite('🚌 버스', { bg: '#2563eb', color: '#fff', border: '#ffd23f', fontSize: 58, scale: 1.15, h: 0.58 }); stopSign.position.set(-1.8, 3.2, 2.4); g.add(stopSign);
    }
    if (p.id === 'shoes') {
      // 지붕 위 큰 운동화 모형
      const shoe = new THREE.Group(); shoe.position.set(0, dims.H + 0.52, 0.5); shoe.rotation.y = 0.25; g.add(shoe);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.24, 0.9), std('#ffffff', { rough: 0.6 })); sole.position.y = 0.12; sole.castShadow = true; shoe.add(sole);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.62, 0.8), std(p.accent, { rough: 0.6 })); body.position.set(-0.1, 0.52, 0); body.castShadow = true; shoe.add(body);
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), std('#ffffff', { rough: 0.6 })); toe.position.set(0.95, 0.44, 0); toe.scale.set(1.1, 0.8, 0.95); shoe.add(toe);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.64, 0.84), std('#ffd23f', { rough: 0.5 })); stripe.position.set(-0.2, 0.5, 0); shoe.add(stripe);
      [[0.25, 0.3], [0.55, 0.3], [0.25, -0.3], [0.55, -0.3]].forEach(([lx, lz]) => { const lace = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.3), std('#ffffff')); lace.position.set(lx, 0.8, lz * 0.7); lace.rotation.x = 0.3; shoe.add(lace); });
      // 쇼윈도 신발 전시
      [-2.65, 2.65].forEach((wx) => {
        const mini = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.34, 0.3), std(wx < 0 ? '#e2564a' : '#2f9e5b', { rough: 0.6 }));
        mini.position.set(wx, 1.32, 2.58); g.add(mini);
      });
      const sz = makeLabelSprite('230 ~ 280', { bg: '#ffffff', color: '#6d4bd1', border: '#6d4bd1', fontSize: 50, scale: 1.0, h: 0.5 });
      sz.position.set(dims.W / 2 + 0.9, dims.H - 0.4, 3.0); g.add(sz);
    }
  }

  PLACES.forEach((p) => {
    const pos = placePos(p);
    const dims = DIMS[p.id] || { W: 8, H: 4.4, D: 5.4 };
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);
    g.rotation.y = buildingYaw(p);
    scene.add(g);

    // 벽 · 지붕
    const wallMat = std(p.wall, { rough: 0.86 });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(dims.W, dims.H, dims.D), wallMat);
    wall.position.y = dims.H / 2; wall.castShadow = true; wall.receiveShadow = true; g.add(wall);
    // 벽 하단 띠 (trim 색)
    const baseBand = new THREE.Mesh(new THREE.BoxGeometry(dims.W + 0.08, 0.42, dims.D + 0.08), std(p.trim, { rough: 0.85 }));
    baseBand.position.y = 0.21; g.add(baseBand);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(dims.W + 0.8, 0.4, dims.D + 0.8), std(p.roof, { rough: 0.8 }));
    roof.position.y = dims.H + 0.2; roof.castShadow = true; g.add(roof);

    // 간판 스프라이트
    const spr = makeLabelSprite(`${p.emoji} ${p.ko.name}`, { bg: 'rgba(255,255,255,0.96)', color: '#22331c', border: p.accent, fontSize: 64, scale: 1.25, h: 0.56 });
    addRoofSign(g, p, dims, spr);

    // 문 · 창문 · 차양 · 계단
    const zF = dims.D / 2;
    addDoor(g, 0, 1.3, zF + 0.02, p.id === 'bus' ? 1.4 : 1.7, p.id === 'bus' ? 2.2 : 2.5, p.id === 'hospital' ? '#5b9bd5' : p.id === 'bus' ? '#2f6fd6' : '#7c5a3a');
    if (dims.W >= 7) {
      addWindow(g, -dims.W * 0.3, 1.72, zF + 0.02, dims.W * 0.24, 1.55);
      addWindow(g, dims.W * 0.3, 1.72, zF + 0.02, dims.W * 0.24, 1.55);
    }
    if (p.id !== 'bus') addAwning(g, dims.W, p.accent, 2.92, 1.25);
    addSteps(g, p.id === 'bus' ? 3.2 : 3.8);
    extras(p, g, dims);

    // 가게 앞 목표 링 (타깃일 때만 보임)
    const fp = frontPos(p);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.0, 2.45, 48),
      new THREE.MeshBasicMaterial({ color: p.accent, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.set(fp.x, 0.045, fp.z); ring.visible = false; scene.add(ring);
    const ring2 = new THREE.Mesh(
      new THREE.RingGeometry(2.55, 2.72, 48),
      new THREE.MeshBasicMaterial({ color: '#fff6c8', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
    );
    ring2.rotation.x = -Math.PI / 2; ring2.position.set(fp.x, 0.05, fp.z); ring2.visible = false; scene.add(ring2);
    // 목표 핀 (내려오는 화살표)
    const pin = makeLabelSprite('👇', { bg: 'rgba(255,255,255,0)', color: '#fff', border: 'rgba(0,0,0,0)', fontSize: 92, scale: 1.35, h: 0.95 });
    pin.position.set(fp.x, 3.0, fp.z); pin.visible = false; scene.add(pin);

    // 충돌 반경
    if (p.id === 'bus') {
      obstacles.push({ x: pos.x, z: pos.z, r: 3.2 });
      // 쉘터와 버스 충돌
      const sh = new THREE.Vector3(4.3, 0, 0.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), buildingYaw(p)).add(new THREE.Vector3(pos.x, 0, pos.z));
      obstacles.push({ x: sh.x, z: sh.z, r: 1.7 });
      const bs = new THREE.Vector3(7.6, 0, 1.0).applyAxisAngle(new THREE.Vector3(0, 1, 0), buildingYaw(p)).add(new THREE.Vector3(pos.x, 0, pos.z));
      obstacles.push({ x: bs.x, z: bs.z, r: 2.4 });
    } else {
      obstacles.push({ x: pos.x, z: pos.z, r: 4.7 });
      if (p.id === 'hospital') {
        const vp = new THREE.Vector3(-5.6, 0, 3.4).applyAxisAngle(new THREE.Vector3(0, 1, 0), buildingYaw(p)).add(new THREE.Vector3(pos.x, 0, pos.z));
        obstacles.push({ x: vp.x, z: vp.z, r: 1.5 });
      }
    }

    handles[p.id] = { def: p, group: g, dims, ring, ring2, pin, front: fp, pos };
  });

  // ================= 가로수 · 가로등 · 배경 집 =================
  const trunkMat = std('#8a5c34', { rough: 0.9 }); const trunkMat2 = std('#74492a', { rough: 0.9 });
  const foliageMats = ['#4fa34a', '#5fb85a', '#3f8f3f', '#6cc063'].map((c) => std(c, { rough: 0.92, flat: true }));
  const blobGeo = new THREE.IcosahedronGeometry(1, 1);
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.28, 1, 8);
  const swayers = [];
  function addTree(x, z, scale = 1) {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const h = 2.4 * scale;
    const trunk = new THREE.Mesh(trunkGeo, rng() > 0.5 ? trunkMat : trunkMat2); trunk.scale.set(scale, h, scale); trunk.position.y = h / 2; trunk.castShadow = true; g.add(trunk);
    const crown = new THREE.Group(); crown.position.y = h + 0.7 * scale; g.add(crown);
    [[0, 0, 0, 1.3], [0.85, -0.2, 0.2, 0.95], [-0.8, -0.15, -0.2, 1.0], [0.15, 0.8, -0.15, 0.9], [-0.3, 0.3, 0.75, 0.8]].forEach(([bx, by, bz, r], i) => {
      const m = new THREE.Mesh(blobGeo, foliageMats[(i + Math.floor(rng() * 4)) % 4]);
      m.position.set(bx * scale, by * scale, bz * scale);
      m.scale.set(r * scale * 1.1, r * scale * 0.95, r * scale * 1.05);
      m.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      m.castShadow = true; crown.add(m);
    });
    g.userData.sway = { node: crown, phase: rng() * 6.28, amt: 0.03 + rng() * 0.02 };
    swayers.push(g); scene.add(g); obstacles.push({ x, z, r: 0.8 * scale });
    return g;
  }
  // 가게 사이사이 가로수 (중간 각도, 반지름 23.6)
  for (let i = 0; i < 8; i++) {
    const a = ((-90 + 22.5 + i * 45) * Math.PI) / 180;
    addTree(Math.cos(a) * 23.8, Math.sin(a) * 23.8, 1.15 + rng() * 0.25);
  }
  // 바깥 배경 나무 링
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.1;
    const rr = 29 + rng() * 5;
    addTree(Math.cos(a) * rr, Math.sin(a) * rr, 1.3 + rng() * 0.4);
    obstacles.pop(); // 배경 나무는 통과 불가 영역 밖이라 충돌 제거
  }
  // 가로등 (가게 사이 길가)
  const lampMat = std('#3f4a5a', { rough: 0.6, metal: 0.3 });
  const lampGlow = new THREE.MeshStandardMaterial({ color: '#fff3b0', emissive: '#ffd23f', emissiveIntensity: 1.2, roughness: 0.4 });
  for (let i = 0; i < 8; i++) {
    const a = ((-90 + 22.5 + i * 45) * Math.PI) / 180;
    const x = Math.cos(a) * 16.4; const z = Math.sin(a) * 16.4;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 8), lampMat); pole.position.set(x, 1.7, z); pole.castShadow = true; scene.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), lampGlow); bulb.position.set(x, 3.5, z); scene.add(bulb);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 10), lampMat); cap.position.set(x, 3.78, z); scene.add(cap);
    obstacles.push({ x, z, r: 0.4 });
  }
  // 배경 집들 (울타리 너머 아기자기한 지붕)
  const pastel = ['#ffd7c2', '#c9e7ff', '#ffe9a8', '#d9f2c6', '#f3d6ff', '#ffc9d6'];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.22;
    const rr = 31 + rng() * 5;
    const w = 3.6 + rng() * 2.4; const h = 2.6 + rng() * 1.8; const d = 3.2 + rng() * 1.6;
    const house = new THREE.Group(); house.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
    house.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(pastel[i % pastel.length], { rough: 0.9 })); b.position.y = h / 2; b.castShadow = true; house.add(b);
    const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.74, 1.5, 4), std(['#d96a4a', '#5b8fd6', '#e0a03c', '#6aa86a'][i % 4], { rough: 0.85 }));
    r.position.y = h + 0.75; r.rotation.y = Math.PI / 4; r.castShadow = true; house.add(r);
    const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.3, h * 0.3, 0.08), GLASS_MAT); win.position.set(0, h * 0.55, d / 2 + 0.02); house.add(win);
    scene.add(house);
  }
  // 꽃밭 (InstancedMesh) — 잔디 가장자리에만
  const flowerPalette = ['#ff7aa8', '#ffd23f', '#ff8f4d', '#b384ff', '#ffffff', '#ff5b6a', '#62c8ff'];
  const flowerCount = 220;
  const bloom = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.115, 0), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 }), flowerCount);
  const fcenter = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 5), new THREE.MeshStandardMaterial({ color: '#ffd93b', roughness: 0.6 }), flowerCount);
  const dummy = new THREE.Object3D(); const col = new THREE.Color();
  let fc = 0; let fg = 0;
  while (fc < flowerCount && fg++ < 4000) {
    const a = rng() * Math.PI * 2; const rr = 17.2 + rng() * 6.2;
    const x = Math.cos(a) * rr; const z = Math.sin(a) * rr;
    if (obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.5)) continue;
    const y = 0.16 + rng() * 0.1;
    dummy.position.set(x, y, z); dummy.rotation.set(0, rng() * 6.28, 0); dummy.scale.setScalar(0.8 + rng() * 0.6); dummy.updateMatrix();
    bloom.setMatrixAt(fc, dummy.matrix); bloom.setColorAt(fc, col.set(flowerPalette[Math.floor(rng() * flowerPalette.length)]));
    dummy.position.set(x, y + 0.12, z); dummy.scale.setScalar(0.85); dummy.updateMatrix(); fcenter.setMatrixAt(fc, dummy.matrix);
    fc++;
  }
  bloom.count = fc; fcenter.count = fc;
  if (bloom.instanceColor) bloom.instanceColor.needsUpdate = true;
  scene.add(bloom, fcenter);

  // ================= 목표 방향 안내 화살표 (바닥 빛나는 화살표) =================
  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, -0.7); arrowShape.lineTo(0.52, 0.1); arrowShape.lineTo(0.22, 0.1);
  arrowShape.lineTo(0.22, 0.62); arrowShape.lineTo(-0.22, 0.62); arrowShape.lineTo(-0.22, 0.1);
  arrowShape.lineTo(-0.52, 0.1); arrowShape.closePath();
  const arrowGeo = new THREE.ShapeGeometry(arrowShape);
  const guideMat1 = new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
  const guideMat2 = new THREE.MeshBasicMaterial({ color: '#fff7c2', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
  const guideArrow = new THREE.Group();
  const gGlow = new THREE.Mesh(arrowGeo, guideMat2); gGlow.rotation.x = -Math.PI / 2; gGlow.scale.set(1.7, 1.7, 1.7); gGlow.position.y = 0.004; guideArrow.add(gGlow);
  const gTip = new THREE.Mesh(arrowGeo, guideMat1); gTip.rotation.x = -Math.PI / 2; guideArrow.add(gTip);
  guideArrow.visible = false;
  scene.add(guideArrow);
  let guideTargetId = null;

  // ================= 파티클: 반짝이 · 폭죽 =================
  const dotTex = canvasTex(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  const SPARK_N = 40;
  const sparkPos = new Float32Array(SPARK_N * 3); const sparkData = [];
  const sparkCol = new Float32Array(SPARK_N * 3);
  for (let i = 0; i < SPARK_N; i++) {
    const a = rng() * Math.PI * 2; const rr = 4 + rng() * 16;
    sparkPos.set([Math.cos(a) * rr, 1.2 + rng() * 5.5, Math.sin(a) * rr], i * 3);
    const c = new THREE.Color(['#fff3a8', '#ffffff', '#ffe08a', '#d6f3ff'][i % 4]); sparkCol.set([c.r, c.g, c.b], i * 3);
    sparkData.push({ bx: Math.cos(a) * rr, bz: Math.sin(a) * rr, by: 1.2 + rng() * 5, ph: rng() * 6.28, sp: 0.4 + rng() * 0.6 });
  }
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkMat = new THREE.PointsMaterial({ size: 0.3, map: dotTex, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  const sparks = new THREE.Points(sparkGeo, sparkMat); scene.add(sparks);

  const bursts = []; const pulses = [];
  const burstPalette = ['#ffd23f', '#ff7aa8', '#62c8ff', '#8ef07a', '#c9a6ff', '#ffffff'];
  function burst(x, y, z, count = 90) {
    const pos = new Float32Array(count * 3); const col = new Float32Array(count * 3); const vel = [];
    for (let i = 0; i < count; i++) {
      pos.set([x, y, z], i * 3);
      const c = new THREE.Color(burstPalette[i % burstPalette.length]); col.set([c.r, c.g, c.b], i * 3);
      const a = Math.random() * Math.PI * 2; const up = 1.5 + Math.random() * 3.8; const sp = 1.2 + Math.random() * 3;
      vel.push({ x: Math.cos(a) * sp, y: up, z: Math.sin(a) * sp });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 0.36, map: dotTex, vertexColors: true, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(geo, mat); scene.add(pts);
    bursts.push({ pts, geo, mat, vel, age: 0, life: 1.8 });
    if (bursts.length > 5) { const b = bursts.shift(); scene.remove(b.pts); b.geo.dispose(); b.mat.dispose(); }
  }
  function pulseRing(x, y, z, color = '#ffe066') {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.74, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); scene.add(m);
    pulses.push({ m, age: 0, life: 1.1 });
  }

  // ================= 카메라 (3인칭 추적 + 드래그 회전) =================
  const cam = { yaw: 0, dist: 11.5, height: 6.6, target: new THREE.Vector3(0, 1.5, SPAWN.z) };
  let avatarRef = null;
  function setAvatar(av) { avatarRef = av; }
  function updateCamera(dt) {
    const p = avatarRef ? avatarRef.position : { x: SPAWN.x, y: 0, z: SPAWN.z };
    const offX = Math.sin(cam.yaw) * cam.dist; const offZ = Math.cos(cam.yaw) * cam.dist;
    // 건물·버스 같은 큰 장애물 안으로 카메라가 들어가지 않게, 막히면 아바타 쪽으로 당겨서 비춥니다.
    let tt = 1;
    for (let k = 0; k < 10; k++) {
      const cx = p.x + offX * tt; const cz = p.z + offZ * tt;
      let blockedC = false;
      for (const o of obstacles) {
        if (o.r < 2.2) continue;
        if (Math.hypot(cx - o.x, cz - o.z) < o.r + 0.9) { blockedC = true; break; }
      }
      if (!blockedC) break;
      tt *= 0.85;
    }
    let cx = p.x + offX * tt; let cz = p.z + offZ * tt;
    const cr = Math.hypot(cx, cz);
    if (cr > 24.5) { cx = (cx / cr) * 24.5; cz = (cz / cr) * 24.5; }
    const desired = new THREE.Vector3(cx, cam.height * (0.55 + 0.45 * tt), cz);
    camera.position.lerp(desired, 1 - Math.exp(-dt * 3.4));
    cam.target.lerp(new THREE.Vector3(p.x, 1.5, p.z), 1 - Math.exp(-dt * 4.6));
    camera.lookAt(cam.target);
  }
  camera.position.set(SPAWN.x, cam.height, SPAWN.z + cam.dist);
  camera.lookAt(SPAWN.x, 1.5, SPAWN.z);

  // ================= 메인 업데이트 =================
  function update(dt, t) {
    swayers.forEach((g) => {
      const s = g.userData.sway; if (!s) return;
      s.node.rotation.z = Math.sin(t * 0.9 + s.phase) * s.amt;
      s.node.rotation.x = Math.sin(t * 0.7 + s.phase * 1.3) * s.amt * 0.6;
    });
    clouds.forEach((c) => { c.sp.position.x += c.speed * dt; if (c.sp.position.x > 150) c.sp.position.x = -150; });
    // 반짝이
    {
      const arr = sparkGeo.attributes.position.array;
      for (let i = 0; i < SPARK_N; i++) {
        const d = sparkData[i]; const ix = i * 3;
        arr[ix] = d.bx + Math.sin(t * d.sp + d.ph) * 0.8;
        arr[ix + 1] = d.by + Math.sin(t * d.sp * 1.3 + d.ph) * 0.4;
        arr[ix + 2] = d.bz + Math.cos(t * d.sp * 0.8 + d.ph) * 0.8;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      sparkMat.opacity = 0.6 + Math.sin(t * 1.9) * 0.25;
    }
    // 목표 링 · 핀 반짝임
    for (const id in handles) {
      const h = handles[id];
      if (!h.ring.visible) continue;
      const k = 0.5 + Math.sin(t * 3.4) * 0.5;
      h.ring.material.opacity = 0.55 + k * 0.45;
      h.ring.scale.setScalar(1 + Math.sin(t * 2.6) * 0.06);
      h.ring2.rotation.z = t * 0.5;
      h.ring2.material.opacity = 0.3 + (1 - k) * 0.5;
      h.pin.position.y = 3.0 + Math.sin(t * 3) * 0.18;
    }
    // 폭죽
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]; b.age += dt;
      const arr = b.geo.attributes.position.array;
      for (let j = 0; j < b.vel.length; j++) {
        const v = b.vel[j]; const k = j * 3;
        v.y -= 4.6 * dt; v.x *= (1 - dt * 0.9); v.z *= (1 - dt * 0.9);
        arr[k] += v.x * dt; arr[k + 1] += v.y * dt; arr[k + 2] += v.z * dt;
        if (arr[k + 1] < 0.05) { arr[k + 1] = 0.05; v.y = 0; }
      }
      b.geo.attributes.position.needsUpdate = true;
      b.mat.opacity = Math.max(0, 1 - b.age / b.life);
      if (b.age >= b.life) { scene.remove(b.pts); b.geo.dispose(); b.mat.dispose(); bursts.splice(i, 1); }
    }
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i]; p.age += dt; const k = p.age / p.life;
      p.m.scale.setScalar(1 + k * 5.5); p.m.material.opacity = Math.max(0, 0.95 * (1 - k));
      if (k >= 1) { scene.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); pulses.splice(i, 1); }
    }
    // 목표 방향 안내 화살표 — 아바타 앞 바닥에서 목표 가게 쪽을 가리켜요
    if (guideTargetId && avatarRef && handles[guideTargetId]) {
      const h = handles[guideTargetId];
      const ax = avatarRef.position.x; const az = avatarRef.position.z;
      const dx = h.front.x - ax; const dz = h.front.z - az; const dist = Math.hypot(dx, dz);
      const show = dist > 2.6;
      guideArrow.visible = show;
      if (show) {
        const ux = dx / dist; const uz = dz / dist;
        const step = 1.9 + Math.sin(t * 4.4) * 0.22;
        guideArrow.position.set(ax + ux * step, 0.09, az + uz * step);
        guideArrow.rotation.y = Math.atan2(ux, uz);
        const k = 0.5 + Math.sin(t * 4.4) * 0.5;
        guideMat1.opacity = 0.62 + k * 0.38;
        guideMat2.opacity = 0.22 + (1 - k) * 0.4;
        guideArrow.scale.setScalar(0.95 + Math.sin(t * 4.4) * 0.08);
      }
    } else guideArrow.visible = false;
    updateCamera(dt);
  }
  stage.addUpdate(update);

  // ================= 충돌 보정 (원형 장애물 미끄러지듯 통과) =================
  function collide(px, pz, nx, nz) {
    let x = nx; let z = nz;
    // 마을 밖으로 못 나감
    const rr = Math.hypot(x, z);
    if (rr > TOWN_RADIUS) { x = (x / rr) * TOWN_RADIUS; z = (z / rr) * TOWN_RADIUS; }
    for (const o of obstacles) {
      const d = Math.hypot(x - o.x, z - o.z);
      if (d >= o.r) continue;
      // 들어왔으면: x 만 이동 / z 만 이동 중 가능한 쪽으로 미끄러지기
      const tryX = Math.hypot(nx - o.x, pz - o.z) >= o.r;
      const tryZ = Math.hypot(px - o.x, nz - o.z) >= o.r;
      if (tryX) { z = pz; x = nx; }
      else if (tryZ) { x = px; z = nz; }
      else { x = px; z = pz; }
    }
    return { x, z };
  }

  // ================= 공개 API =================
  function setTarget(placeId) {
    guideTargetId = placeId && handles[placeId] ? placeId : null;
    for (const id in handles) {
      const h = handles[id]; const on = id === placeId;
      h.ring.visible = on; h.ring2.visible = on; h.pin.visible = on;
    }
    if (!guideTargetId) guideArrow.visible = false;
  }
  function celebrate(placeId) {
    const h = handles[placeId]; if (!h) return;
    burst(h.front.x, 2.2, h.front.z, 110);
    burst(h.front.x, 3.4, h.front.z, 70);
    pulseRing(h.front.x, 0.08, h.front.z, h.def.accent);
    pulseRing(h.front.x, 0.09, h.front.z, '#ffe066');
    burst(0, 4.4, 0, 60);
  }
  function dispose() { /* stage.dispose 가 정리 */ }

  return {
    handles, obstacles, collide, setTarget, celebrate, burst, pulseRing, setAvatar, cam, update, dispose, SPAWN,
    frontOf: (id) => (handles[id] ? handles[id].front : null),
    posOf: (id) => (handles[id] ? handles[id].pos : null),
  };
}
