import fs from "node:fs";
import path from "node:path";

const [, , srcFile, outDir] = process.argv;
const SCALE = 3.15 / 176.8;
const Z_CENTER_MM = 43;
const FRONT_Z = 0.82;
const Z_OFFSET = FRONT_Z - 80.7 * SCALE;
const EDGE_COS = Math.cos((38 * Math.PI) / 180);

const buffer = fs.readFileSync(srcFile);
const triCount = buffer.readUInt32LE(80);
const keyToId = new Map();
const vertexIds = new Int32Array(triCount * 3);
const mm = [];

for (let tri = 0; tri < triCount; tri += 1) {
  for (let corner = 0; corner < 3; corner += 1) {
    const offset = 84 + tri * 50 + 12 + corner * 12;
    const x = buffer.readFloatLE(offset);
    const y = buffer.readFloatLE(offset + 4);
    const z = buffer.readFloatLE(offset + 8);
    const key = `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
    let id = keyToId.get(key);
    if (id === undefined) {
      id = mm.length / 3;
      keyToId.set(key, id);
      mm.push(x, y, z);
    }
    vertexIds[tri * 3 + corner] = id;
  }
}

const parent = Int32Array.from({ length: mm.length / 3 }, (_, index) => index);
const find = (node) => {
  while (parent[node] !== node) {
    parent[node] = parent[parent[node]];
    node = parent[node];
  }
  return node;
};
for (let tri = 0; tri < triCount; tri += 1) {
  const root = find(vertexIds[tri * 3]);
  parent[find(vertexIds[tri * 3 + 1])] = root;
  parent[find(vertexIds[tri * 3 + 2])] = root;
}

const components = new Map();
for (let tri = 0; tri < triCount; tri += 1) {
  const root = find(vertexIds[tri * 3]);
  let component = components.get(root);
  if (!component) {
    component = { tris: [], sumX: 0, sumY: 0 };
    components.set(root, component);
  }
  component.tris.push(tri);
  component.sumX += mm[vertexIds[tri * 3] * 3];
  component.sumY += mm[vertexIds[tri * 3] * 3 + 1];
}

// Mirror X (-mm.x) so the real CAD camera bore sits at -X (Right Front Optical Bay, facing hero camera).
// Reverse triangle winding (0, 2, 1) to preserve outward normals.
const toThree = (id) => [
  -mm[id * 3] * SCALE,
  (mm[id * 3 + 2] - Z_CENTER_MM) * SCALE,
  -mm[id * 3 + 1] * SCALE + Z_OFFSET,
];

const sorted = [...components.values()].sort((a, b) => b.tris.length - a.tris.length);
const side = (component) => (-component.sumX < 0 ? "R" : "L");
const groups = {
  front: [],
  frameBack: [],
  legR: [],
  legL: [],
  coverR: [],
  coverL: [],
  earCoverR: [],
  earCoverL: [],
};

sorted.forEach((component, rank) => {
  const n = component.tris.length;
  if (n < 10) return;
  const avgMmY = component.sumY / n;
  const s = side(component);
  if (rank === 0) groups.front.push(component);
  else if (rank === 1) groups.frameBack.push(component);
  else if (n > 3000) groups[`leg${s}`].push(component);
  else if (n === 532 && avgMmY > 35) groups[`earCover${s}`].push(component);
  else groups[`cover${s}`].push(component);
});

function extractFeatureEdges(positions, indices) {
  const edgeMap = new Map();
  const faceNormals = new Float32Array(indices.length);
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3;
    const b = indices[i + 1] * 3;
    const c = indices[i + 2] * 3;
    const ux = positions[b] - positions[a];
    const uy = positions[b + 1] - positions[a + 1];
    const uz = positions[b + 2] - positions[a + 2];
    const vx = positions[c] - positions[a];
    const vy = positions[c + 1] - positions[a + 1];
    const vz = positions[c + 2] - positions[a + 2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-10) continue;
    nx /= len;
    ny /= len;
    nz /= len;
    faceNormals[i] = nx;
    faceNormals[i + 1] = ny;
    faceNormals[i + 2] = nz;
    const triIdx = i;
    const pairs = [
      [indices[i], indices[i + 1]],
      [indices[i + 1], indices[i + 2]],
      [indices[i + 2], indices[i]],
    ];
    for (const [u, v] of pairs) {
      const lo = Math.min(u, v);
      const hi = Math.max(u, v);
      const key = `${lo}:${hi}`;
      const prev = edgeMap.get(key);
      if (prev === undefined) {
        edgeMap.set(key, triIdx);
      } else if (prev >= 0) {
        const dot =
          faceNormals[prev] * nx + faceNormals[prev + 1] * ny + faceNormals[prev + 2] * nz;
        edgeMap.set(key, dot < EDGE_COS ? -2 : -1);
      }
    }
  }
  const edgeVerts = [];
  for (const [key, state] of edgeMap.entries()) {
    if (state !== -2 && state < 0) continue;
    const [uStr, vStr] = key.split(":");
    const u = Number(uStr) * 3;
    const v = Number(vStr) * 3;
    const dx = positions[v] - positions[u];
    const dy = positions[v + 1] - positions[u + 1];
    const dz = positions[v + 2] - positions[u + 2];
    if (dx * dx + dy * dy + dz * dz < 1e-8) continue;
    edgeVerts.push(
      positions[u],
      positions[u + 1],
      positions[u + 2],
      positions[v],
      positions[v + 1],
      positions[v + 2],
    );
  }
  return new Float32Array(edgeVerts);
}

const chunks = [];
const parts = [];
let byteOffset = 0;
for (const [name, list] of Object.entries(groups)) {
  const remap = new Map();
  const positions = [];
  const indices = [];
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const component of list) {
    for (const tri of component.tris) {
      const corners = [0, 2, 1];
      for (const corner of corners) {
        const source = vertexIds[tri * 3 + corner];
        let local = remap.get(source);
        if (local === undefined) {
          local = positions.length / 3;
          remap.set(source, local);
          const point = toThree(source);
          positions.push(...point);
          point.forEach((value, axis) => {
            lo[axis] = Math.min(lo[axis], value);
            hi[axis] = Math.max(hi[axis], value);
          });
        }
        indices.push(local);
      }
    }
  }
  const edgeFloats = extractFeatureEdges(positions, indices);
  const positionBytes = Buffer.from(new Float32Array(positions).buffer);
  const indexBytes = Buffer.from(new Uint32Array(indices).buffer);
  const edgeBytes = Buffer.from(edgeFloats.buffer);
  parts.push({
    name,
    positionOffset: byteOffset,
    positionCount: positions.length,
    indexOffset: byteOffset + positionBytes.length,
    indexCount: indices.length,
    edgeOffset: byteOffset + positionBytes.length + indexBytes.length,
    edgeCount: edgeFloats.length,
    min: lo.map((value) => +value.toFixed(4)),
    max: hi.map((value) => +value.toFixed(4)),
  });
  chunks.push(positionBytes, indexBytes, edgeBytes);
  byteOffset += positionBytes.length + indexBytes.length + edgeBytes.length;
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "omiglass-frame.bin"), Buffer.concat(chunks));
fs.writeFileSync(
  path.join(outDir, "omiglass-frame.json"),
  `${JSON.stringify({ source: "omiGlass assembled preview (mm, mirrored for right optical bay)", scale: SCALE, parts }, null, 2)}\n`,
);
for (const part of parts) {
  console.log(part.name, part.indexCount / 3, "tris,", part.edgeCount / 6, "edges");
}
console.log("total bytes", byteOffset);
