/**
 * VALKYR GT-01 — Sculpted 3D WebGL Studio Scene, Camera Presets, Paint/Finish & SVG Callouts
 */
import { studioConfigState, updateConfigSummaryUI } from './inquiry.js';

const PAINT_NAMES = {
  '#2e333c': 'Grafit tamno siva',
  '#5a6370': 'Titanijum srebrna',
  '#181b20': 'Obsidijan crna',
  '#1e3454': 'Ponoćno plava',
  '#203d34': 'Smaragdno zelena',
  '#5c1f29': 'Bordo karbon'
};

export const studio3DContext = {
  scene: null,
  bodyPaintMat: null,
  pausedForCinema: false,
  onPaintChanged: null,
  state: null
};

export function initStudio3D() {
  const canvas = document.getElementById('car-canvas');
  const fallback = document.getElementById('webglFallback');
  const THREE = window.THREE;
  if (!canvas || !THREE) {
    if (fallback) fallback.hidden = false;
    return null;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (_) {
    canvas.style.display = 'none';
    if (fallback) fallback.hidden = false;
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#e4e7ec', 14, 34);
  studio3DContext.scene = scene;

  const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 100);

  function createStudioEnvMap() {
    const envCanvas = document.createElement('canvas');
    envCanvas.width = 512;
    envCanvas.height = 256;
    const ctx = envCanvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#ffffff');
    grad.addColorStop(0.32, '#cfd5de');
    grad.addColorStop(0.55, '#8c94a0');
    grad.addColorStop(0.75, '#cfd4dc');
    grad.addColorStop(1.0, '#e8ebef');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fillRect(40, 22, 180, 32);
    ctx.fillRect(290, 18, 170, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(90, 74, 330, 16);

    const tex = new THREE.CanvasTexture(envCanvas);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.encoding = THREE.sRGBEncoding;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromEquirectangular(tex);
    tex.dispose();
    pmrem.dispose();
    return envRT.texture;
  }
  scene.environment = createStudioEnvMap();

  scene.add(new THREE.HemisphereLight(0xffffff, 0xbec5cf, 0.95));

  const keyLight = new THREE.DirectionalLight(0xfffaf3, 1.5);
  keyLight.position.set(7, 10, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 26;
  const sBounds = 6;
  keyLight.shadow.camera.left = -sBounds;
  keyLight.shadow.camera.right = sBounds;
  keyLight.shadow.camera.top = sBounds;
  keyLight.shadow.camera.bottom = -sBounds;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xe6edf8, 1.0);
  rimLight.position.set(-8, 6, -6);
  scene.add(rimLight);

  const frontFill = new THREE.DirectionalLight(0xffffff, 0.65);
  frontFill.position.set(0, 3.5, 9);
  scene.add(frontFill);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(30, 64),
    new THREE.MeshStandardMaterial({ color: 0xe3e7ec, roughness: 0.72, metalness: 0.06 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  [2.95, 3.45].forEach((r, idx) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r, r + (idx === 0 ? 0.02 : 0.008), 96),
      new THREE.MeshBasicMaterial({ color: 0x1e232b, transparent: true, opacity: idx === 0 ? 0.11 : 0.06, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.004;
    scene.add(ring);
  });

  function createShadowTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 64, 18, 128, 64, 120);
    g.addColorStop(0, 'rgba(15,18,24,0.44)');
    g.addColorStop(0.55, 'rgba(15,18,24,0.16)');
    g.addColorStop(1, 'rgba(15,18,24,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
    return new THREE.CanvasTexture(c);
  }
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 2.9),
    new THREE.MeshBasicMaterial({ map: createShadowTexture(), transparent: true, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.006;
  scene.add(contactShadow);

  const bodyPaintMat = new THREE.MeshPhysicalMaterial({
    color: 0x2e333c,
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.25
  });
  studio3DContext.bodyPaintMat = bodyPaintMat;

  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x181b20, metalness: 0.35, roughness: 0.42 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x141820,
    metalness: 0.1,
    roughness: 0.06,
    transparent: true,
    opacity: 0.72,
    clearcoat: 1.0,
    envMapIntensity: 1.4
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.86, metalness: 0.04 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x3b414b, metalness: 0.88, roughness: 0.26 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x626973, metalness: 0.78, roughness: 0.34 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0x9e7b56, metalness: 0.65, roughness: 0.3 });
  const titaniumMat = new THREE.MeshStandardMaterial({ color: 0x8f959d, metalness: 0.92, roughness: 0.22 });
  const headlightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeef5ff, emissiveIntensity: 2.2, roughness: 0.1 });
  const taillightMat = new THREE.MeshStandardMaterial({ color: 0xff2c2c, emissive: 0xe61919, emissiveIntensity: 2.0, roughness: 0.15 });

  const carRoot = new THREE.Group();
  const carBody = new THREE.Group();
  carRoot.add(carBody);
  scene.add(carRoot);

  // Smoother sculpted lower body profile with high curve segments & smooth normals
  const sideProfile = new THREE.Shape();
  sideProfile.moveTo(-2.24, 0.23);
  sideProfile.bezierCurveTo(-2.18, 0.44, -1.92, 0.55, -1.65, 0.62);
  sideProfile.bezierCurveTo(-1.32, 0.70, -1.0, 0.74, -0.65, 0.75);
  sideProfile.lineTo(0.25, 0.76);
  sideProfile.bezierCurveTo(0.95, 0.83, 1.55, 0.82, 1.92, 0.76);
  sideProfile.quadraticCurveTo(2.16, 0.70, 2.24, 0.62);
  sideProfile.lineTo(2.26, 0.32);
  sideProfile.lineTo(1.98, 0.21);
  sideProfile.lineTo(-2.18, 0.21);
  sideProfile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(sideProfile, {
    depth: 1.68,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.095,
    bevelSegments: 8,
    curveSegments: 24
  });
  bodyGeo.translate(0, 0, -0.84);
  bodyGeo.computeVertexNormals();
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyPaintMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  carBody.add(bodyMesh);

  const canopyShape = new THREE.Shape();
  canopyShape.moveTo(-1.05, 0.72);
  canopyShape.bezierCurveTo(-0.68, 1.08, -0.25, 1.18, 0.12, 1.17);
  canopyShape.bezierCurveTo(0.62, 1.16, 1.05, 0.96, 1.4, 0.77);
  canopyShape.lineTo(-1.05, 0.72);

  const canopyGeo = new THREE.ExtrudeGeometry(canopyShape, {
    depth: 1.16,
    bevelEnabled: true,
    bevelThickness: 0.13,
    bevelSize: 0.065,
    bevelSegments: 6,
    curveSegments: 20
  });
  canopyGeo.translate(0, 0, -0.58);
  canopyGeo.computeVertexNormals();
  const canopyMesh = new THREE.Mesh(canopyGeo, glassMat);
  canopyMesh.castShadow = true;
  carBody.add(canopyMesh);

  const spine = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.34), carbonMat);
  spine.position.set(0.42, 1.09, 0);
  spine.rotation.z = -0.14;
  carBody.add(spine);

  for (let i = 0; i < 4; i += 1) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.62), carbonMat);
    slat.position.set(0.88 + i * 0.2, 0.96 - i * 0.04, 0);
    slat.rotation.z = -0.22;
    carBody.add(slat);
  }

  [-0.31, 0.31].forEach((zPos) => {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.36), carbonMat);
    seat.position.set(-0.08, 0.76, zPos);
    seat.rotation.z = 0.24;
    carBody.add(seat);
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.22), caliperMat);
    headrest.position.set(0.02, 0.96, zPos);
    headrest.rotation.z = 0.2;
    carBody.add(headrest);
  });

  [
    { x: -1.36, z: 0.87, r: 0.44, sy: 0.66 },
    { x: -1.36, z: -0.87, r: 0.44, sy: 0.66 },
    { x: 1.38, z: 0.91, r: 0.48, sy: 0.72 },
    { x: 1.38, z: -0.91, r: 0.48, sy: 0.72 }
  ].forEach((f) => {
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(f.r, f.r * 1.06, 0.28, 36), bodyPaintMat);
    arch.rotation.x = Math.PI / 2;
    arch.scale.set(1.14, 1, f.sy);
    arch.position.set(f.x, 0.48, f.z);
    arch.castShadow = true;
    carBody.add(arch);
  });

  [-0.96, 0.96].forEach((zSign) => {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.07, 0.14), carbonMat);
    skirt.position.set(0.02, 0.21, zSign);
    carBody.add(skirt);

    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.14), carbonMat);
    intake.position.set(0.45, 0.52, zSign * 0.98);
    intake.rotation.y = zSign > 0 ? 0.12 : -0.12;
    carBody.add(intake);

    const mirrorStem = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.18), carbonMat);
    mirrorStem.position.set(-0.62, 0.86, zSign * 0.86);
    carBody.add(mirrorStem);
    const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.2), bodyPaintMat);
    mirrorCap.position.set(-0.6, 0.89, zSign * 0.97);
    carBody.add(mirrorCap);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.026, 0.03), caliperMat);
    handle.position.set(0.16, 0.66, Math.sign(zSign) * 0.995);
    carBody.add(handle);
  });

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.045, 1.94), carbonMat);
  splitter.position.set(-2.12, 0.18, 0);
  carBody.add(splitter);

  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 1.24), carbonMat);
  frontGrille.position.set(-2.22, 0.34, 0);
  carBody.add(frontGrille);

  [-0.64, 0.64].forEach((zPos) => {
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.035, 0.16), headlightMat);
    drl.position.set(-1.9, 0.56, zPos);
    drl.rotation.z = 0.22;
    drl.rotation.y = zPos > 0 ? -0.26 : 0.26;
    carBody.add(drl);
  });

  const frontBeamL = new THREE.PointLight(0xeef5ff, 0.9, 5);
  frontBeamL.position.set(-2.55, 0.48, 0.62);
  carBody.add(frontBeamL);
  const frontBeamR = new THREE.PointLight(0xeef5ff, 0.9, 5);
  frontBeamR.position.set(-2.55, 0.48, -0.62);
  carBody.add(frontBeamR);

  const rearLightBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 1.66), taillightMat);
  rearLightBar.position.set(2.26, 0.61, 0);
  carBody.add(rearLightBar);

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.26, 1.72), carbonMat);
  diffuser.position.set(2.12, 0.28, 0);
  carBody.add(diffuser);

  [-0.62, -0.32, 0, 0.32, 0.62].forEach((zPos) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.03), carbonMat);
    fin.position.set(2.18, 0.25, zPos);
    carBody.add(fin);
  });

  [-0.44, 0.44].forEach((zPos) => {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.26, 24), titaniumMat);
    tip.rotation.z = Math.PI / 2;
    tip.position.set(2.28, 0.41, zPos);
    carBody.add(tip);
  });

  // Engine bay detail
  const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.11, 0.32), carbonMat);
  airbox.position.set(1.08, 0.94, 0);
  carBody.add(airbox);
  [-0.24, 0.24].forEach((zPos) => {
    const manifold = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.62, 16), titaniumMat);
    manifold.rotation.z = Math.PI / 2;
    manifold.position.set(1.12, 0.92, zPos);
    carBody.add(manifold);
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.022, 0.024), caliperMat);
    brace.position.set(1.1, 0.97, zPos * 0.6);
    brace.rotation.y = zPos > 0 ? 0.42 : -0.42;
    carBody.add(brace);
  });

  // Active Rear Wing
  const wingGroup = new THREE.Group();
  wingGroup.position.set(1.94, 0.82, 0);
  [-0.48, 0.48].forEach((zPos) => {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.04), carbonMat);
    strut.position.set(0.06, 0.12, zPos);
    strut.rotation.z = 0.2;
    wingGroup.add(strut);
  });
  const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 1.88), carbonMat);
  wingBlade.position.set(0.14, 0.26, 0);
  wingBlade.castShadow = true;
  wingGroup.add(wingBlade);
  [-0.94, 0.94].forEach((zPos) => {
    const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.025), bodyPaintMat);
    endplate.position.set(0.14, 0.26, zPos);
    wingGroup.add(endplate);
  });
  carBody.add(wingGroup);

  // Wheels
  const wheels = [];
  function buildWheel(radius, width, isRear) {
    const wg = new THREE.Group();
    const spinGroup = new THREE.Group();
    wg.add(spinGroup);

    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 40), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;
    spinGroup.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, width + 0.015, 32), rimMat);
    rim.rotation.x = Math.PI / 2;
    spinGroup.add(rim);

    const recess = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, width + 0.02, 32), carbonMat);
    recess.rotation.x = Math.PI / 2;
    spinGroup.add(recess);

    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width * 0.45, 28), rotorMat);
    rotor.rotation.x = Math.PI / 2;
    wg.add(rotor);

    const caliper = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.22, radius * 0.42, width * 0.68), caliperMat);
    caliper.position.set(isRear ? -radius * 0.46 : radius * 0.46, 0.04, 0);
    wg.add(caliper);

    const spokeCount = 10;
    [-1, 1].forEach((side) => {
      for (let i = 0; i < spokeCount; i += 1) {
        const angle = (i / spokeCount) * Math.PI * 2;
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.68, 0.026, 0.028), rimMat);
        spoke.position.set(Math.cos(angle) * radius * 0.32, Math.sin(angle) * radius * 0.32, side * (width / 2 + 0.008));
        spoke.rotation.z = angle;
        spinGroup.add(spoke);
      }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 18), caliperMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.z = side * (width / 2 + 0.015);
      spinGroup.add(hub);
    });

    wg.userData.spinGroup = spinGroup;
    return wg;
  }

  [
    { x: -1.36, y: 0.35, z: 0.9, r: 0.35, w: 0.27, rear: false },
    { x: -1.36, y: 0.35, z: -0.9, r: 0.35, w: 0.27, rear: false },
    { x: 1.38, y: 0.38, z: 0.93, r: 0.38, w: 0.32, rear: true },
    { x: 1.38, y: 0.38, z: -0.93, r: 0.38, w: 0.32, rear: true }
  ].forEach((ws) => {
    const w = buildWheel(ws.r, ws.w, ws.rear);
    w.position.set(ws.x, ws.y, ws.z);
    carRoot.add(w);
    wheels.push(w);
  });

  const state = {
    yaw: -0.68,
    pitch: 0.28,
    radius: 7.4,
    targetYaw: -0.68,
    targetPitch: 0.28,
    targetRadius: 7.4,
    targetLook: new THREE.Vector3(0, 0.55, 0),
    currentLook: new THREE.Vector3(0, 0.55, 0),
    autoRotate: !reducedMotion,
    lightsOn: true,
    wingMode: 'auto',
    rideHeightTarget: 0.0,
    wingAngleTarget: -0.14,
    wingLiftTarget: 0.06,
    activeChapter: 'hero',
    dragging: false,
    lastX: 0,
    lastY: 0,
    manualOverrideTimer: 0
  };
  studio3DContext.state = state;

  const spinBtn = document.getElementById('toggleSpinBtn');
  if (spinBtn) spinBtn.classList.toggle('active', state.autoRotate);

  const cameraPresets = {
    hero: { yaw: -0.68, pitch: 0.27, radius: 7.3, look: [0.0, 0.55, 0.0] },
    aero: { yaw: -1.15, pitch: 0.34, radius: 6.4, look: [0.1, 0.62, 0.0] },
    engine: { yaw: 1.95, pitch: 0.48, radius: 5.2, look: [1.05, 0.72, 0.0] },
    wheel: { yaw: -0.18, pitch: 0.16, radius: 3.9, look: [-1.25, 0.36, 0.65] },
    lights: { yaw: -2.42, pitch: 0.22, radius: 5.3, look: [0.6, 0.56, 0.0] }
  };

  const chapterCallouts = {
    hero: [],
    aero: [
      { pos: [-2.12, 0.22, 0.6], dx: 120, dy: 90, kicker: 'Prednji spliter', title: 'Karbonska oštrica', val: 'Usmerava vazduh ispod podnice' },
      { pos: [1.98, 1.08, 0.0], dx: -95, dy: -85, kicker: 'Aktivni spojler', title: '840 kg potiska', val: 'Automatski ugao do 22°' }
    ],
    engine: [
      { pos: [1.1, 0.96, 0.0], dx: -115, dy: -90, kicker: 'Srednji motor', title: '4.0L V8 Twin-Turbo', val: '920 KS · 8.800 o/min' },
      { pos: [2.28, 0.42, 0.44], dx: -120, dy: 80, kicker: 'Izduvni sistem', title: 'Brušeni titanijum', val: 'Dvojni centralni topovi' }
    ],
    wheel: [
      { pos: [-1.36, 0.38, 1.04], dx: 135, dy: -95, kicker: 'Pneumatici', title: '265/35 ZR20', val: 'Kovane tamno sive felne' },
      { pos: [-1.18, 0.4, 0.96], dx: 145, dy: 70, kicker: 'Kočnice', title: '420 mm CCM', val: '6-klipne bronzane čeljusti' }
    ],
    lights: [
      { pos: [-1.92, 0.58, 0.64], dx: 110, dy: -90, kicker: 'Prednja svetla', title: 'Matrix Laser', val: 'Domet snopa do 650 m' },
      { pos: [2.26, 0.62, 0.0], dx: -120, dy: -80, kicker: 'Zadnja optika', title: 'OLED traka 1.72 m', val: 'Dinamičko stop svetlo' }
    ]
  };

  const calloutSvg = document.getElementById('calloutSvg');
  const pinEls = [document.getElementById('pin-0'), document.getElementById('pin-1'), document.getElementById('pin-2')];
  const tmpVec = new THREE.Vector3();

  function applyCameraPreset(key) {
    const p = cameraPresets[key] || cameraPresets.hero;
    state.activeChapter = key;
    state.targetYaw = p.yaw;
    state.targetPitch = p.pitch;
    state.targetRadius = p.radius;
    state.targetLook.set(p.look[0], p.look[1], p.look[2]);
    document.querySelectorAll('[data-cam]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cam === key);
    });
  }

  function updateCalloutArrows() {
    if (!calloutSvg) return;
    const list = chapterCallouts[state.activeChapter] || [];
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    calloutSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);

    if (!list.length || w < 960) {
      calloutSvg.innerHTML = '';
      pinEls.forEach((el) => el && el.classList.remove('visible'));
      return;
    }

    let svgMarkup = `
      <defs>
        <marker id="arrowHead" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,1 L7,4 L0,7" fill="none" stroke="#1b1f26" stroke-width="1.3"></path>
        </marker>
      </defs>
    `;

    pinEls.forEach((pin, idx) => {
      if (!pin) return;
      const item = list[idx];
      if (!item) {
        pin.classList.remove('visible');
        return;
      }
      tmpVec.set(item.pos[0], item.pos[1] + state.rideHeightTarget, item.pos[2]);
      tmpVec.project(camera);
      if (tmpVec.z > 1) {
        pin.classList.remove('visible');
        return;
      }

      const sx = (tmpVec.x * 0.5 + 0.5) * w;
      const sy = (-tmpVec.y * 0.5 + 0.5) * h;
      const ex = Math.max(24, Math.min(w - 280, sx + item.dx));
      const ey = Math.max(90, Math.min(h - 150, sy + item.dy));
      const midX = sx + (ex - sx) * 0.52;

      svgMarkup += `
        <circle class="callout-ring" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="6" style="transform-origin:${sx.toFixed(1)}px ${sy.toFixed(1)}px"></circle>
        <circle class="callout-dot" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="4.5"></circle>
        <path class="callout-line" marker-end="url(#arrowHead)" d="M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${midX.toFixed(1)} ${ey.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)}"></path>
      `;

      pin.innerHTML = `
        <div class="spec-pin-kicker">${item.kicker}</div>
        <div class="spec-pin-title">${item.title}</div>
        <div class="spec-pin-value">${item.val}</div>
      `;
      const leftPos = item.dx >= 0 ? ex + 12 : Math.max(16, ex - 256);
      pin.style.left = `${leftPos}px`;
      pin.style.top = `${ey - 34}px`;
      pin.classList.add('visible');
    });

    calloutSvg.innerHTML = svgMarkup;
  }

  canvas.addEventListener('pointerdown', (e) => {
    state.dragging = true;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.autoRotate = false;
    state.manualOverrideTimer = 6.0;
    if (spinBtn) spinBtn.classList.remove('active');
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!state.dragging) return;
    const dx = e.clientX - state.lastX;
    const dy = e.clientY - state.lastY;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.targetYaw -= dx * 0.0085;
    state.targetPitch = Math.max(0.08, Math.min(1.05, state.targetPitch + dy * 0.0055));
    state.manualOverrideTimer = 6.0;
  });

  window.addEventListener('pointerup', () => { state.dragging = false; });

  document.querySelectorAll('[data-cam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.manualOverrideTimer = 0;
      applyCameraPreset(btn.dataset.cam);
    });
  });

  const lightsBtn = document.getElementById('toggleLightsBtn');
  if (lightsBtn) {
    lightsBtn.addEventListener('click', () => {
      state.lightsOn = !state.lightsOn;
      headlightMat.emissiveIntensity = state.lightsOn ? 2.2 : 0.0;
      taillightMat.emissiveIntensity = state.lightsOn ? 2.0 : 0.15;
      frontBeamL.intensity = state.lightsOn ? 0.9 : 0.0;
      frontBeamR.intensity = state.lightsOn ? 0.9 : 0.0;
      lightsBtn.textContent = `Svetla: ${state.lightsOn ? 'ON' : 'OFF'}`;
      lightsBtn.classList.toggle('active', state.lightsOn);
    });
  }

  const wingBtn = document.getElementById('toggleWingBtn');
  if (wingBtn) {
    wingBtn.addEventListener('click', () => {
      const order = ['auto', 'up', 'down'];
      const next = order[(order.indexOf(state.wingMode) + 1) % order.length];
      state.wingMode = next;
      const label = next === 'auto' ? 'AUTO' : next === 'up' ? 'MAX' : 'RAVNO';
      wingBtn.textContent = `Krilo: ${label}`;
      wingBtn.classList.toggle('active', next !== 'down');
    });
  }

  if (spinBtn) {
    spinBtn.addEventListener('click', () => {
      state.autoRotate = !state.autoRotate;
      spinBtn.classList.toggle('active', state.autoRotate);
    });
  }

  const zoomInBtn = document.getElementById('zoomInBtn');
  if (zoomInBtn) zoomInBtn.addEventListener('click', () => { state.targetRadius = Math.max(3.2, state.targetRadius - 0.8); });
  const zoomOutBtn = document.getElementById('zoomOutBtn');
  if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => { state.targetRadius = Math.min(11.5, state.targetRadius + 0.8); });

  const freeOrbitBtn = document.getElementById('freeOrbitBtn');
  if (freeOrbitBtn) {
    freeOrbitBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      applyCameraPreset('hero');
      state.autoRotate = false;
      if (spinBtn) spinBtn.classList.remove('active');
    });
  }

  const paintFinishes = [
    { label: 'Metalik', metalness: 0.72, roughness: 0.24, clearcoat: 1.0, clearcoatRoughness: 0.14 },
    { label: 'Saten', metalness: 0.58, roughness: 0.44, clearcoat: 0.35, clearcoatRoughness: 0.32 },
    { label: 'Mat', metalness: 0.32, roughness: 0.76, clearcoat: 0.05, clearcoatRoughness: 0.7 }
  ];
  let currentFinishIdx = 0;

  function applyCarPaint(hex, customName) {
    const norm = hex.toLowerCase();
    bodyPaintMat.color.set(norm);
    const picker = document.getElementById('customColorPicker');
    if (picker) picker.value = norm;
    studioConfigState.paintHex = norm;
    studioConfigState.paintName = customName || PAINT_NAMES[norm] || 'Custom ton po izboru';
    updateConfigSummaryUI();
    if (studio3DContext.onPaintChanged) studio3DContext.onPaintChanged();
  }

  function applyPaintFinish(idx) {
    currentFinishIdx = idx % paintFinishes.length;
    const f = paintFinishes[currentFinishIdx];
    bodyPaintMat.metalness = f.metalness;
    bodyPaintMat.roughness = f.roughness;
    bodyPaintMat.clearcoat = f.clearcoat;
    bodyPaintMat.clearcoatRoughness = f.clearcoatRoughness;
    bodyPaintMat.needsUpdate = true;
    const btn = document.getElementById('paintFinishBtn');
    if (btn) btn.textContent = f.label;
    studioConfigState.finish = f.label;
    updateConfigSummaryUI();
    if (studio3DContext.onPaintChanged) studio3DContext.onPaintChanged();
  }

  document.querySelectorAll('.swatch-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      document.querySelectorAll('.swatch-dot').forEach((d) => d.classList.remove('active'));
      dot.classList.add('active');
      applyCarPaint(dot.dataset.paint, dot.getAttribute('title'));
    });
  });

  const customPickerEl = document.getElementById('customColorPicker');
  if (customPickerEl) {
    customPickerEl.addEventListener('input', (e) => {
      document.querySelectorAll('.swatch-dot').forEach((d) => d.classList.remove('active'));
      applyCarPaint(e.target.value, 'Custom boja po izboru');
    });
  }

  const paintFinishBtn = document.getElementById('paintFinishBtn');
  if (paintFinishBtn) {
    paintFinishBtn.addEventListener('click', () => applyPaintFinish(currentFinishIdx + 1));
  }

  // Scroll-linked chapters
  const chapterEls = Array.from(document.querySelectorAll('[data-chapter]'));
  const heroHud = document.getElementById('heroHud');
  const dragHint = document.getElementById('dragHint');
  const detaljiSec = document.getElementById('detalji');

  window.addEventListener('scroll', () => {
    if (heroHud) heroHud.classList.toggle('dimmed', window.scrollY > 140);
    if (dragHint) dragHint.style.opacity = window.scrollY > 160 ? '0' : '0.88';

    if (state.manualOverrideTimer <= 0 && detaljiSec && window.scrollY < detaljiSec.offsetTop - 160) {
      if (window.scrollY < window.innerHeight * 0.25) {
        chapterEls.forEach((el) => el.classList.remove('is-active'));
        if (state.activeChapter !== 'hero') applyCameraPreset('hero');
        return;
      }
      const center = window.innerHeight * 0.5;
      let closest = null;
      let minDist = Infinity;
      chapterEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const dist = Math.abs(rect.top + rect.height / 2 - center);
        if (dist < minDist) {
          minDist = dist;
          closest = el;
        }
      });
      if (closest && minDist < window.innerHeight * 0.65) {
        chapterEls.forEach((el) => el.classList.toggle('is-active', el === closest));
        const key = closest.dataset.chapter;
        if (state.activeChapter !== key) applyCameraPreset(key);
      }
    }
  }, { passive: true });

  function resizeRenderer() {
    const stage = document.getElementById('stickyStage');
    const w = (stage && stage.clientWidth) || window.innerWidth;
    const h = (stage && stage.clientHeight) || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', resizeRenderer);
  resizeRenderer();

  let lastTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    if (studio3DContext.pausedForCinema || document.hidden) {
      lastTime = now;
      return;
    }
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (state.manualOverrideTimer > 0) {
      state.manualOverrideTimer = Math.max(0, state.manualOverrideTimer - dt);
    }
    if (state.autoRotate && !state.dragging && state.activeChapter === 'hero') {
      state.targetYaw += dt * 0.16;
    }

    const damp = 1 - Math.exp(-5.5 * dt);
    state.yaw += (state.targetYaw - state.yaw) * damp;
    state.pitch += (state.targetPitch - state.pitch) * damp;
    state.radius += (state.targetRadius - state.radius) * damp;
    state.currentLook.lerp(state.targetLook, damp);

    camera.position.set(
      state.currentLook.x + Math.sin(state.yaw) * Math.cos(state.pitch) * state.radius,
      state.currentLook.y + Math.sin(state.pitch) * state.radius,
      state.currentLook.z + Math.cos(state.yaw) * Math.cos(state.pitch) * state.radius
    );
    camera.lookAt(state.currentLook);

    carBody.position.y += (state.rideHeightTarget - carBody.position.y) * damp;
    let targetWingLift = state.wingLiftTarget;
    let targetWingAngle = state.wingAngleTarget;
    if (state.wingMode === 'up') {
      targetWingLift = 0.16;
      targetWingAngle = -0.34;
    }
    if (state.wingMode === 'down') {
      targetWingLift = 0.0;
      targetWingAngle = 0.0;
    }
    wingGroup.position.y += (0.82 + targetWingLift - wingGroup.position.y) * damp;
    wingBlade.rotation.z += (targetWingAngle - wingBlade.rotation.z) * damp;

    wheels.forEach((w) => {
      if (state.autoRotate && state.activeChapter === 'hero') {
        w.userData.spinGroup.rotation.z -= dt * 0.45;
      }
    });

    renderer.render(scene, camera);
    updateCalloutArrows();
  }
  requestAnimationFrame(animate);

  return studio3DContext;
}
