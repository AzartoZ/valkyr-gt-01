/**
 * VALKYR GT-01 — Sculpted GLB 3D WebGL Studio, PBR Materials,
 * Dihedral Doors, Wind-Tunnel Aero Streamlines, V8 Rev FX & SVG Callouts
 */
import { studioConfigState, updateConfigSummaryUI } from './inquiry.js';
import { loadGLBModel } from './glb-loader.js';
import { createStudioEnvMap, createCarMaterialSet } from './car-materials.js';

export const CAR_GLB_URL = './static/media/valkyr-gt01.glb';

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
  triggerRevFX: null,
  state: null
};

function createTurntableTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  // Subtle architectural degree tick marks on studio floor turntable
  ctx.translate(256, 256);
  ctx.strokeStyle = 'rgba(26, 31, 40, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 212, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(158, 123, 86, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 242, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 72; i += 1) {
    const ang = (i / 72) * Math.PI * 2;
    const major = i % 6 === 0;
    const r0 = major ? 218 : 228;
    const r1 = 238;
    ctx.strokeStyle = major ? 'rgba(26, 31, 40, 0.24)' : 'rgba(26, 31, 40, 0.10)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
    ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createAeroFlowSystem(THREE) {
  const group = new THREE.Group();
  group.name = 'AeroStreamlines';
  group.visible = false;

  // Scrolling glowing pulse texture for wind-tunnel streamlines
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 16;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 16);
  const g1 = ctx.createLinearGradient(0, 0, 128, 0);
  g1.addColorStop(0.0, 'rgba(120, 185, 255, 0)');
  g1.addColorStop(0.45, 'rgba(185, 224, 255, 0.55)');
  g1.addColorStop(0.75, 'rgba(255, 255, 255, 0.95)');
  g1.addColorStop(1.0, 'rgba(120, 185, 255, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 2, 128, 12);

  const g2 = ctx.createLinearGradient(128, 0, 256, 0);
  g2.addColorStop(0.0, 'rgba(196, 154, 108, 0)');
  g2.addColorStop(0.5, 'rgba(218, 178, 130, 0.55)');
  g2.addColorStop(0.8, 'rgba(255, 232, 198, 0.85)');
  g2.addColorStop(1.0, 'rgba(196, 154, 108, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(128, 2, 128, 12);

  const flowTex = new THREE.CanvasTexture(c);
  flowTex.wrapS = THREE.RepeatWrapping;
  flowTex.wrapT = THREE.ClampToEdgeWrapping;
  flowTex.repeat.set(2.4, 1);

  const streamMat = new THREE.MeshBasicMaterial({
    map: flowTex,
    color: 0xd8ecff,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  // 11 sculpted streamlines flowing over hood, canopy, fenders, side intakes & kicking up off rear wing
  const paths = [
    // Centerline & upper canopy flows
    [[-3.4, 0.24, 0.00], [-2.2, 0.34, 0.00], [-1.3, 0.68, 0.00], [-0.1, 1.24, 0.00], [1.1, 1.05, 0.00], [2.1, 1.15, 0.00], [3.5, 1.48, 0.00]],
    [[-3.4, 0.26, 0.28], [-2.2, 0.38, 0.30], [-1.3, 0.72, 0.32], [-0.1, 1.22, 0.34], [1.1, 1.04, 0.38], [2.1, 1.13, 0.36], [3.5, 1.44, 0.34]],
    [[-3.4, 0.26, -0.28], [-2.2, 0.38, -0.30], [-1.3, 0.72, -0.32], [-0.1, 1.22, -0.34], [1.1, 1.04, -0.38], [2.1, 1.13, -0.36], [3.5, 1.44, -0.34]],
    // Fender shoulder flows over flying buttresses
    [[-3.4, 0.30, 0.64], [-2.1, 0.56, 0.70], [-1.3, 0.87, 0.78], [0.0, 0.86, 0.86], [1.3, 0.99, 0.80], [2.1, 1.08, 0.76], [3.5, 1.32, 0.74]],
    [[-3.4, 0.30, -0.64], [-2.1, 0.56, -0.70], [-1.3, 0.87, -0.78], [0.0, 0.86, -0.86], [1.3, 0.99, -0.80], [2.1, 1.08, -0.76], [3.5, 1.32, -0.74]],
    // Side waist Venturi channel flows feeding C-blade intakes
    [[-3.3, 0.22, 0.92], [-2.0, 0.28, 1.08], [-0.8, 0.44, 0.96], [0.5, 0.48, 0.98], [1.5, 0.56, 1.15], [2.4, 0.54, 1.06], [3.5, 0.68, 0.94]],
    [[-3.3, 0.22, -0.92], [-2.0, 0.28, -1.08], [-0.8, 0.44, -0.96], [0.5, 0.48, -0.98], [1.5, 0.56, -1.15], [2.4, 0.54, -1.06], [3.5, 0.68, -0.94]],
    // Underbody Venturi diffuser upwash streams
    [[-3.2, 0.14, 0.38], [-1.8, 0.12, 0.40], [0.0, 0.12, 0.40], [1.8, 0.16, 0.42], [2.5, 0.34, 0.44], [3.5, 0.62, 0.48]],
    [[-3.2, 0.14, -0.38], [-1.8, 0.12, -0.40], [0.0, 0.12, -0.40], [1.8, 0.16, -0.42], [2.5, 0.34, -0.44], [3.5, 0.62, -0.48]]
  ];

  paths.forEach((pts) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const tubeGeo = new THREE.TubeGeometry(curve, 52, 0.011, 6, false);
    const mesh = new THREE.Mesh(tubeGeo, streamMat);
    group.add(mesh);
  });

  return { group, flowTex, streamMat };
}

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

  const isSmallScreen = window.innerWidth <= 768;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#e4e7ec', 15, 36);
  studio3DContext.scene = scene;

  const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 100);
  scene.environment = createStudioEnvMap(THREE, renderer, false);

  // Architectural 3-point + top softbox studio lighting
  scene.add(new THREE.HemisphereLight(0xffffff, 0xbec6d2, 0.92));

  const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.62);
  keyLight.position.set(7.5, 11.5, 6.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(isSmallScreen ? 1024 : 2048, isSmallScreen ? 1024 : 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 28;
  const sBounds = 5.5;
  keyLight.shadow.camera.left = -sBounds;
  keyLight.shadow.camera.right = sBounds;
  keyLight.shadow.camera.top = sBounds;
  keyLight.shadow.camera.bottom = -sBounds;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xdce8fa, 1.05);
  rimLight.position.set(-8.5, 6.5, -6.5);
  scene.add(rimLight);

  const bronzeWarmFill = new THREE.DirectionalLight(0xf6e6d3, 0.55);
  bronzeWarmFill.position.set(4.0, 2.8, -8.5);
  scene.add(bronzeWarmFill);

  const frontFill = new THREE.DirectionalLight(0xffffff, 0.55);
  frontFill.position.set(-6.0, 3.2, 7.0);
  scene.add(frontFill);

  // Studio cyclorama floor + architectural turntable ring
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(32, 64),
    new THREE.MeshStandardMaterial({ color: 0xe3e7ec, roughness: 0.66, metalness: 0.08 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const turntable = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    new THREE.MeshBasicMaterial({ map: createTurntableTexture(THREE), transparent: true, depthWrite: false })
  );
  turntable.rotation.x = -Math.PI / 2;
  turntable.position.y = 0.005;
  scene.add(turntable);

  function createShadowTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 64, 16, 128, 64, 122);
    g.addColorStop(0, 'rgba(12,15,22,0.52)');
    g.addColorStop(0.55, 'rgba(12,15,22,0.20)');
    g.addColorStop(1, 'rgba(12,15,22,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
    return new THREE.CanvasTexture(c);
  }
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 2.85),
    new THREE.MeshBasicMaterial({ map: createShadowTexture(), transparent: true, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.007;
  scene.add(contactShadow);

  // PBR Material Set shared across every mesh in valkyr-gt01.glb
  const carMats = createCarMaterialSet(THREE, { isNight: false });
  const bodyPaintMat = carMats.bodyPaint;
  studio3DContext.bodyPaintMat = bodyPaintMat;

  const carStageRoot = new THREE.Group();
  scene.add(carStageRoot);

  // Dynamic lights attached to car for headlights, rear OLED, engine glow & V8 rev exhaust flash
  const frontBeamL = new THREE.PointLight(0xeef5ff, 0.85, 5.5);
  frontBeamL.position.set(-2.55, 0.48, 0.62);
  carStageRoot.add(frontBeamL);
  const frontBeamR = new THREE.PointLight(0xeef5ff, 0.85, 5.5);
  frontBeamR.position.set(-2.55, 0.48, -0.62);
  carStageRoot.add(frontBeamR);

  const exhaustFlashLight = new THREE.PointLight(0x6bb4ff, 0.0, 4.8);
  exhaustFlashLight.position.set(2.85, 0.45, 0.0);
  carStageRoot.add(exhaustFlashLight);

  const engineBayLight = new THREE.PointLight(0xffb470, 0.0, 2.4);
  engineBayLight.position.set(1.20, 0.86, 0.0);
  carStageRoot.add(engineBayLight);

  // Real-time 3D Wind-Tunnel Aero Streamline System
  const aeroFlow = createAeroFlowSystem(THREE);
  carStageRoot.add(aeroFlow.group);

  // Rig references populated once GLB finishes loading
  const rig = {
    loaded: false,
    chassis: null,
    chassisBaseY: 0,
    doorL: null,
    doorR: null,
    wingLift: null,
    wingLiftBaseY: 0.80,
    wingBlade: null,
    wheelSteerFL: null,
    wheelSteerFR: null,
    wheelSpins: [],
    exhaustFlameL: null,
    exhaustFlameR: null
  };

  loadGLBModel(THREE, CAR_GLB_URL, (matName) => carMats.resolve(matName))
    .then(({ root, nodesByName }) => {
      carStageRoot.add(root);
      rig.chassis = nodesByName.Valkyr_Chassis || null;
      rig.chassisBaseY = rig.chassis ? rig.chassis.position.y : 0;
      rig.doorL = nodesByName.Door_L_Pivot || null;
      rig.doorR = nodesByName.Door_R_Pivot || null;
      rig.wingLift = nodesByName.Wing_Lift_Pivot || null;
      rig.wingLiftBaseY = rig.wingLift ? rig.wingLift.position.y : 0.80;
      rig.wingBlade = nodesByName.Wing_Blade_Pivot || null;
      rig.wheelSteerFL = nodesByName.Wheel_FL_Steer || null;
      rig.wheelSteerFR = nodesByName.Wheel_FR_Steer || null;
      rig.wheelSpins = [
        nodesByName.Wheel_FL_Spin,
        nodesByName.Wheel_FR_Spin,
        nodesByName.Wheel_RL_Spin,
        nodesByName.Wheel_RR_Spin
      ].filter(Boolean);
      rig.exhaustFlameL = nodesByName.Exhaust_Flame_L || null;
      rig.exhaustFlameR = nodesByName.Exhaust_Flame_R || null;
      if (rig.exhaustFlameL) rig.exhaustFlameL.visible = false;
      if (rig.exhaustFlameR) rig.exhaustFlameR.visible = false;
      rig.loaded = true;
    })
    .catch(() => {
      if (fallback) fallback.hidden = false;
    });

  // Studio animation & interactive state
  const state = {
    // Cinematic low-angle intro sweep on first load
    yaw: reducedMotion ? -0.68 : -1.32,
    pitch: reducedMotion ? 0.25 : 0.13,
    radius: reducedMotion ? 7.1 : 10.2,
    targetYaw: -0.68,
    targetPitch: 0.25,
    targetRadius: 7.1,
    targetLook: new THREE.Vector3(0, 0.54, 0),
    currentLook: new THREE.Vector3(0, 0.54, 0),
    introTimer: reducedMotion ? 0.0 : 2.2,
    autoRotate: !reducedMotion,
    lightsOn: true,
    doorsOpen: false,
    doorProgress: 0.0,
    aeroFlowOn: false,
    aeroFlowOpacity: 0.0,
    wingMode: 'auto',
    rideHeightTarget: 0.0,
    wingAngleTarget: -0.14,
    wingLiftTarget: 0.06,
    steerTarget: 0.0,
    steerCurrent: 0.0,
    revPulse: 0.0,
    activeChapter: 'hero',
    dragging: false,
    lastX: 0,
    lastY: 0,
    manualOverrideTimer: 0,
    aspectRadiusMult: 1.0,
    portraitLookOffsetY: 0.0,
    stageVisible: true
  };
  studio3DContext.state = state;

  studio3DContext.triggerRevFX = () => {
    state.revPulse = 1.0;
  };

  const spinBtn = document.getElementById('toggleSpinBtn');
  if (spinBtn) spinBtn.classList.toggle('active', state.autoRotate);

  const cameraPresets = {
    hero: { yaw: -0.68, pitch: 0.25, radius: 7.1, look: [0.0, 0.54, 0.0] },
    aero: { yaw: -1.12, pitch: 0.31, radius: 6.5, look: [0.1, 0.60, 0.0] },
    engine: { yaw: 2.02, pitch: 0.48, radius: 4.9, look: [1.05, 0.72, 0.0] },
    wheel: { yaw: -0.22, pitch: 0.16, radius: 3.7, look: [-1.28, 0.36, 0.65] },
    lights: { yaw: -2.42, pitch: 0.22, radius: 5.2, look: [0.55, 0.54, 0.0] }
  };

  const chapterCallouts = {
    hero: [],
    aero: [
      { pos: [-2.18, 0.20, 0.64], dx: 120, dy: 90, kicker: 'Prednji spliter', title: 'Karbonska oštrica', val: 'Usmerava vazduh ispod podnice' },
      { pos: [1.98, 1.08, 0.0], dx: -95, dy: -85, kicker: 'Aktivni spojler', title: '840 kg potiska', val: 'Automatski ugao do 22°' }
    ],
    engine: [
      { pos: [1.14, 0.86, 0.0], dx: -115, dy: -90, kicker: 'Srednji motor', title: '4.0L V8 Twin-Turbo', val: '920 KS · 8.800 o/min' },
      { pos: [2.32, 0.40, 0.41], dx: -120, dy: 80, kicker: 'Izduvni sistem', title: 'Brušeni titanijum', val: 'Dvojni centralni topovi' }
    ],
    wheel: [
      { pos: [-1.36, 0.38, 1.02], dx: 135, dy: -95, kicker: 'Pneumatici', title: '265/35 ZR20', val: 'Kovane tamno sive felne' },
      { pos: [-1.18, 0.40, 0.94], dx: 145, dy: 70, kicker: 'Kočnice', title: '420 mm CCM', val: '6-klipne bronzane čeljusti' }
    ],
    lights: [
      { pos: [-1.92, 0.54, 0.72], dx: 110, dy: -90, kicker: 'Prednja svetla', title: 'Matrix Laser', val: 'Domet snopa do 650 m' },
      { pos: [2.27, 0.60, 0.0], dx: -120, dy: -80, kicker: 'Zadnja optika', title: 'OLED traka 1.72 m', val: 'Dinamičko stop svetlo' }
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
    // Turn front wheels subtly toward viewer on Wheel preset!
    state.steerTarget = key === 'wheel' ? 0.36 : 0.0;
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

  // Pointer orbit + 2-finger pinch-to-zoom controls for mobile & desktop
  const activePointers = new Map();
  let lastPinchDist = 0;

  function getPinchDistance() {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  canvas.addEventListener('pointerdown', (e) => {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    state.dragging = true;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.autoRotate = false;
    state.introTimer = 0;
    state.manualOverrideTimer = 6.0;
    if (spinBtn) spinBtn.classList.remove('active');
    const hint = document.getElementById('dragHint');
    if (hint) hint.style.opacity = '0';
    if (activePointers.size === 2) {
      lastPinchDist = getPinchDistance();
    }
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.size >= 2) {
      const dist = getPinchDistance();
      if (lastPinchDist > 0 && dist > 0) {
        const delta = lastPinchDist - dist;
        state.targetRadius = Math.max(3.1, Math.min(11.5, state.targetRadius + delta * 0.018));
      }
      lastPinchDist = dist;
      state.manualOverrideTimer = 6.0;
      return;
    }

    if (!state.dragging) return;
    const dx = e.clientX - state.lastX;
    const dy = e.clientY - state.lastY;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    state.targetYaw -= dx * 0.009;
    state.targetPitch = Math.max(0.08, Math.min(1.08, state.targetPitch + dy * 0.0055));
    state.manualOverrideTimer = 6.0;
  });

  function releasePointer(e) {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) lastPinchDist = 0;
    if (activePointers.size === 0) {
      state.dragging = false;
    } else if (activePointers.size === 1) {
      const remaining = Array.from(activePointers.values())[0];
      state.lastX = remaining.x;
      state.lastY = remaining.y;
    }
  }
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);
  window.addEventListener('pointerup', () => {
    if (activePointers.size === 0) state.dragging = false;
  });

  // Mobile Studio Dock collapse / expand toggle
  const studioDockEl = document.getElementById('studioDock');
  const dockCollapseBtn = document.getElementById('dockCollapseBtn');
  if (studioDockEl && dockCollapseBtn) {
    dockCollapseBtn.addEventListener('click', () => {
      const collapsed = studioDockEl.classList.toggle('is-collapsed');
      dockCollapseBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      dockCollapseBtn.textContent = collapsed ? 'Kontrole ▴' : 'Sakrij ▾';
    });
  }

  document.querySelectorAll('[data-cam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.manualOverrideTimer = 0;
      state.introTimer = 0;
      applyCameraPreset(btn.dataset.cam);
    });
  });

  const doorsBtn = document.getElementById('toggleDoorsBtn');
  if (doorsBtn) {
    doorsBtn.addEventListener('click', () => {
      state.doorsOpen = !state.doorsOpen;
      doorsBtn.textContent = `Vrata: ${state.doorsOpen ? 'OTVORENA' : 'ZATVORENA'}`;
      doorsBtn.classList.toggle('active', state.doorsOpen);
    });
  }

  const aeroFlowBtn = document.getElementById('toggleAeroFlowBtn');
  if (aeroFlowBtn) {
    aeroFlowBtn.addEventListener('click', () => {
      state.aeroFlowOn = !state.aeroFlowOn;
      aeroFlowBtn.textContent = `Aero tok: ${state.aeroFlowOn ? 'ON' : 'OFF'}`;
      aeroFlowBtn.classList.toggle('active', state.aeroFlowOn);
    });
  }

  const lightsBtn = document.getElementById('toggleLightsBtn');
  if (lightsBtn) {
    lightsBtn.addEventListener('click', () => {
      state.lightsOn = !state.lightsOn;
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
  if (zoomInBtn) zoomInBtn.addEventListener('click', () => { state.targetRadius = Math.max(3.1, state.targetRadius - 0.8); });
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
    { label: 'Metalik', metalness: 0.74, roughness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.09 },
    { label: 'Saten', metalness: 0.58, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.30 },
    { label: 'Mat', metalness: 0.32, roughness: 0.74, clearcoat: 0.05, clearcoatRoughness: 0.68 }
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
    if (window.innerWidth <= 960) return;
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

  let lastStageW = 0;
  let lastStageH = 0;
  function resizeRenderer() {
    const stage = document.getElementById('stickyStage');
    const rect = stage ? stage.getBoundingClientRect() : null;
    const w = Math.max(1, Math.round((rect && rect.width) || window.innerWidth));
    const h = Math.max(1, Math.round((rect && rect.height) || window.innerHeight));
    lastStageW = w;
    lastStageH = h;
    const aspect = w / h;
    camera.aspect = aspect;
    // Dynamically widen FOV & pull camera back on portrait phone screens so full 4.6m hypercar never clips!
    if (aspect < 1.0) {
      camera.fov = Math.min(48, 35 + (1.0 - aspect) * 20);
      state.aspectRadiusMult = Math.min(1.72, Math.max(1.05, 1.02 / Math.max(0.46, aspect)));
      state.portraitLookOffsetY = 0.08;
    } else {
      camera.fov = 35;
      state.aspectRadiusMult = 1.0;
      state.portraitLookOffsetY = 0.0;
    }
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', resizeRenderer);
  const stageEl = document.getElementById('stickyStage');
  if (stageEl && 'ResizeObserver' in window) {
    new ResizeObserver(() => resizeRenderer()).observe(stageEl);
  }
  resizeRenderer();

  // Pause Studio WebGL rendering when scrolled out of view on mobile to keep scrolling 60 FPS!
  if (stageEl && 'IntersectionObserver' in window) {
    const stageObs = new IntersectionObserver((entries) => {
      state.stageVisible = entries[0] ? entries[0].isIntersecting : true;
    }, { threshold: 0.02 });
    stageObs.observe(stageEl);
  }

  let lastTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    if (studio3DContext.pausedForCinema || document.hidden || !state.stageVisible) {
      lastTime = now;
      return;
    }
    if (stageEl) {
      const cw = Math.round(stageEl.clientWidth);
      const ch = Math.round(stageEl.clientHeight);
      if (cw > 0 && ch > 0 && (cw !== lastStageW || ch !== lastStageH)) {
        resizeRenderer();
      }
    }
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const tSec = now * 0.001;

    if (state.introTimer > 0) {
      state.introTimer = Math.max(0, state.introTimer - dt);
    }
    if (state.manualOverrideTimer > 0) {
      state.manualOverrideTimer = Math.max(0, state.manualOverrideTimer - dt);
    }
    if (state.autoRotate && !state.dragging && state.activeChapter === 'hero' && state.introTimer <= 0.35) {
      state.targetYaw += dt * 0.16;
    }

    const camRate = state.introTimer > 0 ? 2.4 : 5.6;
    const damp = 1 - Math.exp(-camRate * dt);
    state.yaw += (state.targetYaw - state.yaw) * damp;
    state.pitch += (state.targetPitch - state.pitch) * damp;
    state.radius += (state.targetRadius - state.radius) * damp;
    state.currentLook.lerp(state.targetLook, damp);

    const effectiveRadius = state.radius * state.aspectRadiusMult;
    const lookY = state.currentLook.y + state.portraitLookOffsetY;
    camera.position.set(
      state.currentLook.x + Math.sin(state.yaw) * Math.cos(state.pitch) * effectiveRadius,
      lookY + Math.sin(state.pitch) * effectiveRadius,
      state.currentLook.z + Math.cos(state.yaw) * Math.cos(state.pitch) * effectiveRadius
    );
    camera.lookAt(state.currentLook.x, lookY, state.currentLook.z);

    // Matrix Laser + OLED sequential ignition welcome pulse & steady glow
    const introGlowBoost = state.introTimer > 0 ? Math.sin((1 - state.introTimer / 2.2) * Math.PI) * 2.8 : 0.0;
    const targetDrl = state.lightsOn ? (2.6 + introGlowBoost) : 0.0;
    const targetLaser = state.lightsOn ? (2.9 + introGlowBoost * 1.2) : 0.0;
    const targetOled = state.lightsOn ? (2.4 + introGlowBoost * 0.9) : 0.12;
    carMats.drl.emissiveIntensity += (targetDrl - carMats.drl.emissiveIntensity) * (1 - Math.exp(-8 * dt));
    carMats.laser.emissiveIntensity += (targetLaser - carMats.laser.emissiveIntensity) * (1 - Math.exp(-8 * dt));
    carMats.oledRed.emissiveIntensity += (targetOled - carMats.oledRed.emissiveIntensity) * (1 - Math.exp(-8 * dt));
    frontBeamL.intensity = state.lightsOn ? 0.85 + introGlowBoost * 0.35 : 0.0;
    frontBeamR.intensity = state.lightsOn ? 0.85 + introGlowBoost * 0.35 : 0.0;

    // V8 Rev visual choreography (torque chassis vibration + twin titanium exhaust flame burst + engine glow!)
    if (state.revPulse > 0.001) {
      state.revPulse = Math.max(0, state.revPulse - dt * 0.48);
    }
    const revWave = state.revPulse > 0.02 ? Math.sin(tSec * 58) * state.revPulse : 0;
    const flameBurst = state.revPulse > 0.18
      ? Math.max(0, Math.sin(state.revPulse * Math.PI) * (0.65 + 0.35 * Math.sin(tSec * 92)))
      : 0;

    exhaustFlashLight.intensity = flameBurst * 3.8;
    engineBayLight.intensity = (state.activeChapter === 'engine' ? 1.15 : 0.25) + state.revPulse * 1.8;

    // Wind-tunnel aero streamlines (active on manual toggle OR automatically in Aero chapter!)
    const showAero = !reducedMotion && (state.aeroFlowOn || state.activeChapter === 'aero');
    const targetAeroOp = showAero ? 0.72 : 0.0;
    state.aeroFlowOpacity += (targetAeroOp - state.aeroFlowOpacity) * (1 - Math.exp(-5.0 * dt));
    aeroFlow.group.visible = state.aeroFlowOpacity > 0.015;
    if (aeroFlow.group.visible) {
      aeroFlow.streamMat.opacity = state.aeroFlowOpacity;
      const flowSpeed = state.wingMode === 'up' || state.rideHeightTarget < -0.02 ? 2.1 : 1.35;
      aeroFlow.flowTex.offset.x -= dt * flowSpeed;
      // Subtle tint shift toward warm bronze when in high-downforce Track/Max-wing config
      const isTrack = state.rideHeightTarget < -0.02 || state.wingMode === 'up';
      aeroFlow.streamMat.color.lerp(new THREE.Color(isTrack ? 0xffdfc2 : 0xd6ecff), dt * 4);
    }

    if (rig.loaded) {
      // Hydraulic suspension ride height + V8 rev torque rock!
      if (rig.chassis) {
        const targetY = rig.chassisBaseY + state.rideHeightTarget + Math.abs(revWave) * 0.008;
        rig.chassis.position.y += (targetY - rig.chassis.position.y) * damp;
        rig.chassis.rotation.x = revWave * 0.016;
      }

      // Dihedral / Butterfly Door hydraulic animation!
      const targetDoor = state.doorsOpen ? 1.0 : 0.0;
      const doorDamp = 1 - Math.exp(-4.2 * dt);
      state.doorProgress += (targetDoor - state.doorProgress) * doorDamp;
      // Smooth cubic ease-in-out curve for hydraulic feel
      const dp = state.doorProgress;
      const easedDoor = dp * dp * (3 - 2 * dp);
      if (rig.doorL) {
        rig.doorL.rotation.set(0.72 * easedDoor, 0.24 * easedDoor, 0.46 * easedDoor);
      }
      if (rig.doorR) {
        rig.doorR.rotation.set(-0.72 * easedDoor, -0.24 * easedDoor, 0.46 * easedDoor);
      }

      // Active Swan-Neck Rear Wing lift & pitch!
      let targetWingLift = state.wingLiftTarget;
      let targetWingAngle = state.wingAngleTarget;
      if (state.wingMode === 'up') {
        targetWingLift = 0.15;
        targetWingAngle = -0.34;
      } else if (state.wingMode === 'down') {
        targetWingLift = -0.02;
        targetWingAngle = 0.02;
      }
      if (rig.wingLift) {
        rig.wingLift.position.y += (rig.wingLiftBaseY + targetWingLift - rig.wingLift.position.y) * damp;
      }
      if (rig.wingBlade) {
        rig.wingBlade.rotation.z += (targetWingAngle - rig.wingBlade.rotation.z) * damp;
      }

      // Front wheel steering (turns dynamically on Wheel preset!)
      state.steerCurrent += (state.steerTarget - state.steerCurrent) * damp;
      if (rig.wheelSteerFL) rig.wheelSteerFL.rotation.y = state.steerCurrent;
      if (rig.wheelSteerFR) rig.wheelSteerFR.rotation.y = state.steerCurrent;

      // Subtle rolling wheel spin + turntable rotation during hero showcase
      if (state.autoRotate && state.activeChapter === 'hero' && !reducedMotion) {
        turntable.rotation.z -= dt * 0.09;
        rig.wheelSpins.forEach((ws) => {
          ws.rotation.z -= dt * 0.42;
        });
      }

      // Twin exhaust afterburner flame cones during V8 rev
      carMats.exhaustFlame.opacity = flameBurst * 0.88;
      const fScale = 0.45 + flameBurst * 0.95;
      [rig.exhaustFlameL, rig.exhaustFlameR].forEach((fl) => {
        if (!fl) return;
        fl.visible = flameBurst > 0.04;
        if (fl.visible) fl.scale.set(fScale, 0.75 + flameBurst * 0.4, 0.75 + flameBurst * 0.4);
      });
    }

    renderer.render(scene, camera);
    updateCalloutArrows();
  }
  requestAnimationFrame(animate);

  return studio3DContext;
}
