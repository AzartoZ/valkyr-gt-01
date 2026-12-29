/**
 * VALKYR GT-01 — Zero-Dependency Binary glTF 2.0 (.glb) Loader for Three.js r128
 * Strict CSP compatible (script-src 'self', zero external CDNs or WASM decoders).
 * Caches fetched .glb ArrayBuffers so Studio and Night Drive share a single download.
 */

const COMPONENT_TYPED_ARRAYS = {
  5120: Int8Array,
  5121: Uint8Array,
  5122: Int16Array,
  5123: Uint16Array,
  5125: Uint32Array,
  5126: Float32Array
};

const TYPE_NUM_COMPONENTS = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT4: 16
};

const bufferCache = new Map();

function readAccessor(gltf, binBuffer, accessorIdx) {
  const acc = gltf.accessors[accessorIdx];
  const bv = gltf.bufferViews[acc.bufferView];
  const TypedArr = COMPONENT_TYPED_ARRAYS[acc.componentType];
  const numComp = TYPE_NUM_COMPONENTS[acc.type];
  const bpe = TypedArr.BYTES_PER_ELEMENT;
  const byteOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const stride = bv.byteStride || 0;
  const totalCount = acc.count * numComp;

  if (!stride || stride === numComp * bpe) {
    // Copy to a fresh aligned TypedArray to avoid alignment pitfalls on odd byteOffsets
    const slice = binBuffer.slice(byteOffset, byteOffset + totalCount * bpe);
    return { array: new TypedArr(slice), itemSize: numComp, normalized: Boolean(acc.normalized) };
  }

  // De-interleave strided bufferView
  const out = new TypedArr(totalCount);
  const dv = new DataView(binBuffer);
  for (let i = 0; i < acc.count; i += 1) {
    const base = byteOffset + i * stride;
    for (let c = 0; c < numComp; c += 1) {
      const pos = base + c * bpe;
      let val = 0;
      if (acc.componentType === 5126) val = dv.getFloat32(pos, true);
      else if (acc.componentType === 5123) val = dv.getUint16(pos, true);
      else if (acc.componentType === 5125) val = dv.getUint32(pos, true);
      else if (acc.componentType === 5121) val = dv.getUint8(pos);
      else if (acc.componentType === 5122) val = dv.getInt16(pos, true);
      else if (acc.componentType === 5120) val = dv.getInt8(pos);
      out[i * numComp + c] = val;
    }
  }
  return { array: out, itemSize: numComp, normalized: Boolean(acc.normalized) };
}

function createDefaultMaterial(THREE, matDef) {
  const pbr = (matDef && matDef.pbrMetallicRoughness) || {};
  const col = pbr.baseColorFactor || [0.7, 0.7, 0.7, 1.0];
  const mat = new THREE.MeshStandardMaterial({
    name: (matDef && matDef.name) || 'Default',
    color: new THREE.Color(col[0], col[1], col[2]),
    metalness: pbr.metallicFactor !== undefined ? pbr.metallicFactor : 0.2,
    roughness: pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 0.5,
    transparent: (matDef && matDef.alphaMode === 'BLEND') || col[3] < 0.99,
    opacity: col[3] !== undefined ? col[3] : 1.0
  });
  if (matDef && matDef.emissiveFactor) {
    mat.emissive = new THREE.Color(matDef.emissiveFactor[0], matDef.emissiveFactor[1], matDef.emissiveFactor[2]);
  }
  return mat;
}

export async function fetchGLBArrayBuffer(url) {
  if (bufferCache.has(url)) return bufferCache.get(url);
  const promise = fetch(url).then((resp) => {
    if (!resp.ok) throw new Error(`GLB HTTP ${resp.status} for ${url}`);
    return resp.arrayBuffer();
  });
  bufferCache.set(url, promise);
  return promise;
}

