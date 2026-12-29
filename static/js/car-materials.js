/**
 * VALKYR GT-01 — Procedural Automotive PBR Materials, Woven Carbon & Studio Softbox IBL
 */

let cachedCarbonTex = null;
let cachedRotorTex = null;

export function createCarbonWeaveTexture(THREE) {
  if (cachedCarbonTex) return cachedCarbonTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#12151a';
  ctx.fillRect(0, 0, 128, 128);

  const cell = 8;
  for (let y = 0; y < 128; y += cell) {
    for (let x = 0; x < 128; x += cell) {
      const phase = ((x / cell) + (y / cell)) % 4;
      const bright = phase === 0 || phase === 1;
      const grad = ctx.createLinearGradient(x, y, x + cell, y + cell);
      if (bright) {
        grad.addColorStop(0, '#2a303b');
        grad.addColorStop(0.5, '#1c2028');
        grad.addColorStop(1, '#101318');
      } else {
        grad.addColorStop(0, '#14171d');
        grad.addColorStop(0.5, '#222730');
        grad.addColorStop(1, '#111419');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, cell - 0.5, cell - 0.5);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.encoding = THREE.sRGBEncoding;
  cachedCarbonTex = tex;
  return tex;
}

export function createDrilledRotorTexture(THREE) {
  if (cachedRotorTex) return cachedRotorTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#484e57';
  ctx.fillRect(0, 0, 256, 256);

  // Brushed circular grooves
  for (let r = 36; r < 124; r += 3) {
    ctx.strokeStyle = r % 6 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(12,14,18,0.14)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cross-drilled ceramic cooling holes
  ctx.fillStyle = '#181b20';
  for (let arm = 0; arm < 16; arm += 1) {
    const baseA = (arm / 16) * Math.PI * 2;
    for (let k = 0; k < 4; k += 1) {
      const r = 64 + k * 14;
      const a = baseA + k * 0.09;
      ctx.beginPath();
      ctx.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  cachedRotorTex = tex;
  return tex;
}

export function createStudioEnvMap(THREE, renderer, isNight = false) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  if (isNight) {
    grad.addColorStop(0.0, '#101829');
    grad.addColorStop(0.28, '#1a2438');
    grad.addColorStop(0.50, '#0a0e16');
    grad.addColorStop(0.68, '#1d1c22');
    grad.addColorStop(1.0, '#090b10');
  } else {
    grad.addColorStop(0.0, '#ffffff');
    grad.addColorStop(0.24, '#e6ebf2');
    grad.addColorStop(0.47, '#7e8795');
    grad.addColorStop(0.52, '#5a616d');
    grad.addColorStop(0.60, '#bfc6d0');
    grad.addColorStop(0.82, '#dfe4ea');
    grad.addColorStop(1.0, '#eceff3');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  if (isNight) {
    // Overhead highway sodium & cool LED reflection ribbons for clearcoat car reflections at night
    ctx.fillStyle = 'rgba(255, 206, 128, 0.92)';
    ctx.fillRect(90, 48, 220, 26);
    ctx.fillRect(620, 42, 240, 24);
    ctx.fillStyle = 'rgba(145, 198, 255, 0.85)';
    ctx.fillRect(360, 28, 200, 18);
    ctx.fillStyle = 'rgba(255, 110, 80, 0.45)';
    ctx.fillRect(140, 210, 740, 10);
  } else {
    // Crisp architectural overhead softbox light strips for automotive showroom clearcoat reflections
    ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
    ctx.fillRect(70, 34, 360, 46);
    ctx.fillRect(570, 30, 370, 42);
    ctx.fillStyle = 'rgba(255, 248, 238, 0.88)';
    ctx.fillRect(180, 112, 660, 22);
    ctx.fillStyle = 'rgba(232, 240, 252, 0.72)';
    ctx.fillRect(60, 178, 280, 14);
    ctx.fillRect(690, 178, 270, 14);
    // Warm architectural bronze horizon accent strip
    ctx.fillStyle = 'rgba(195, 160, 120, 0.32)';
    ctx.fillRect(0, 252, 1024, 8);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.encoding = THREE.sRGBEncoding;
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(tex);
  tex.dispose();
  pmrem.dispose();
  return envRT.texture;
}

export function createCarMaterialSet(THREE, opts = {}) {
  const isNight = Boolean(opts.isNight);
  const envMult = isNight ? 1.55 : 1.38;
  const carbonTex = createCarbonWeaveTexture(THREE);
  const rotorTex = createDrilledRotorTexture(THREE);

  const bodyPaint = new THREE.MeshPhysicalMaterial({
    name: 'Body_Paint',
    color: opts.color ? opts.color.clone() : new THREE.Color('#2e333c'),
    metalness: opts.metalness !== undefined ? opts.metalness : 0.74,
    roughness: opts.roughness !== undefined ? opts.roughness : 0.22,
    clearcoat: opts.clearcoat !== undefined ? opts.clearcoat : 1.0,
    clearcoatRoughness: opts.clearcoatRoughness !== undefined ? opts.clearcoatRoughness : 0.09,
    envMapIntensity: envMult
  });

  const carbonWeave = new THREE.MeshPhysicalMaterial({
    name: 'Carbon_Weave',
    color: new THREE.Color('#232730'),
    map: carbonTex,
    metalness: 0.32,
    roughness: 0.32,
    clearcoat: 0.75,
    clearcoatRoughness: 0.16,
    envMapIntensity: envMult * 0.9
  });

  const carbonMatte = new THREE.MeshStandardMaterial({
    name: 'Carbon_Matte',
    color: new THREE.Color('#111419'),
    metalness: 0.16,
    roughness: 0.62,
    envMapIntensity: 0.7
  });

  const glassCanopy = new THREE.MeshPhysicalMaterial({
    name: 'Glass_Canopy',
    color: new THREE.Color(isNight ? '#0a0f18' : '#101620'),
    metalness: 0.14,
    roughness: 0.05,
    transparent: true,
    opacity: isNight ? 0.76 : 0.62,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: envMult * 1.25,
    depthWrite: false
  });

  const glassHeadlight = new THREE.MeshPhysicalMaterial({
    name: 'Glass_Headlight',
    color: new THREE.Color('#dbeaff'),
    metalness: 0.05,
    roughness: 0.04,
    transparent: true,
    opacity: 0.26,
    clearcoat: 1.0,
    depthWrite: false
  });

  const interiorDark = new THREE.MeshStandardMaterial({
    name: 'Interior_Dark',
    color: new THREE.Color('#181c22'),
    metalness: 0.08,
    roughness: 0.78
  });

  const bronzeAccent = new THREE.MeshPhysicalMaterial({
    name: 'Bronze_Accent',
    color: new THREE.Color('#9e7b56'),
    metalness: 0.84,
    roughness: 0.26,
    clearcoat: 0.4,
    envMapIntensity: envMult
  });

  const alloyDark = new THREE.MeshStandardMaterial({
    name: 'Alloy_Dark',
    color: new THREE.Color('#3b414c'),
    metalness: 0.92,
    roughness: 0.22,
    envMapIntensity: envMult
  });

  const aluminumMachined = new THREE.MeshStandardMaterial({
    name: 'Aluminum_Machined',
    color: new THREE.Color('#cfd5de'),
    metalness: 0.95,
    roughness: 0.18,
    envMapIntensity: envMult
  });

  const titaniumBrushed = new THREE.MeshStandardMaterial({
    name: 'Titanium_Brushed',
    color: new THREE.Color('#98938c'),
    metalness: 0.92,
    roughness: 0.24,
    envMapIntensity: envMult
  });

  const titaniumBlue = new THREE.MeshStandardMaterial({
    name: 'Titanium_Blue',
    color: new THREE.Color('#3b6bd6'),
    metalness: 0.95,
    roughness: 0.16,
    envMapIntensity: envMult
  });

  const tireRubber = new THREE.MeshStandardMaterial({
    name: 'Tire_Rubber',
    color: new THREE.Color('#15171c'),
    metalness: 0.04,
    roughness: 0.86
  });

  const rotorCCM = new THREE.MeshStandardMaterial({
    name: 'Rotor_CCM',
    color: new THREE.Color('#6a717c'),
    map: rotorTex,
    metalness: 0.78,
    roughness: 0.34,
    envMapIntensity: 0.9
  });

  const rotorGlow = new THREE.MeshBasicMaterial({
    name: 'Rotor_Glow',
    color: new THREE.Color('#ff4808'),
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const drl = new THREE.MeshStandardMaterial({
    name: 'Light_DRL',
    color: new THREE.Color('#ffffff'),
    emissive: new THREE.Color('#eef6ff'),
    emissiveIntensity: isNight ? 3.8 : 2.6,
    roughness: 0.08
  });

  const laser = new THREE.MeshStandardMaterial({
    name: 'Light_Laser',
    color: new THREE.Color('#d2ebff'),
    emissive: new THREE.Color('#7ec4ff'),
    emissiveIntensity: isNight ? 4.4 : 2.8,
    roughness: 0.06
  });

  const oledRed = new THREE.MeshStandardMaterial({
    name: 'Light_OLED_Red',
    color: new THREE.Color('#ff2222'),
    emissive: new THREE.Color('#ff1414'),
    emissiveIntensity: isNight ? 3.4 : 2.4,
    roughness: 0.10
  });

  const exhaustFlame = new THREE.MeshBasicMaterial({
    name: 'Exhaust_Flame',
    color: new THREE.Color('#5ea8ff'),
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const byName = {
    Body_Paint: bodyPaint,
    Carbon_Weave: carbonWeave,
    Carbon_Matte: carbonMatte,
    Glass_Canopy: glassCanopy,
    Glass_Headlight: glassHeadlight,
    Interior_Dark: interiorDark,
    Bronze_Accent: bronzeAccent,
    Alloy_Dark: alloyDark,
    Aluminum_Machined: aluminumMachined,
    Titanium_Brushed: titaniumBrushed,
    Titanium_Blue: titaniumBlue,
    Tire_Rubber: tireRubber,
    Rotor_CCM: rotorCCM,
    Rotor_Glow: rotorGlow,
    Light_DRL: drl,
    Light_Laser: laser,
    Light_OLED_Red: oledRed,
    Exhaust_Flame: exhaustFlame
  };

  return {
    byName,
    resolve(matName) {
      return byName[matName] || null;
    },
    bodyPaint,
    drl,
    laser,
    oledRed,
    exhaustFlame,
    rotorGlow
  };
}
