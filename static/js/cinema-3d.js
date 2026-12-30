/**
 * VALKYR GT-01 — Upgraded Fullscreen Night-City 3D Overtaking Cinema Mode
 * Uses the sculpted Blender GLB hypercar with live steering, active air-brake wing,
 * glowing CCM brake rotors, DCT gear-shift exhaust backfires, volumetric Matrix Laser beams,
 * multi-part sculpted traffic vehicles, and speed-reactive dynamic FOV.
 */
import { cinemaAudio, initCinemaAudio, updateCinemaAudioLevels, updateEngineSound, cycleAmbientTrack } from './audio-v8.js';
import { studio3DContext, CAR_GLB_URL } from './studio-3d.js';
import { loadGLBModel } from './glb-loader.js';
import { createStudioEnvMap, createCarMaterialSet } from './car-materials.js';

const CINEMA_STORIES = [
  {
    kicker: '01 / KONSTRUKCIJA',
    title: 'Karbonski monokok i nisko težište',
    text: 'Šasija teška svega 1.440 kg izrađena je od kovanog karbona visoke torzione čvrstine. Pri brzim gradskim manevrima masa ostaje nisko između osovina, pa automobil bez zakašnjenja menja traku.'
  },
  {
    kicker: '02 / POGONSKI SKLOP',
    title: '4.0L Twin-Turbo V8 Hibrid · 920 KS',
    text: 'Srednje smešteni V8 sa ravnom radilicom i prednji aksijalni e-motor isporučuju 980 Nm trenutno. Dok se provlači kroz saobraćaj, osmostepeni DCT menjač menja brzine za samo 39 milisekundi.'
  },
  {
    kicker: '03 / AERODINAMIKA',
    title: 'Aktivni spojler i vazdušna kočnica',
    text: 'Zadnje karbonsko krilo neprekidno prilagođava ugao prema brzini i kočenju, stvarajući do 840 kg potiska koji lepi gume za asfalt tokom svakog oštrog preticanja.'
  },
  {
    kicker: '04 / KOČENJE & GUME',
    title: '420 mm karbon-keramika',
    text: 'Perforirani diskovi sa šestoklipnim bronzanim čeljustima i pneumaticima širine 335 mm pozadi zaustavljaju Valkyr GT-01 sa 100 km/h za samo 28,6 metara — idealno za nepredvidive gradske bulevare.'
  },
  {
    kicker: '05 / SVETLOSNA OPTIKA',
    title: 'Matrix Laser i zadnja OLED traka',
    text: 'Prednji laserski snop osvetljava do 650 m unapred uz 84 adaptivna piksela koji ne zaslepljuju druga vozila. Zadnja traka širine 1,72 m menja intenzitet svetla pri svakom usporavanju.'
  },
  {
    kicker: '06 / ŠASIJA & UPRAVLJANJE',
    title: 'Vektorisanje momenta i zadnja osovina',
    text: 'Aktivni push-rod amortizeri i zakretanje zadnjih točkova do 2,8 stepeni skraćuju odziv na volan. Rezultat je hirurški precizno zaobilaženje sporijih automobila bez gubitka kontrole.'
  }
];

const CINEMA_CAM_SHOTS_DESKTOP = [
  { name: 'Kadar 01 · Potera pozadi', pos: (x) => [x * 0.72, 1.82, 6.2], look: (x) => [x * 0.88, 0.72, -16] },
  { name: 'Kadar 02 · Bočni tracking', pos: (x) => [x + 4.4, 1.40, 1.2], look: (x) => [x, 0.66, -2.2] },
  { name: 'Kadar 03 · Prednji 3/4 ugao', pos: (x) => [x * 0.7 - 3.2, 1.22, -5.8], look: (x) => [x, 0.62, 1.2] },
  { name: 'Kadar 04 · Vazdušni dron kadar', pos: (x) => [x * 0.55 + 4.2, 7.2, 9.2], look: (x) => [x * 0.8, 0.5, -14] },
  { name: 'Kadar 05 · Niski asfalt & točak', pos: (x) => [x - 2.25, 0.56, 3.0], look: (x) => [x + 0.1, 0.52, -8] }
];

// Dedicated portrait-centered camera choreography for phones (keeps car & boulevard 100% centered!)
const CINEMA_CAM_SHOTS_PORTRAIT = [
  { name: 'Kadar 01 · Potera pozadi', pos: (x) => [x, 2.05, 7.6], look: (x) => [x, 0.78, -18] },
  { name: 'Kadar 02 · Zadnji 3/4 tracking', pos: (x) => [x + 1.45, 1.42, 6.3], look: (x) => [x, 0.68, -10] },
  { name: 'Kadar 03 · Prednji susret', pos: (x) => [x - 1.35, 1.32, -6.5], look: (x) => [x, 0.66, 2.2] },
  { name: 'Kadar 04 · Visoki dron kadar', pos: (x) => [x * 0.82, 8.2, 10.6], look: (x) => [x * 0.9, 0.52, -14] },
  { name: 'Kadar 05 · Niski asfalt & točak', pos: (x) => [x - 1.25, 0.72, 4.6], look: (x) => [x, 0.58, -10] }
];

