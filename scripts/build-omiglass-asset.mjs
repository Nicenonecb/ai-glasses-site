import fs from "node:fs";
import path from "node:path";

const [, , srcFile, outDir] = process.argv;
const SCALE = 3.15 / 176.8;
const Z_CENTER_MM = 43;
const FRONT_Z = 0.82;
const Z_OFFSET = FRONT_Z - 80.7 * SCALE;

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
    component = { tris: [], sumX: 0 };
    components.set(root, component);
  }
  component.tris.push(tri);
  component.sumX += mm[vertexIds[tri * 3] * 3];
}

const sorted = [...components.values()].sort((a, b) => b.tris.length - a.tris.length);
const side = (component) => (component.sumX < 0 ? "R" : "L");
const groups = { front: [], frameBack: [], legR: [], legL: [], coverR: [], coverL: [] };
sorted.forEach((component, rank) => {
  if (component.tris.length < 10) return;
  if (rank === 0) groups.front.push(component);
  else if (rank === 1) groups.frameBack.push(component);
  else if (component.tris.length > 3000) groups[`leg${side(component)}`].push(component);
  else groups[`cover${side(component)}`].push(component);
});

const toThree = (id) => [
  mm[id * 3] * SCALE,
  (mm[id * 3 + 2] - Z_CENTER_MM) * SCALE,
  -mm[id * 3 + 1] * SCALE + Z_OFFSET,
];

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
      for (let corner = 0; corner < 3; corner += 1) {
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
  const positionBytes = Buffer.from(new Float32Array(positions).buffer);
  const indexBytes = Buffer.from(new Uint32Array(indices).buffer);
  parts.push({
    name,
    positionOffset: byteOffset,
    positionCount: positions.length,
    indexOffset: byteOffset + positionBytes.length,
    indexCount: indices.length,
    min: lo.map((value) => +value.toFixed(4)),
    max: hi.map((value) => +value.toFixed(4)),
  });
  chunks.push(positionBytes, indexBytes);
  byteOffset += positionBytes.length + indexBytes.length;
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "omiglass-frame.bin"), Buffer.concat(chunks));
fs.writeFileSync(
  path.join(outDir, "omiglass-frame.json"),
  `${JSON.stringify({ source: "omiGlass assembled preview (mm)", scale: SCALE, parts }, null, 2)}\n`,
);
for (const part of parts) console.log(part.name, part.indexCount / 3, "tris", part.min, part.max);
console.log("bytes", byteOffset);
