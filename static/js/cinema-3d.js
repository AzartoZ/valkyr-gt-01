/**
 * VALKYR GT-01 — Lazy-Initialized Fullscreen Night-City 3D Overtaking Cinema Mode
 */
import { cinemaAudio, initCinemaAudio, updateCinemaAudioLevels, updateEngineSound, cycleAmbientTrack } from './audio-v8.js';
import { studio3DContext } from './studio-3d.js';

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
    title: 'Aktivni spojler i stabilnost pri 250+ km/h',
    text: 'Zadnje karbonsko krilo neprekidno prilagođava ugao prema brzini i bočnom ubrzanju, stvarajući do 840 kg potiska koji lepi gume za asfalt tokom svakog oštrog preticanja.'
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

const CINEMA_CAM_SHOTS = [
  { name: 'Kadar 01 · Potera pozadi', pos: (x) => [x * 0.55, 1.85, 6.2], look: (x) => [x * 0.85, 0.72, -16] },
  { name: 'Kadar 02 · Bočni tracking', pos: (x) => [x + 4.9, 1.45, 0.9], look: (x) => [x, 0.68, -2.5] },
  { name: 'Kadar 03 · Prednji 3/4 ugao', pos: (x) => [x * 0.6 - 3.6, 1.25, -5.8], look: (x) => [x, 0.65, 1.2] },
  { name: 'Kadar 04 · Vazdušni dron kadar', pos: (x) => [x * 0.35 + 6.4, 7.6, 9.2], look: (x) => [x * 0.75, 0.5, -14] },
  { name: 'Kadar 05 · Niski asfalt ugao', pos: (x) => [x - 2.35, 0.56, 3.1], look: (x) => [x + 0.15, 0.52, -8] }
];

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
  let cHeroPaintMat;
  let cHeroRearMat;
  let cHeroBrakeGlow;
  let cHeroWheels = [];
  let cRoadLines = [];
  let cLamps = [];
  let cBuildings = [];
  let cTraffic = [];
  let cStreaks = [];
  let cState = null;
  let lastTriggerEl = null;

  function syncCinemaPaint() {
    if (!cinemaInited || !cHeroPaintMat || !studio3DContext.bodyPaintMat) return;
    const src = studio3DContext.bodyPaintMat;
    cHeroPaintMat.color.copy(src.color);
    cHeroPaintMat.metalness = src.metalness;
    cHeroPaintMat.roughness = src.roughness;
    cHeroPaintMat.clearcoat = src.clearcoat;
    cHeroPaintMat.clearcoatRoughness = src.clearcoatRoughness;
    cHeroPaintMat.needsUpdate = true;
  }
  studio3DContext.onPaintChanged = syncCinemaPaint;

  function createNightBuildingTexture(seed) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f141d';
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

  function buildCinemaScene() {
    if (cinemaInited) return;
    cinemaRenderer = new THREE.WebGLRenderer({ canvas: cinemaCanvas, antialias: true, powerPreference: 'high-performance' });
    cinemaRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    cinemaRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    cinemaRenderer.toneMappingExposure = 1.24;
    cinemaRenderer.outputEncoding = THREE.sRGBEncoding;

    cinemaScene = new THREE.Scene();
    cinemaScene.background = new THREE.Color('#090d14');
    cinemaScene.fog = new THREE.FogExp2('#090d14', 0.0115);
    if (studio3DContext.scene && studio3DContext.scene.environment) {
      cinemaScene.environment = studio3DContext.scene.environment;
    }

    cinemaCamera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 220);

    cinemaScene.add(new THREE.HemisphereLight(0x3a4d6f, 0x1a1510, 0.85));
    const cMoon = new THREE.DirectionalLight(0x88a8dc, 0.7);
    cMoon.position.set(14, 28, 10);
    cinemaScene.add(cMoon);

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(14.8, 240),
      new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.36, metalness: 0.28 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -65);
    cinemaScene.add(road);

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

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1c2026, metalness: 0.75, roughness: 0.35 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe07a });
    let realLampCount = 0;
    for (let z = 12; z > -148; z -= 16) {
      [-7.65, 7.65].forEach((lx) => {
        const g = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 6.8, 10), poleMat);
        pole.position.y = 3.4;
        g.add(pole);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 0.12), poleMat);
        arm.position.set(lx < 0 ? 1.0 : -1.0, 6.72, 0);
        g.add(arm);
        const fixtureX = lx < 0 ? 1.85 : -1.85;
        const lampBulb = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.22), bulbMat);
        lampBulb.position.set(fixtureX, 6.62, 0);
        g.add(lampBulb);
        if (realLampCount < 6 && (Math.abs(z) % 32 === 12 || z === -4)) {
          const pLight = new THREE.PointLight(0xffb838, 1.55, 22, 1.6);
          pLight.position.set(fixtureX, 5.9, 0);
          g.add(pLight);
          realLampCount += 1;
        }
        g.position.set(lx, 0.18, z);
        cinemaScene.add(g);
        cLamps.push(g);
      });
    }

    const sharedBldgMats = [11, 29, 47, 73].map((seed) => new THREE.MeshStandardMaterial({
      color: 0x202733,
      emissive: 0xffffff,
      emissiveMap: createNightBuildingTexture(seed),
      emissiveIntensity: 0.72,
      roughness: 0.35,
      metalness: 0.55
    }));
    for (let z = 14; z > -156; z -= 11.5) {
      [-1, 1].forEach((side) => {
        const idx = Math.abs(z * 7 + side * 13);
        const bw = 7.5 + (idx % 6);
        const bd = 7.5 + ((idx * 3) % 5);
        const bh = 18 + ((idx * 5) % 36);
        const bGroup = new THREE.Group();
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), sharedBldgMats[idx % sharedBldgMats.length]);
        mesh.position.y = bh / 2;
        bGroup.add(mesh);
        bGroup.position.set(side * (14.2 + bw / 2 + ((idx % 4) * 1.1)), 0, z);
        cinemaScene.add(bGroup);
        cBuildings.push(bGroup);
      });
    }

    // Hero Car
    cHeroCar = new THREE.Group();
    const baseMat = studio3DContext.bodyPaintMat;
    cHeroPaintMat = new THREE.MeshPhysicalMaterial({
      color: baseMat ? baseMat.color.clone() : new THREE.Color(0x2e333c),
      metalness: baseMat ? baseMat.metalness : 0.72,
      roughness: baseMat ? baseMat.roughness : 0.24,
      clearcoat: baseMat ? baseMat.clearcoat : 1.0,
      clearcoatRoughness: baseMat ? baseMat.clearcoatRoughness : 0.14,
      envMapIntensity: 1.45
    });
    const cCarbon = new THREE.MeshStandardMaterial({ color: 0x13161b, roughness: 0.38, metalness: 0.42 });
    const cGlass = new THREE.MeshPhysicalMaterial({ color: 0x0c1017, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.82, clearcoat: 1.0 });
    cHeroRearMat = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff1111, emissiveIntensity: 2.2 });

    const hProf = new THREE.Shape();
    hProf.moveTo(-2.22, 0.24);
    hProf.quadraticCurveTo(-2.12, 0.48, -1.78, 0.58);
    hProf.quadraticCurveTo(-1.32, 0.69, -0.92, 0.75);
    hProf.lineTo(0.18, 0.78);
    hProf.quadraticCurveTo(1.12, 0.83, 1.85, 0.79);
    hProf.lineTo(2.22, 0.64);
    hProf.lineTo(2.26, 0.3);
    hProf.lineTo(1.96, 0.2);
    hProf.lineTo(-2.18, 0.2);
    hProf.closePath();

    const hBodyGeo = new THREE.ExtrudeGeometry(hProf, { depth: 1.7, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.075, bevelSegments: 4 });
    hBodyGeo.translate(0, 0, -0.85);
    hBodyGeo.rotateY(-Math.PI / 2);
    cHeroCar.add(new THREE.Mesh(hBodyGeo, cHeroPaintMat));

    const hCanopyShape = new THREE.Shape();
    hCanopyShape.moveTo(-1.05, 0.73);
    hCanopyShape.quadraticCurveTo(-0.55, 1.16, 0.08, 1.18);
    hCanopyShape.quadraticCurveTo(0.68, 1.17, 1.38, 0.78);
    hCanopyShape.lineTo(-1.05, 0.73);
    const hCanopyGeo = new THREE.ExtrudeGeometry(hCanopyShape, { depth: 1.16, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.06, bevelSegments: 3 });
    hCanopyGeo.translate(0, 0, -0.58);
    hCanopyGeo.rotateY(-Math.PI / 2);
    cHeroCar.add(new THREE.Mesh(hCanopyGeo, cGlass));

    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.04, 0.36), cCarbon);
    wing.position.set(0, 1.07, 2.02);
    wing.rotation.x = 0.22;
    cHeroCar.add(wing);

    const tlBar = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.055, 0.07), cHeroRearMat);
    tlBar.position.set(0, 0.61, 2.27);
    cHeroCar.add(tlBar);
    cHeroBrakeGlow = new THREE.PointLight(0xff2222, 1.4, 9);
    cHeroBrakeGlow.position.set(0, 0.65, 3.1);
    cHeroCar.add(cHeroBrakeGlow);

    const frontSpot = new THREE.PointLight(0xdcebff, 2.0, 18);
    frontSpot.position.set(0, 0.85, -4.6);
    cHeroCar.add(frontSpot);

    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.8 });
    const rimM = new THREE.MeshStandardMaterial({ color: 0x454d59, metalness: 0.88, roughness: 0.24 });
    [
      { x: -0.94, y: 0.35, z: -1.36, w: 0.27 },
      { x: 0.94, y: 0.35, z: -1.36, w: 0.27 },
      { x: -0.97, y: 0.38, z: 1.38, w: 0.32 },
      { x: 0.97, y: 0.38, z: 1.38, w: 0.32 }
    ].forEach((wp) => {
      const wg = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(wp.y, wp.y, wp.w, 24), wheelMat);
      tire.rotation.z = Math.PI / 2;
      wg.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(wp.y * 0.69, wp.y * 0.69, wp.w + 0.015, 18), rimM);
      rim.rotation.z = Math.PI / 2;
      wg.add(rim);
      wg.position.set(wp.x, wp.y, wp.z);
      cHeroCar.add(wg);
      cHeroWheels.push(wg);
    });
    cinemaScene.add(cHeroCar);

    const lanes = [-4.5, -1.5, 1.5, 4.5];
    const trafficColors = [0x9da5b0, 0x3b414b, 0x626b78, 0x252b34, 0x7b838e, 0x2b3647];
    const tHeadMat = new THREE.MeshBasicMaterial({ color: 0xfff5db });
    const tTailMat = new THREE.MeshBasicMaterial({ color: 0xff2b2b });
    for (let i = 0; i < 8; i += 1) {
      const tg = new THREE.Group();
      const isSuv = i % 3 === 0;
      const bodyH = isSuv ? 0.92 : 0.62;
      const len = isSuv ? 4.35 : 4.15;
      const tBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.78, bodyH, len),
        new THREE.MeshStandardMaterial({ color: trafficColors[i % trafficColors.length], roughness: 0.34, metalness: 0.55 })
      );
      tBody.position.y = bodyH / 2 + 0.28;
      tg.add(tBody);
      [-0.64, 0.64].forEach((tx) => {
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.06), tTailMat);
        tl.position.set(tx, 0.58, len / 2 + 0.02);
        tg.add(tl);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.06), tHeadMat);
        hl.position.set(tx, 0.54, -len / 2 - 0.02);
        tg.add(hl);
      });
      const lane = lanes[i % lanes.length];
      tg.position.set(lane, 0, -28 - i * 21);
      tg.userData = { lane, speed: 14 + (i % 4) * 2.2, passed: false };
      cinemaScene.add(tg);
      cTraffic.push(tg);
    }

    const streakMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.22 });
    for (let i = 0; i < 20; i += 1) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 4.4), streakMat);
      s.position.set((Math.random() - 0.5) * 16, 0.7 + Math.random() * 5.8, -Math.random() * 88);
      cinemaScene.add(s);
      cStreaks.push(s);
    }

    cState = {
      heroX: 1.5,
      targetX: 1.5,
      lanes,
      speed: 58,
      targetSpeed: 64,
      camIdx: 0,
      camTimer: 0,
      storyIdx: 0,
      storyTimer: 0,
      overtakes: 0,
      laneCooldown: 0,
      braking: false,
      curCamPos: new THREE.Vector3(1.5, 2.0, 6.4),
      curCamLook: new THREE.Vector3(1.5, 0.7, -14)
    };

    cinemaInited = true;
    window.addEventListener('resize', resizeCinema);
    resizeCinema();
  }

  function resizeCinema() {
    if (!cinemaInited) return;
    const w = cinemaOverlay.clientWidth || window.innerWidth;
    const h = cinemaOverlay.clientHeight || window.innerHeight;
    cinemaCamera.aspect = w / h;
    cinemaCamera.updateProjectionMatrix();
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
    s.camTimer += dt;
    s.storyTimer += dt;

    if (s.camTimer > 5.8) {
      s.camTimer = 0;
      s.camIdx = (s.camIdx + 1) % CINEMA_CAM_SHOTS.length;
      document.getElementById('cinemaCamName').textContent = CINEMA_CAM_SHOTS[s.camIdx].name;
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
        } else if (minDistAhead < 18) {
          s.braking = true;
        }
      }
    }

    const prevX = s.heroX;
    s.heroX += (s.targetX - s.heroX) * Math.min(1, dt * 3.8);
    const latVel = (s.heroX - prevX) / Math.max(0.001, dt);

    const cruiseTarget = 69 + Math.sin(performance.now() * 0.00065) * 9;
    s.targetSpeed = s.braking ? Math.max(26, threatCar.userData.speed + 6) : cruiseTarget;
    s.speed += (s.targetSpeed - s.speed) * Math.min(1, dt * (s.braking ? 3.8 : 1.35));

    cHeroRearMat.emissiveIntensity = s.braking ? 5.2 : 2.1;
    cHeroBrakeGlow.intensity = s.braking ? 3.4 : 1.35;

    cHeroCar.position.x = s.heroX;
    cHeroCar.rotation.z = Math.max(-0.085, Math.min(0.085, -latVel * 0.015));
    cHeroCar.rotation.y = Math.max(-0.14, Math.min(0.14, -latVel * 0.025));
    cHeroWheels.forEach((w) => { w.rotation.x -= dt * s.speed * 0.55; });

    const dz = s.speed * dt;
    cRoadLines.forEach((m) => { m.position.z += dz; if (m.position.z > 16) m.position.z -= 152; });
    cLamps.forEach((l) => { l.position.z += dz; if (l.position.z > 16) l.position.z -= 150; });
    cBuildings.forEach((b) => { b.position.z += dz; if (b.position.z > 20) b.position.z -= 165; });
    cStreaks.forEach((st) => {
      st.position.z += dz * 1.5;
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
      }
      if (tc.position.z > 22) {
        const lane = s.lanes[Math.floor(Math.random() * s.lanes.length)];
        tc.position.set(lane, 0, -110 - Math.random() * 45);
        tc.userData.lane = lane;
        tc.userData.speed = 13 + Math.random() * 11;
        tc.userData.passed = false;
      }
    });

    const shot = CINEMA_CAM_SHOTS[s.camIdx];
    const desiredPos = shot.pos(s.heroX);
    const desiredLook = shot.look(s.heroX);
    const camDamp = 1 - Math.exp(-2.2 * dt);
    s.curCamPos.x += (desiredPos[0] - s.curCamPos.x) * camDamp;
    s.curCamPos.y += (desiredPos[1] - s.curCamPos.y) * camDamp;
    s.curCamPos.z += (desiredPos[2] - s.curCamPos.z) * camDamp;
    s.curCamLook.x += (desiredLook[0] - s.curCamLook.x) * camDamp;
    s.curCamLook.y += (desiredLook[1] - s.curCamLook.y) * camDamp;
    s.curCamLook.z += (desiredLook[2] - s.curCamLook.z) * camDamp;
    cinemaCamera.position.copy(s.curCamPos);
    cinemaCamera.lookAt(s.curCamLook);

    const kmh = Math.round(s.speed * 3.6);
    const gear = kmh < 95 ? 2 : kmh < 135 ? 3 : kmh < 175 ? 4 : kmh < 215 ? 5 : kmh < 255 ? 6 : 7;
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
    document.body.classList.add('modal-open');
    if (loader) {
      setLoaderState(15, 'Priprema noćnog bulevara…');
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
      setLoaderState(55, 'Učitavanje osvetljenja i refleksija…');
      requestAnimationFrame(() => {
        try {
          buildCinemaScene();
          syncCinemaPaint();
          resizeCinema();
        } catch (_) {
          cinemaRunning = false;
          studio3DContext.pausedForCinema = false;
          cinemaAudio.inCinema = false;
          if (loader) loader.classList.remove('open');
          document.body.classList.remove('modal-open');
          return;
        }
        setLoaderState(100, 'Spremno');
        cinemaOverlay.classList.add('open');
        cinemaRenderer.render(cinemaScene, cinemaCamera);
        setTimeout(() => {
          if (loader) loader.classList.remove('open');
          const closeBtn = document.getElementById('cinemaCloseBtn');
          if (closeBtn) closeBtn.focus();
          updateCinemaAudioLevels();
          if (cinemaAudio.triggerStep) cinemaAudio.triggerStep();
          let prev = performance.now();
          function loop(now) {
            if (!cinemaRunning) return;
            cinemaRafId = requestAnimationFrame(loop);
            const dt = Math.min(0.05, (now - prev) / 1000);
            prev = now;
            if (!cinemaPaused) stepCinema(dt);
            cinemaRenderer.render(cinemaScene, cinemaCamera);
          }
          if (cinemaRafId) cancelAnimationFrame(cinemaRafId);
          cinemaRafId = requestAnimationFrame(loop);
        }, 160);
      });
    }, 50);
  }

  function closeCinema() {
    cinemaRunning = false;
    studio3DContext.pausedForCinema = false;
    cinemaAudio.inCinema = false;
    if (cinemaRafId) cancelAnimationFrame(cinemaRafId);
    cinemaOverlay.classList.remove('open');
    document.body.classList.remove('modal-open');
    updateCinemaAudioLevels();
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  }

  ['startCinemaBtn', 'dockCinemaBtn'].forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener('click', () => openCinema(btn));
  });

  const closeBtn = document.getElementById('cinemaCloseBtn');
  if (closeBtn) closeBtn.addEventListener('click', closeCinema);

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
      cState.camTimer = 0;
      cState.camIdx = (cState.camIdx + 1) % CINEMA_CAM_SHOTS.length;
      document.getElementById('cinemaCamName').textContent = CINEMA_CAM_SHOTS[cState.camIdx].name;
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