function getCinemaShots(camera) {
  return camera && camera.aspect < 1.0 ? CINEMA_CAM_SHOTS_PORTRAIT : CINEMA_CAM_SHOTS_DESKTOP;
}

function buildTrafficVehicle(THREE, colorHex, isSuv, sharedMats) {
  const tg = new THREE.Group();
  const bodyH = isSuv ? 0.66 : 0.48;
  const cabH = isSuv ? 0.48 : 0.36;
  const len = isSuv ? 4.45 : 4.35;
  const w = isSuv ? 1.88 : 1.80;

  const paintMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.28,
    metalness: 0.65
  });

  // Sculpted extruded side profile (sloped hood, windshield, roof, fastback tail)
  const shape = new THREE.Shape();
  const hl = len / 2;
  const baseY = 0.28;
  const hoodY = baseY + bodyH * (isSuv ? 0.88 : 0.82);
  const beltY = baseY + bodyH;
  const roofY = beltY + cabH;
  shape.moveTo(-hl, baseY + 0.08);
  shape.lineTo(-hl + 0.14, hoodY - 0.06);
  shape.lineTo(-hl * 0.44, beltY);
  shape.lineTo(-hl * (isSuv ? 0.18 : 0.12), roofY);
  shape.lineTo(hl * (isSuv ? 0.66 : 0.44), roofY);
  shape.lineTo(hl * (isSuv ? 0.92 : 0.86), beltY + 0.04);
  shape.lineTo(hl, baseY + bodyH * 0.84);
  shape.lineTo(hl - 0.08, baseY);
  shape.lineTo(-hl + 0.10, baseY);
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: w - 0.12,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2
  });
  bodyGeo.center();
  // ExtrudeGeometry builds in X-Y with depth along Z; rotateY(-90deg) maps x -> +z so nose (-hl) faces -Z!
  bodyGeo.rotateY(-Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, paintMat);
  bodyMesh.position.y = baseY + (roofY - baseY) / 2;
  tg.add(bodyMesh);

  // Dark tinted wraparound greenhouse glass band
  const cabLen = isSuv ? len * 0.56 : len * 0.45;
  const glassBand = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, cabH * 0.72, cabLen), sharedMats.glass);
  glassBand.position.set(0, beltY + cabH * 0.40, isSuv ? 0.22 : 0.16);
  tg.add(glassBand);

  // Lower dark rocker skirts & rear diffuser bumper
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.16, 0.14), sharedMats.trim);
  bumper.position.set(0, baseY + 0.06, hl - 0.01);
  tg.add(bumper);
  const frontGrille = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, 0.16, 0.08), sharedMats.trim);
  frontGrille.position.set(0, baseY + 0.18, -hl - 0.01);
  tg.add(frontGrille);

  // 4 wheels with dark tires + metallic alloy rims
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.235, 12);
  rimGeo.rotateZ(Math.PI / 2);
  [[-w / 2 + 0.05, -len * 0.31], [w / 2 - 0.05, -len * 0.31], [-w / 2 + 0.05, len * 0.31], [w / 2 - 0.05, len * 0.31]].forEach(([wx, wz]) => {
    const wh = new THREE.Mesh(wheelGeo, sharedMats.tire);
    wh.position.set(wx, 0.32, wz);
    tg.add(wh);
    const rim = new THREE.Mesh(rimGeo, sharedMats.rim);
    rim.position.set(wx, 0.32, wz);
    tg.add(rim);
  });

  // Crisp twin LED taillights + subtle center bridge & front headlights
  [-w * 0.33, w * 0.33].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.06), sharedMats.tail);
    tl.position.set(tx, baseY + bodyH * 0.64, hl + 0.02);
    tg.add(tl);
    const hlMesh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.06), sharedMats.head);
    hlMesh.position.set(tx, baseY + bodyH * 0.54, -hl - 0.02);
    tg.add(hlMesh);
  });
  const tlStrip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.64, 0.03, 0.05), sharedMats.tail);
  tlStrip.position.set(0, baseY + bodyH * 0.64, hl + 0.015);
  tg.add(tlStrip);

  return tg;
}

