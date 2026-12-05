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

/** 眉梁导光条平滑解析采样：贴合真实前框上沿曲率与 9.2° 前倾平面，消除离散采样阶梯 */
function evalSmoothBrowPoint(x: number): [number, number, number] {
  const ax = Math.abs(x);
  const arch = Math.sin(Math.min(1, ax / 0.78) * (Math.PI * 0.5));
  const outerDrop = Math.max(0, (ax - 0.78) / 0.34);
  const y = 0.3365 + 0.0785 * arch * arch - 0.0175 * outerDrop * outerDrop;
  const z = 0.8024 + (y - 0.3365) * 0.1612;
  return [x, y, z];
}

/** 真实 CAD 前框 9.15mm 圆形镜头通孔圆心（r = 0.0815）与左侧对称传感窗锚点及前倾法向角 */
export const CAMERA_ANCHOR: readonly [number, number, number] = [-1.2695, 0.2225, 0.7885];
export const SENSOR_ANCHOR: readonly [number, number, number] = [1.2695, 0.2225, 0.7895];
export const FRONT_TILT_X = 0.1606;

/** 镜腿外壳（legR/legL）真实外侧面精确采样 [z, |x_outer|]，确保导光条全程外露不被遮挡 */
const TEMPLE_STRIP_Y = 0.182;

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

/** 眉梁导光条曲线；normalOffset 沿前框真实前倾法线 (0, -0.16, 0.987) 偏移，彻底杜绝穿模 */
export function createBrowCurve(normalOffset: number): THREE.CatmullRomCurve3 {
  const ny = -0.16 * normalOffset;
  const nz = 0.987 * normalOffset;
  const points: THREE.Vector3[] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i += 1) {
    const x = -1.1 + (2.2 * i) / steps;
    const [bx, by, bz] = evalSmoothBrowPoint(x);
    points.push(new THREE.Vector3(bx, by + ny, bz + nz));
  }
  return new THREE.CatmullRomCurve3(points);
}

/** 镜腿外侧导光槽曲线；outward 为相对真实外侧面向外的偏移 */
export function createTempleStripCurve(side: -1 | 1, outward: number): THREE.CatmullRomCurve3 {
  // 真实镜腿外侧面为平滑线性外扩平面（z=-0.04 处 1.464 → z=-1.30 处 1.5742）
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i += 1) {
    const t = i / 16;
    const z = -0.05 - 1.25 * t;
    const absX = 1.4645 + 0.1102 * t;
    points.push(new THREE.Vector3(side * (absX + outward), TEMPLE_STRIP_Y, z));
  }
  return new THREE.CatmullRomCurve3(points);
}