export async function loadGLBModel(THREE, url, materialResolver) {
  const arrayBuffer = await fetchGLBArrayBuffer(url);
  const view = new DataView(arrayBuffer);

  const magic = view.getUint32(0, true);
  if (magic !== 0x46546c67) {
    throw new Error('Invalid GLB header magic');
  }
  const version = view.getUint32(4, true);
  if (version !== 2) {
    throw new Error(`Unsupported glTF version ${version}`);
  }

  let offset = 12;
  let gltf = null;
  let binBuffer = null;

  while (offset + 8 <= arrayBuffer.byteLength) {
    const chunkLen = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    const chunkStart = offset + 8;
    const chunkEnd = chunkStart + chunkLen;

    if (chunkType === 0x4e4f534a) {
      const text = new TextDecoder('utf-8').decode(new Uint8Array(arrayBuffer, chunkStart, chunkLen));
      gltf = JSON.parse(text);
    } else if (chunkType === 0x004e4942) {
      binBuffer = arrayBuffer.slice(chunkStart, chunkEnd);
    }
    offset = chunkEnd;
  }

  if (!gltf || !binBuffer) {
    throw new Error('GLB missing JSON or BIN chunk');
  }

  const materials = (gltf.materials || []).map((matDef) => {
    if (typeof materialResolver === 'function') {
      const custom = materialResolver(matDef.name || '', matDef);
      if (custom) return custom;
    }
    return createDefaultMaterial(THREE, matDef);
  });

  const nodesByName = {};

  function buildNode(nodeIdx) {
    const nd = gltf.nodes[nodeIdx];
    const group = new THREE.Group();
    group.name = nd.name || `Node_${nodeIdx}`;
    if (nd.name) nodesByName[nd.name] = group;

    if (nd.matrix) {
      const m = new THREE.Matrix4().fromArray(nd.matrix);
      m.decompose(group.position, group.quaternion, group.scale);
    } else {
      if (nd.translation) group.position.set(nd.translation[0], nd.translation[1], nd.translation[2]);
      if (nd.rotation) group.quaternion.set(nd.rotation[0], nd.rotation[1], nd.rotation[2], nd.rotation[3]);
      if (nd.scale) group.scale.set(nd.scale[0], nd.scale[1], nd.scale[2]);
    }

    if (nd.mesh !== undefined) {
      const meshDef = gltf.meshes[nd.mesh];
      (meshDef.primitives || []).forEach((prim, pIdx) => {
        const geo = new THREE.BufferGeometry();
        if (prim.attributes.POSITION !== undefined) {
          const pos = readAccessor(gltf, binBuffer, prim.attributes.POSITION);
          geo.setAttribute('position', new THREE.BufferAttribute(pos.array, pos.itemSize, pos.normalized));
        }
        if (prim.attributes.NORMAL !== undefined) {
          const norm = readAccessor(gltf, binBuffer, prim.attributes.NORMAL);
          geo.setAttribute('normal', new THREE.BufferAttribute(norm.array, norm.itemSize, norm.normalized));
        }
        if (prim.attributes.TEXCOORD_0 !== undefined) {
          const uv = readAccessor(gltf, binBuffer, prim.attributes.TEXCOORD_0);
          geo.setAttribute('uv', new THREE.BufferAttribute(uv.array, uv.itemSize, uv.normalized));
        }
        if (prim.indices !== undefined) {
          const idx = readAccessor(gltf, binBuffer, prim.indices);
          geo.setIndex(new THREE.BufferAttribute(idx.array, 1));
        }
        if (prim.attributes.NORMAL === undefined) {
          geo.computeVertexNormals();
        }

        const mat = prim.material !== undefined && materials[prim.material]
          ? materials[prim.material]
          : createDefaultMaterial(THREE, null);

        const mesh = new THREE.Mesh(geo, mat);
        mesh.name = `${group.name}_mesh_${pIdx}`;
        const matName = (mat && mat.name) || '';
        const isTransparent = mat.transparent || matName.includes('Flame') || matName.includes('Glow');
        mesh.castShadow = !isTransparent;
        mesh.receiveShadow = !isTransparent;
        group.add(mesh);
      });
    }

    (nd.children || []).forEach((childIdx) => {
      group.add(buildNode(childIdx));
    });

    return group;
  }

  const root = new THREE.Group();
  root.name = 'GLB_SceneRoot';
  const sceneIdx = gltf.scene !== undefined ? gltf.scene : 0;
  const sceneDef = (gltf.scenes && gltf.scenes[sceneIdx]) || { nodes: [] };
  (sceneDef.nodes || []).forEach((nIdx) => {
    root.add(buildNode(nIdx));
  });

  return { root, nodesByName };
}