export function initCinemaDrive() {
  const cinemaOverlay = document.getElementById('cinemaOverlay');
  const cinemaCanvas = document.getElementById('cinemaCanvas');
  const THREE = window.THREE;
  if (!cinemaOverlay || !cinemaCanvas || !THREE) return;

  let cinemaRunning = false;
  let cinemaPaused = false;
  let cinemaRafId = null;
  let cinemaInited = false;
  let cinemaRenderer;
  let cinemaScene;
  let cinemaCamera;
  let cHeroCar;
  let cHeroMats;
  let cHeroBrakeGlow;
  let cExhaustFlash;
  let cRig = null;
  let cRoadLines = [];
  let cLamps = [];
  let cBuildings = [];
  let cTraffic = [];
  let cStreaks = [];
  let cState = null;
  let lastTriggerEl = null;
  let lastCanvasW = 0;
  let lastCanvasH = 0;

  function syncCinemaPaint() {
    if (!cinemaInited || !cHeroMats || !studio3DContext.bodyPaintMat) return;
    const src = studio3DContext.bodyPaintMat;
    cHeroMats.bodyPaint.color.copy(src.color);
    cHeroMats.bodyPaint.metalness = src.metalness;
    cHeroMats.bodyPaint.roughness = src.roughness;
    cHeroMats.bodyPaint.clearcoat = src.clearcoat;
    cHeroMats.bodyPaint.clearcoatRoughness = src.clearcoatRoughness;
    cHeroMats.bodyPaint.needsUpdate = true;
  }
  studio3DContext.onPaintChanged = syncCinemaPaint;

  function createNightBuildingTexture(seed) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0c111a';
    ctx.fillRect(0, 0, 128, 256);
    let rng = (seed * 9301 + 49297) % 233280;
    const rand = () => {
      rng = (rng * 9301 + 49297) % 233280;
      return rng / 233280;
    };
    for (let r = 1; r < 19; r += 1) {
      for (let col = 0; col < 8; col += 1) {
        const roll = rand();
        if (roll > 0.54) {
          ctx.fillStyle = roll > 0.86 ? '#ffd27a' : roll > 0.72 ? '#ffe6b3' : '#9cc4e8';
          ctx.globalAlpha = 0.45 + rand() * 0.5;
          ctx.fillRect(col * 16 + 3, r * 12.8 + 3, 10, 7);
        }
      }
    }
    return new THREE.CanvasTexture(c);
  }

  async function buildCinemaScene() {
    if (cinemaInited) return;
    cinemaRenderer = new THREE.WebGLRenderer({ canvas: cinemaCanvas, antialias: true, powerPreference: 'high-performance' });
    cinemaRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    cinemaRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    cinemaRenderer.toneMappingExposure = 1.26;
    cinemaRenderer.outputEncoding = THREE.sRGBEncoding;

    cinemaScene = new THREE.Scene();
    cinemaScene.background = new THREE.Color('#070b12');
    cinemaScene.fog = new THREE.FogExp2('#070b12', 0.0112);
    cinemaScene.environment = createStudioEnvMap(THREE, cinemaRenderer, true);

    cinemaCamera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 220);

    cinemaScene.add(new THREE.HemisphereLight(0x465c82, 0x1b1510, 0.92));
    const cMoon = new THREE.DirectionalLight(0x8fb2e6, 0.78);
    cMoon.position.set(14, 28, 10);
    cinemaScene.add(cMoon);

    // Glossy wet-asphalt night boulevard
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(15.0, 240),
      new THREE.MeshStandardMaterial({ color: 0x12151b, roughness: 0.28, metalness: 0.36 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -65);
    cinemaScene.add(road);

    // Side curbs, illuminated sidewalks, and sleek reflective guardrails on BOTH sides (eliminates dark void!)
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x2a303b, roughness: 0.55, metalness: 0.25 });
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x1a1f28, roughness: 0.62, metalness: 0.18 });
    const railGlowMat = new THREE.MeshBasicMaterial({ color: 0xd8b792, transparent: true, opacity: 0.45 });
    [-1, 1].forEach((side) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 240), curbMat);
      curb.position.set(side * 7.62, 0.09, -65);
      cinemaScene.add(curb);

      const sidewalk = new THREE.Mesh(new THREE.PlaneGeometry(10.0, 240), sidewalkMat);
      sidewalk.rotation.x = -Math.PI / 2;
      sidewalk.position.set(side * 12.6, 0.14, -65);
      cinemaScene.add(sidewalk);

      const railStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 240), railGlowMat);
      railStrip.position.set(side * 7.72, 0.46, -65);
      cinemaScene.add(railStrip);
    });

    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xd0d7e2, transparent: true, opacity: 0.78 });
    [-3.0, 0.0, 3.0].forEach((lx) => {
      for (let z = 14; z > -150; z -= 8.5) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 3.8), stripeMat);
        stripe.rotation.x = -Math.PI / 2;
        stripe.position.set(lx, 0.015, z);
        cinemaScene.add(stripe);
        cRoadLines.push(stripe);
      }
    });

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x222730, metalness: 0.75, roughness: 0.35 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe494 });
    let lampRowIdx = 0;
    for (let z = 12; z > -148; z -= 16) {
      [-7.85, 7.85].forEach((lx, sideIdx) => {
        const g = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 6.8, 10), poleMat);
        pole.position.y = 3.4;
        g.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.08, 0.12), poleMat);
        arm.position.set(lx < 0 ? 1.05 : -1.05, 6.72, 0);
        g.add(arm);
        const fixtureX = lx < 0 ? 1.95 : -1.95;
        const lampBulb = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.24), bulbMat);
        lampBulb.position.set(fixtureX, 6.62, 0);
        g.add(lampBulb);
        // Distribute 6 real warm streetlamp point lights evenly down the ENTIRE boulevard (alternating left/right!)
        if (lampRowIdx < 6 && lampRowIdx % 2 === sideIdx) {
          const pLight = new THREE.PointLight(0xffbe48, 2.0, 28, 1.45);
          pLight.position.set(fixtureX, 5.8, 0);
          g.add(pLight);
        }
        g.position.set(lx, 0.16, z);
        cinemaScene.add(g);
        cLamps.push(g);
      });
      lampRowIdx += 1;
    }

    const sharedBldgMats = [11, 29, 47, 73].map((seed) => new THREE.MeshStandardMaterial({
      color: 0x222a38,
      emissive: 0xffffff,
      emissiveMap: createNightBuildingTexture(seed),
      emissiveIntensity: 0.92,
      roughness: 0.35,
      metalness: 0.55
    }));
    for (let z = 14; z > -156; z -= 10.5) {
      [-1, 1].forEach((side) => {
        const idx = Math.abs(Math.round(z * 7 + side * 13));
        const bw = 7.5 + (idx % 6);
        const bd = 7.5 + ((idx * 3) % 5);
        const bh = 20 + ((idx * 5) % 40);
        const bGroup = new THREE.Group();
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), sharedBldgMats[idx % sharedBldgMats.length]);
        mesh.position.y = bh / 2;
        bGroup.add(mesh);
        // Bring buildings right along the sidewalk edge so BOTH left and right frames are filled with lit skyline!
        bGroup.position.set(side * (11.2 + bw / 2 + ((idx % 3) * 0.8)), 0, z);
        cinemaScene.add(bGroup);
        cBuildings.push(bGroup);
      });
    }

    // Hero Car — Instantiate the sculpted Blender GLB hypercar!
    cHeroCar = new THREE.Group();
    const baseMat = studio3DContext.bodyPaintMat;
    cHeroMats = createCarMaterialSet(THREE, {
      isNight: true,
      color: baseMat ? baseMat.color : new THREE.Color('#2e333c'),
      metalness: baseMat ? baseMat.metalness : 0.74,
      roughness: baseMat ? baseMat.roughness : 0.22,
      clearcoat: baseMat ? baseMat.clearcoat : 1.0,
      clearcoatRoughness: baseMat ? baseMat.clearcoatRoughness : 0.09
    });

    const { root: glbRoot, nodesByName } = await loadGLBModel(THREE, CAR_GLB_URL, (matName) => cHeroMats.resolve(matName));
    // Align car nose (-X in GLB) to face -Z (forward down the boulevard!)
    glbRoot.rotation.y = -Math.PI / 2;
    cHeroCar.add(glbRoot);

    cRig = {
      chassis: nodesByName.Valkyr_Chassis || null,
      chassisBaseY: nodesByName.Valkyr_Chassis ? nodesByName.Valkyr_Chassis.position.y : 0,
      wingLift: nodesByName.Wing_Lift_Pivot || null,
      wingLiftBaseY: nodesByName.Wing_Lift_Pivot ? nodesByName.Wing_Lift_Pivot.position.y : 0.80,
      wingBlade: nodesByName.Wing_Blade_Pivot || null,
      wheelSteerFL: nodesByName.Wheel_FL_Steer || null,
      wheelSteerFR: nodesByName.Wheel_FR_Steer || null,
      wheelSpins: [
        nodesByName.Wheel_FL_Spin,
        nodesByName.Wheel_FR_Spin,
        nodesByName.Wheel_RL_Spin,
        nodesByName.Wheel_RR_Spin
      ].filter(Boolean),
      exhaustFlameL: nodesByName.Exhaust_Flame_L || null,
      exhaustFlameR: nodesByName.Exhaust_Flame_R || null
    };
    if (cRig.exhaustFlameL) cRig.exhaustFlameL.visible = false;
    if (cRig.exhaustFlameR) cRig.exhaustFlameR.visible = false;

    // Volumetric Matrix Laser headlight cones slicing forward through the night fog
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xd2e8ff,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const beamGeo = new THREE.ConeGeometry(1.15, 11.5, 20, 1, true);
    beamGeo.rotateX(-Math.PI / 2);
    [-0.66, 0.66].forEach((bx) => {
      const cone = new THREE.Mesh(beamGeo, beamMat);
      cone.position.set(bx, 0.44, -7.8);
      cHeroCar.add(cone);
    });

    const frontSpot = new THREE.PointLight(0xdcebff, 2.5, 22);
    frontSpot.position.set(0, 0.85, -4.9);
    cHeroCar.add(frontSpot);

    cHeroBrakeGlow = new THREE.PointLight(0xff2222, 1.5, 10);
    cHeroBrakeGlow.position.set(0, 0.65, 3.15);
    cHeroCar.add(cHeroBrakeGlow);

    cExhaustFlash = new THREE.PointLight(0x6bb4ff, 0.0, 6.5);
    cExhaustFlash.position.set(0, 0.46, 2.95);
    cHeroCar.add(cExhaustFlash);

    cinemaScene.add(cHeroCar);

    // Upgraded multi-part sculpted traffic vehicles
    const lanes = [-4.5, -1.5, 1.5, 4.5];
    const trafficColors = [0x9da5b0, 0x3b414b, 0x626b78, 0x252b34, 0x7b838e, 0x2b3647];
    const sharedTrafficMats = {
      glass: new THREE.MeshPhysicalMaterial({ color: 0x0b1018, roughness: 0.08, metalness: 0.2, clearcoat: 1.0 }),
      tire: new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.85 }),
      rim: new THREE.MeshStandardMaterial({ color: 0x7b8390, roughness: 0.25, metalness: 0.88 }),
      trim: new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.62, metalness: 0.25 }),
      head: new THREE.MeshBasicMaterial({ color: 0xfff5db }),
      tail: new THREE.MeshBasicMaterial({ color: 0xff2b2b })
    };
    for (let i = 0; i < 8; i += 1) {
      const tg = buildTrafficVehicle(THREE, trafficColors[i % trafficColors.length], i % 3 === 0, sharedTrafficMats);
      const lane = lanes[i % lanes.length];
      tg.position.set(lane, 0, -28 - i * 21);
      tg.userData = { lane, speed: 14 + (i % 4) * 2.2, passed: false };
      cinemaScene.add(tg);
      cTraffic.push(tg);
    }

    const streakMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.24 });
    for (let i = 0; i < 24; i += 1) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 4.8), streakMat);
      s.position.set((Math.random() - 0.5) * 16, 0.7 + Math.random() * 5.8, -Math.random() * 88);
      cinemaScene.add(s);
      cStreaks.push(s);
    }

    cState = {
      heroX: -1.5,
      targetX: -1.5,
      lanes,
      speed: 58,
      targetSpeed: 64,
      prevGear: 4,
      backfireTimer: 0.0,
      brakeHeat: 0.0,
      camIdx: 0,
      camTimer: 0,
      storyIdx: 0,
      storyTimer: 0,
      overtakes: 0,
      laneCooldown: 0,
      braking: false,
      curCamPos: new THREE.Vector3(-1.5, 2.0, 7.2),
      curCamLook: new THREE.Vector3(-1.5, 0.75, -16)
    };

    cinemaInited = true;
    window.addEventListener('resize', resizeCinema);
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => {
        if (cinemaRunning) resizeCinema();
      });
      ro.observe(cinemaOverlay);
    }
    resizeCinema();
  }

  function resizeCinema() {
    if (!cinemaInited) return;
    const rect = cinemaOverlay.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || window.innerHeight));
    lastCanvasW = w;
    lastCanvasH = h;
    cinemaCamera.aspect = w / h;
    cinemaCamera.fov = w < h ? 62 : 48;
    cinemaCamera.updateProjectionMatrix();
    cinemaRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    cinemaRenderer.setSize(w, h, false);
  }

  function setLoaderState(pct, text) {
    const f = document.getElementById('cinemaLoaderFill');
    const t = document.getElementById('cinemaLoaderText');
    const p = document.getElementById('cinemaLoaderPct');
    if (f) f.style.width = `${pct}%`;
    if (t) t.textContent = text;
    if (p) p.textContent = `${Math.round(pct)}%`;
  }

  function stepCinema(dt) {
    const s = cState;
    const nowSec = performance.now() * 0.001;
    s.camTimer += dt;
    s.storyTimer += dt;

    const shots = getCinemaShots(cinemaCamera);
    if (s.camTimer > 5.8) {
      s.camTimer = 0;
      s.camIdx = (s.camIdx + 1) % shots.length;
      document.getElementById('cinemaCamName').textContent = shots[s.camIdx].name;
    }

    const storyDur = 6.5;
    if (s.storyTimer > storyDur) {
      s.storyTimer = 0;
      s.storyIdx = (s.storyIdx + 1) % CINEMA_STORIES.length;
      const st = CINEMA_STORIES[s.storyIdx];
      document.getElementById('cinemaStoryKicker').textContent = st.kicker;
      document.getElementById('cinemaStoryTitle').textContent = st.title;
      document.getElementById('cinemaStoryText').textContent = st.text;
    }
    document.getElementById('cinemaStoryProgress').style.width = `${Math.min(100, (s.storyTimer / storyDur) * 100)}%`;

    s.laneCooldown = Math.max(0, s.laneCooldown - dt);
    let threatCar = null;
    let minDistAhead = Infinity;
    for (const tc of cTraffic) {
      if (Math.abs(tc.position.x - s.targetX) < 1.5 && tc.position.z < 2.4 && tc.position.z > -48) {
        const d = -tc.position.z;
        if (d < minDistAhead) {
          minDistAhead = d;
          threatCar = tc;
        }
      }
    }

    s.braking = false;
    if (threatCar && minDistAhead < 38) {
      const relSpeed = Math.max(5, s.speed - threatCar.userData.speed);
      if (minDistAhead / relSpeed < 1.45 && s.laneCooldown <= 0) {
        let bestLane = s.targetX;
        let bestScore = -999;
        for (const cand of s.lanes) {
          if (Math.abs(cand - s.targetX) < 0.8) continue;
          const sideBlocked = cTraffic.some((tc) => Math.abs(tc.position.x - cand) < 1.65 && tc.position.z > -10.5 && tc.position.z < 6.8);
          if (sideBlocked) continue;
          let clearAhead = 120;
          for (const tc of cTraffic) {
            if (Math.abs(tc.position.x - cand) < 1.55 && tc.position.z < -8) {
              clearAhead = Math.min(clearAhead, -tc.position.z);
            }
          }
          const score = clearAhead - Math.abs(cand - s.heroX) * 4.5;
          if (score > bestScore && clearAhead > 22) {
            bestScore = score;
            bestLane = cand;
          }
        }
        if (bestLane !== s.targetX) {
          s.targetX = bestLane;
          s.laneCooldown = 0.55;
        } else if (minDistAhead < 19) {
          s.braking = true;
        }
      }
    }

    const prevX = s.heroX;
    s.heroX += (s.targetX - s.heroX) * Math.min(1, dt * 3.8);
    const latVel = (s.heroX - prevX) / Math.max(0.001, dt);

    const cruiseTarget = 71 + Math.sin(nowSec * 0.65) * 10;
    const prevSpeed = s.speed;
    s.targetSpeed = s.braking ? Math.max(26, threatCar.userData.speed + 6) : cruiseTarget;
    s.speed += (s.targetSpeed - s.speed) * Math.min(1, dt * (s.braking ? 3.8 : 1.35));
    const accel = (s.speed - prevSpeed) / Math.max(0.001, dt);

    const kmh = Math.round(s.speed * 3.6);
    const gear = kmh < 95 ? 2 : kmh < 135 ? 3 : kmh < 175 ? 4 : kmh < 215 ? 5 : kmh < 255 ? 6 : 7;
    if (gear !== s.prevGear) {
      // Trigger DCT gear-shift exhaust backfire flash!
      s.backfireTimer = 0.34;
      s.prevGear = gear;
    }
    if (s.backfireTimer > 0) {
      s.backfireTimer = Math.max(0, s.backfireTimer - dt);
    }

    // Dynamic OLED brake light flare & hot CCM rotor glow
    cHeroMats.oledRed.emissiveIntensity = s.braking ? 6.4 : 2.8;
    cHeroBrakeGlow.intensity = s.braking ? 4.2 : 1.45;
    s.brakeHeat += ((s.braking ? 0.85 : 0.0) - s.brakeHeat) * Math.min(1, dt * (s.braking ? 5.0 : 1.4));
    cHeroMats.rotorGlow.opacity = s.brakeHeat;

    // Hero car roll, yaw, pitch dive/squat, front wheel steering & active air-brake wing!
    cHeroCar.position.x = s.heroX;
    cHeroCar.rotation.z = Math.max(-0.08, Math.min(0.08, -latVel * 0.015));
    cHeroCar.rotation.y = Math.max(-0.14, Math.min(0.14, -latVel * 0.025));

    if (cRig) {
      const pitchTarget = s.braking ? -0.022 : Math.max(-0.015, Math.min(0.018, accel * 0.0015));
      if (cRig.chassis) {
        cRig.chassis.rotation.z += (pitchTarget - cRig.chassis.rotation.z) * Math.min(1, dt * 6);
        const speedDrop = -Math.min(0.045, (s.speed / 85) * 0.045);
        cRig.chassis.position.y += (cRig.chassisBaseY + speedDrop - cRig.chassis.position.y) * Math.min(1, dt * 5);
      }
      // Front wheels steer into lane changes!
      const steerAng = Math.max(-0.28, Math.min(0.28, -latVel * 0.055));
      if (cRig.wheelSteerFL) cRig.wheelSteerFL.rotation.y = steerAng;
      if (cRig.wheelSteerFR) cRig.wheelSteerFR.rotation.y = steerAng;

      // Spin all 4 multi-spoke wheels at true linear road speed
      cRig.wheelSpins.forEach((ws) => {
        ws.rotation.z += dt * (s.speed / 0.36);
      });

      // Active Air-Brake Rear Wing!
      const wingLift = s.braking ? 0.17 : (0.05 + Math.min(0.08, (s.speed / 85) * 0.08));
      const wingAngle = s.braking ? -0.48 : (-0.12 - Math.min(0.16, (s.speed / 85) * 0.16));
      if (cRig.wingLift) {
        cRig.wingLift.position.y += (cRig.wingLiftBaseY + wingLift - cRig.wingLift.position.y) * Math.min(1, dt * 7);
      }
      if (cRig.wingBlade) {
        cRig.wingBlade.rotation.z += (wingAngle - cRig.wingBlade.rotation.z) * Math.min(1, dt * 8);
      }

      // Twin titanium exhaust backfire flames!
      const flameIntensity = s.backfireTimer > 0
        ? Math.sin((s.backfireTimer / 0.34) * Math.PI) * (0.7 + 0.3 * Math.sin(nowSec * 110))
        : 0;
      cHeroMats.exhaustFlame.opacity = flameIntensity * 0.92;
      cExhaustFlash.intensity = flameIntensity * 5.2;
      [cRig.exhaustFlameL, cRig.exhaustFlameR].forEach((fl) => {
        if (!fl) return;
        fl.visible = flameIntensity > 0.05;
        if (fl.visible) fl.scale.set(0.55 + flameIntensity * 1.15, 0.8 + flameIntensity * 0.45, 0.8 + flameIntensity * 0.45);
      });
    }

    const dz = s.speed * dt;
    cRoadLines.forEach((m) => { m.position.z += dz; if (m.position.z > 16) m.position.z -= 152; });
    cLamps.forEach((l) => { l.position.z += dz; if (l.position.z > 16) l.position.z -= 150; });
    cBuildings.forEach((b) => { b.position.z += dz; if (b.position.z > 20) b.position.z -= 165; });
    cStreaks.forEach((st) => {
      st.position.z += dz * 1.65;
      if (st.position.z > 14) {
        st.position.z = -65 - Math.random() * 25;
        st.position.x = (Math.random() - 0.5) * 16;
      }
    });

    cTraffic.forEach((tc) => {
      tc.position.z += (s.speed - tc.userData.speed) * dt;
      if (!tc.userData.passed && tc.position.z > 2.2) {
        tc.userData.passed = true;
        s.overtakes += 1;
        // Brief celebratory exhaust pop after clean overtake!
        if (s.backfireTimer <= 0) s.backfireTimer = 0.22;
      }
      if (tc.position.z > 22) {
        const lane = s.lanes[Math.floor(Math.random() * s.lanes.length)];
        tc.position.set(lane, 0, -110 - Math.random() * 45);
        tc.userData.lane = lane;
        tc.userData.speed = 13 + Math.random() * 11;
        tc.userData.passed = false;
      }
    });

    // Dynamic speed-reactive FOV (automatically widened on portrait phone screens!)
    const isPortrait = cinemaCamera.aspect < 1.0;
    const baseFov = isPortrait ? 60 : 46;
    const targetFov = baseFov + Math.min(10, Math.max(0, (kmh - 140) * 0.06));
    if (Math.abs(cinemaCamera.fov - targetFov) > 0.05) {
      cinemaCamera.fov += (targetFov - cinemaCamera.fov) * Math.min(1, dt * 3.5);
      cinemaCamera.updateProjectionMatrix();
    }

    const shot = shots[s.camIdx % shots.length];
    const desiredPos = shot.pos(s.heroX);
    const desiredLook = shot.look(s.heroX);
    const camDamp = 1 - Math.exp(-2.6 * dt);
    s.curCamPos.x += (desiredPos[0] - s.curCamPos.x) * camDamp;
    s.curCamPos.y += (desiredPos[1] - s.curCamPos.y) * camDamp;
    s.curCamPos.z += (desiredPos[2] - s.curCamPos.z) * camDamp;
    s.curCamLook.x += (desiredLook[0] - s.curCamLook.x) * camDamp;
    s.curCamLook.y += (desiredLook[1] - s.curCamLook.y) * camDamp;
    s.curCamLook.z += (desiredLook[2] - s.curCamLook.z) * camDamp;

    const shake = Math.max(0, (kmh - 210) / 140) * 0.018;
    cinemaCamera.position.set(
      s.curCamPos.x + Math.sin(nowSec * 37) * shake,
      s.curCamPos.y + Math.cos(nowSec * 43) * shake * 0.6,
      s.curCamPos.z
    );
    cinemaCamera.lookAt(s.curCamLook);

    const rpm = Math.round(4800 + ((kmh % 42) / 42) * 3800);
    const gLat = Math.abs(latVel * 0.16).toFixed(1);
    document.getElementById('cinemaSpeed').textContent = kmh;
    document.getElementById('cinemaGear').textContent = `M${gear}`;
    document.getElementById('cinemaOvertakes').textContent = s.overtakes;
    document.getElementById('cinemaGForce').textContent = `${gLat} G`;
    document.getElementById('cinemaRpm').textContent = rpm.toLocaleString('sr-RS');
    document.getElementById('cinemaRpmFill').style.width = `${Math.min(100, (rpm / 8800) * 100)}%`;
    updateEngineSound(rpm, gear);
  }

  function openCinema(triggerEl) {
    lastTriggerEl = triggerEl || document.activeElement;
    const loader = document.getElementById('cinemaLoader');
    // Reset any stray horizontal scroll before locking the fullscreen overlay on mobile
    document.documentElement.scrollLeft = 0;
    document.body.scrollLeft = 0;
    if (window.scrollX !== 0) window.scrollTo(0, window.scrollY);
    document.documentElement.classList.add('modal-open');
    document.body.classList.add('modal-open');
    if (loader) {
      setLoaderState(18, 'Priprema noćnog bulevara i 3D modela…');
      loader.classList.add('open');
    }

    cinemaRunning = true;
    cinemaPaused = false;
    studio3DContext.pausedForCinema = true;
    cinemaAudio.inCinema = true;
    cinemaAudio.cinemaPaused = false;

    initCinemaAudio();
    if (cinemaAudio.ctx && cinemaAudio.ctx.state === 'suspended') {
      cinemaAudio.ctx.resume().catch(() => {});
    }

    setTimeout(() => {
      setLoaderState(55, 'Učitavanje 3D hiperautomobila i osvetljenja…');
      // Make overlay visible underneath the z-150 loader FIRST so getBoundingClientRect() returns true mobile pixels!
      cinemaOverlay.classList.add('open');
      requestAnimationFrame(async () => {
        try {
          await buildCinemaScene();
          syncCinemaPaint();
          resizeCinema();
          // Snap initial camera position cleanly to active shot so first frame is 100% centered!
          if (cState) {
            const initShot = getCinemaShots(cinemaCamera)[cState.camIdx];
            const p0 = initShot.pos(cState.heroX);
            const l0 = initShot.look(cState.heroX);
            cState.curCamPos.set(p0[0], p0[1], p0[2]);
            cState.curCamLook.set(l0[0], l0[1], l0[2]);
            cinemaCamera.position.copy(cState.curCamPos);
            cinemaCamera.lookAt(cState.curCamLook);
          }
        } catch (_) {
          cinemaRunning = false;
          studio3DContext.pausedForCinema = false;
          cinemaAudio.inCinema = false;
          cinemaOverlay.classList.remove('open');
          if (loader) loader.classList.remove('open');
          document.documentElement.classList.remove('modal-open');
          document.body.classList.remove('modal-open');
          return;
        }
        setLoaderState(100, 'Spremno');
        cinemaRenderer.render(cinemaScene, cinemaCamera);
        setTimeout(() => {
          if (loader) loader.classList.remove('open');
          document.documentElement.scrollLeft = 0;
          document.body.scrollLeft = 0;
          cinemaOverlay.scrollLeft = 0;
          const ctrlBar = cinemaOverlay.querySelector('.cinema-controls');
          if (ctrlBar) ctrlBar.scrollLeft = 0;
          resizeCinema();
          const closeMobileBtn = document.getElementById('cinemaCloseMobileBtn');
          const closeDesktopBtn = document.getElementById('cinemaCloseBtn');
          const activeClose = (window.innerWidth <= 640 && closeMobileBtn) ? closeMobileBtn : closeDesktopBtn;
          if (activeClose) {
            try { activeClose.focus({ preventScroll: true }); } catch (_) { activeClose.focus(); }
          }
          updateCinemaAudioLevels();
          if (cinemaAudio.triggerStep) cinemaAudio.triggerStep();
          let prev = performance.now();
          function loop(now) {
            if (!cinemaRunning) return;
            cinemaRafId = requestAnimationFrame(loop);
            // Per-frame mobile viewport guard: guarantees canvas buffer ALWAYS matches full screen!
            const cw = Math.round(cinemaOverlay.clientWidth);
            const ch = Math.round(cinemaOverlay.clientHeight);
            if (cw > 0 && ch > 0 && (cw !== lastCanvasW || ch !== lastCanvasH)) {
              resizeCinema();
            }
            const dt = Math.min(0.05, (now - prev) / 1000);
            prev = now;
            if (!cinemaPaused) stepCinema(dt);
            cinemaRenderer.render(cinemaScene, cinemaCamera);
          }
          if (cinemaRafId) cancelAnimationFrame(cinemaRafId);
          cinemaRafId = requestAnimationFrame(loop);
        }, 160);
      });
    }, 45);
  }

  function closeCinema() {
    cinemaRunning = false;
    studio3DContext.pausedForCinema = false;
    cinemaAudio.inCinema = false;
    if (cinemaRafId) cancelAnimationFrame(cinemaRafId);
    cinemaOverlay.classList.remove('open');
    document.documentElement.classList.remove('modal-open');
    document.body.classList.remove('modal-open');
    document.documentElement.scrollLeft = 0;
    document.body.scrollLeft = 0;
    updateCinemaAudioLevels();
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      try { lastTriggerEl.focus({ preventScroll: true }); } catch (_) { lastTriggerEl.focus(); }
    }
  }

  ['startCinemaBtn', 'dockCinemaBtn', 'mobileCinemaBtn'].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', () => openCinema(btn));
  });

  ['cinemaCloseBtn', 'cinemaCloseMobileBtn'].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', closeCinema);
  });

  const pauseBtn = document.getElementById('cinemaPauseBtn');
  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      cinemaPaused = !cinemaPaused;
      cinemaAudio.cinemaPaused = cinemaPaused;
      pauseBtn.textContent = cinemaPaused ? 'Nastavi' : 'Pauza';
      updateCinemaAudioLevels();
    });
  }

  const soundBtn = document.getElementById('cinemaSoundBtn');
  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      cinemaAudio.soundOn = !cinemaAudio.soundOn;
      soundBtn.textContent = `Zvuk: ${cinemaAudio.soundOn ? 'ON' : 'OFF'}`;
      updateCinemaAudioLevels();
    });
  }

  const musicBtn = document.getElementById('cinemaMusicBtn');
  if (musicBtn) {
    musicBtn.addEventListener('click', () => {
      cinemaAudio.musicOn = !cinemaAudio.musicOn;
      musicBtn.textContent = `Muzika: ${cinemaAudio.musicOn ? 'ON' : 'OFF'}`;
      updateCinemaAudioLevels();
    });
  }

  const trackBtn = document.getElementById('cinemaTrackBtn');
  if (trackBtn) trackBtn.addEventListener('click', cycleAmbientTrack);

  const nextCamBtn = document.getElementById('cinemaNextCamBtn');
  if (nextCamBtn) {
    nextCamBtn.addEventListener('click', () => {
      if (!cState) return;
      const shots = getCinemaShots(cinemaCamera);
      cState.camTimer = 0;
      cState.camIdx = (cState.camIdx + 1) % shots.length;
      document.getElementById('cinemaCamName').textContent = shots[cState.camIdx].name;
    });
  }

  const volSlider = document.getElementById('cinemaVolSlider');
  if (volSlider) {
    volSlider.addEventListener('input', (e) => {
      cinemaAudio.volume = Number(e.target.value);
      updateCinemaAudioLevels();
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && cinemaRunning) closeCinema();
  });
}
