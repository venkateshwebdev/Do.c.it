// Rebuild the CC BY-SA 4.0 derivative from Écorché's original GLB.
// Usage: node scripts/build-anatomy.mjs /path/to/ecorche.glb
// Upstream and licence: assets/anatomy/ATTRIBUTION.md. Never hand-edit mesh data.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { MeshoptSimplifier } from 'meshoptimizer';
await MeshoptSimplifier.ready;
const source = process.argv[2];
if (!source)
  throw new Error('Pass the downloaded ecorche.glb path. See assets/anatomy/ATTRIBUTION.md.');
const file = fs.readFileSync(source);
const jsonLength = file.readUInt32LE(12);
const gltf = JSON.parse(file.subarray(20, 20 + jsonLength));
const binary = file.subarray(28 + jsonLength);
const components = { SCALAR: 1, VEC3: 3, VEC4: 4 };
const bytes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const readers = {
  5120: 'readInt8',
  5121: 'readUInt8',
  5122: 'readInt16LE',
  5123: 'readUInt16LE',
  5125: 'readUInt32LE',
  5126: 'readFloatLE',
};
function accessor(index) {
  const a = gltf.accessors[index],
    view = gltf.bufferViews[a.bufferView];
  const size = components[a.type],
    b = bytes[a.componentType];
  const start = (view.byteOffset || 0) + (a.byteOffset || 0),
    stride = view.byteStride || b * size;
  return Array.from({ length: a.count }, (_, i) =>
    Array.from({ length: size }, (_, j) =>
      binary[readers[a.componentType]](start + i * stride + j * b),
    ),
  );
}
function target(name) {
  const n = name.toLowerCase();
  if (n.includes('pectoralis major')) return 'pec-major';
  if (n.includes('deltoid'))
    return n.includes('clavicular')
      ? 'anterior-deltoid'
      : n.includes('acromial')
        ? 'lateral-deltoid'
        : 'posterior-deltoid';
  if (/iliocostalis|longissimus (thoracis|cervicis)|(?:left|right) spinalis thoracis/.test(n))
    return 'erector-spinae';
  if (n.includes('extensor carpi radialis longus')) return 'extensor-carpi-radialis';
  const targets = [
    'biceps-brachii',
    'brachialis',
    'triceps-brachii',
    'brachioradialis',
    'flexor-carpi-radialis',
    'rectus-abdominis',
    'external-oblique',
    'serratus-anterior',
    'trapezius',
    'infraspinatus',
    'teres-major',
    'latissimus-dorsi',
    'gluteus-maximus',
    'gluteus-medius',
    'rectus-femoris',
    'vastus-lateralis',
    'vastus-medialis',
    'sartorius',
    'adductor-longus',
    'gracilis',
    'biceps-femoris',
    'semitendinosus',
    'gastrocnemius',
    'soleus',
    'tibialis-anterior',
    'fibularis-longus',
  ];
  return targets.find((id) => n.includes(id.replaceAll('-', ' '))) || null;
}
const groups = new Map(),
  metadata = [];
let originalTriangles = 0,
  triangles = 0;
for (const node of gltf.nodes.filter((n) => n.mesh !== undefined)) {
  if (node.translation || node.rotation || node.scale || node.matrix)
    throw new Error('Unexpected mesh transform');
  const primitive = gltf.meshes[node.mesh].primitives[0];
  const positions = accessor(primitive.attributes.POSITION),
    normals = accessor(primitive.attributes.NORMAL),
    colors = accessor(primitive.attributes.COLOR_0);
  const original = new Uint32Array(accessor(primitive.indices).flat());
  const surface = node.extras.layer === 'superficial muscles';
  const [simplified] = MeshoptSimplifier.simplify(
    original,
    new Float32Array(positions.flat()),
    3,
    Math.max(18, Math.floor((original.length * (surface ? 0.4 : 0.22)) / 3) * 3),
    surface ? 0.0008 : 0.007,
  );
  const [remap, vertexCount] = MeshoptSimplifier.compactMesh(simplified);
  const targetId = target(node.name);
  const kind = node.name.includes('thoracolumbar fascia')
    ? 'fascia'
    : node.extras.layer === 'skeleton'
      ? 'bone'
      : 'muscle';
  const key = targetId || kind;
  let batches = groups.get(key);
  if (!batches) groups.set(key, (batches = []));
  let group = batches.at(-1);
  if (!group || group.vertexCount + vertexCount > 65000) {
    group = { target: targetId, kind, vertices: [], indices: [], vertexCount: 0, names: [] };
    batches.push(group);
  }
  const vertices = Buffer.alloc(vertexCount * 12);
  positions.forEach((pos, i) => {
    const next = remap[i];
    if (next === undefined || next === 0xffffffff) return;
    const offset = next * 12;
    pos.forEach((v, j) => vertices.writeInt16LE(v, offset + j * 2));
    normals[i].forEach((v, j) => vertices.writeInt8(v, offset + 6 + j));
    // Preserve source AO and tendon differences in a monochrome material.
    vertices[offset + 9] = colors[i][0];
    vertices[offset + 10] = colors[i][1];
  });
  // compactMesh rewrites indices in place.
  group.vertices.push(vertices);
  group.indices.push(...Array.from(simplified, (i) => i + group.vertexCount));
  group.vertexCount += vertexCount;
  group.names.push(node.name);
  originalTriangles += original.length / 3;
  triangles += simplified.length / 3;
  metadata.push({
    name: node.name,
    target: targetId,
    layer: node.extras.layer,
    triangles: simplified.length / 3,
  });
}
const output = [...groups.values()].flat().map((g) => {
  const indices = Buffer.alloc(g.indices.length * 2);
  g.indices.forEach((v, i) => indices.writeUInt16LE(v, i * 2));
  return {
    target: g.target,
    kind: g.kind,
    vertices: Buffer.concat(g.vertices).toString('base64'),
    indices: indices.toString('base64'),
    count: g.indices.length,
  };
});
fs.writeFileSync('assets/anatomy/model.json', JSON.stringify(output));
fs.writeFileSync(
  'assets/anatomy/manifest.json',
  JSON.stringify(
    {
      source: 'https://github.com/Charleeh/ecorche',
      license: 'CC-BY-SA-4.0',
      sourceSHA256: crypto.createHash('sha256').update(file).digest('hex'),
      stride: 12,
      originalTriangles,
      triangles,
      drawCalls: output.length,
      meshes: metadata,
    },
    null,
    2,
  ) + '\n',
);
console.log({
  originalTriangles,
  triangles,
  drawCalls: output.length,
  targets: [...groups.keys()].filter((k) => k !== 'bone' && k !== 'muscle' && k !== 'fascia')
    .length,
  bytes: fs.statSync('assets/anatomy/model.json').size,
});
