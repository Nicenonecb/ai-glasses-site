import * as THREE from "three";

/**
 * 真实 omiGlass 前框/镜腿表面锚点（对 omiglass-frame 网格离线射线采样所得，模型空间单位）。
 * 用于把导光条、镜头模组、镜片精确贴合到真实 CAD 曲面上。
 */

/** 右眼（x<0）镜片开口中心与 47 点内轮廓（xy，逆时针） */
export const LENS_CENTER: readonly [number, number] = [-0.698, -0.009];
export const LENS_PLANE_Z = 0.712;
const RIGHT_LENS_LOOP: ReadonlyArray<readonly [number, number]> = [
  [-1.109, -0.061], [-1.086, -0.112], [-1.06, -0.158], [-1.034, -0.199], [-1.002, -0.242],
  [-0.968, -0.278], [-0.929, -0.309], [-0.887, -0.334], [-0.841, -0.353], [-0.795, -0.366],
  [-0.746, -0.372], [-0.716, -0.374], [-0.694, -0.375], [-0.646, -0.375], [-0.6, -0.372],
  [-0.545, -0.365], [-0.496, -0.354], [-0.445, -0.335], [-0.398, -0.308], [-0.353, -0.272],
  [-0.314, -0.229], [-0.282, -0.179], [-0.258, -0.122], [-0.243, -0.068], [-0.231, -0.008],
  [-0.224, 0.055], [-0.225, 0.119], [-0.233, 0.184], [-0.313, 0.286], [-0.379, 0.309],
  [-0.438, 0.326], [-0.495, 0.339], [-0.548, 0.347], [-0.598, 0.353], [-0.649, 0.357],
  [-0.7, 0.358], [-0.747, 0.356], [-0.795, 0.353], [-0.847, 0.347], [-0.898, 0.338],
  [-0.954, 0.325], [-1.015, 0.308], [-1.081, 0.284], [-1.171, 0.188], [-1.162, 0.116],
  [-1.148, 0.053], [-1.13, -0.007],
];

/** 眉梁导光条：前框上缘下 0.048 处的前表面 [x, y, z]（右半，左半镜像） */
const BROW_SAMPLES: ReadonlyArray<readonly [number, number, number]> = [
  [-1.16, 0.3792, 0.8093], [-1.12, 0.3842, 0.8101], [-1.04, 0.3923, 0.8114], [-0.96, 0.3982, 0.8123],
  [-0.88, 0.4021, 0.813], [-0.8, 0.4039, 0.8132], [-0.72, 0.4036, 0.8132], [-0.64, 0.4012, 0.8128],
  [-0.56, 0.3967, 0.8121], [-0.48, 0.3901, 0.811], [-0.4, 0.3815, 0.8096], [-0.32, 0.3706, 0.8079],
  [-0.24, 0.3577, 0.8058], [-0.16, 0.3425, 0.8033], [-0.08, 0.3289, 0.8011], [0, 0.3244, 0.8004],
];

/** 右前桩头镜头窗（前框外上角实体块中心）与左侧对称传感窗 */
export const CAMERA_ANCHOR: readonly [number, number, number] = [-1.29, 0.362, 0.8075];
export const SENSOR_ANCHOR: readonly [number, number, number] = [1.29, 0.362, 0.8075];

/** 镜腿外侧平面：|x_outer|(z) ≈ 1.4578 - 0.095 z，中线 y≈0.178 */
const TEMPLE_STRIP_Y = 0.178;
function templeOuterX(z: number): number {
  return 1.4578 - 0.095 * z;
}

export function createLensGeometry(side: -1 | 1, grow = 0.014, bulge = 0.01): THREE.BufferGeometry {
  const [cx, cy] = LENS_CENTER;
  const mirror = side < 0 ? 1 : -1;
  const positions: number[] = [cx * mirror, cy, LENS_PLANE_Z + bulge];
  const uvs: number[] = [0.5, 0.5];
  for (const [x, y] of RIGHT_LENS_LOOP) {
    const dx = x - cx;
    const dy = y - cy;
    const k = 1 + grow / (Math.hypot(dx, dy) || 1);
    positions.push((cx + dx * k) * mirror, cy + dy * k, LENS_PLANE_Z);
    uvs.push(0.5 + dx * 1.1 * mirror, 0.5 + dy * 1.4);
  }
  const count = RIGHT_LENS_LOOP.length;
  const indices: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const a = 1 + i;
    const b = 1 + ((i + 1) % count);
    if (side < 0) indices.push(0, a, b);
    else indices.push(0, b, a);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** 眉梁导光条曲线；zOffset 为相对前表面的 +z 偏移 */
export function createBrowCurve(zOffset: number): THREE.CatmullRomCurve3 {
  const right = BROW_SAMPLES.map(([x, y, z]) => new THREE.Vector3(x, y, z + zOffset));
  const left = BROW_SAMPLES.slice(0, -1)
    .reverse()
    .map(([x, y, z]) => new THREE.Vector3(-x, y, z + zOffset));
  return new THREE.CatmullRomCurve3([...right, ...left]);
}

/** 镜腿外侧导光槽曲线；outward 为相对外侧平面向外的偏移（负值即嵌入） */
export function createTempleStripCurve(side: -1 | 1, outward: number): THREE.CatmullRomCurve3 {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i += 1) {
    const z = -0.07 - (1.08 * i) / 12;
    points.push(new THREE.Vector3(side * (templeOuterX(z) + outward), TEMPLE_STRIP_Y, z));
  }
  return new THREE.CatmullRomCurve3(points);
}
