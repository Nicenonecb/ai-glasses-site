import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";

/**
 * 程序化生成工业级摄影棚软箱反射环境贴图 (PMREM)，无需外部 HDR 文件即可让金属、蓝宝石镜片与半透明外壳呈现细腻高光。
 */
export function StudioEnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color("#04060b");

    // 顶部主柔光箱（勾勒镜框上沿与镜片连续银白高光带）
    const topSoftbox = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 6.5),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.58, 1.82), side: THREE.DoubleSide }),
    );
    topSoftbox.position.set(0, 6.8, 2.6);
    topSoftbox.rotation.x = Math.PI / 2.15;
    envScene.add(topSoftbox);

    // 前上方柔和丝光灯带（温和勾勒眉梁轮廓，避免拉出刺眼白线）
    const heroSpecularStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 2.8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.55, 1.72, 2.05), side: THREE.DoubleSide }),
    );
    heroSpecularStrip.position.set(-0.8, 4.4, 6.2);
    heroSpecularStrip.lookAt(0, 0, 0);
    envScene.add(heroSpecularStrip);

    // 左侧冷调蓝宝石轮廓光带（呼应 OpenBear 官网蓝白极光）
    const leftRim = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 6.4),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.68, 0.96, 1.55), side: THREE.DoubleSide }),
    );
    leftRim.position.set(-7.2, 2.4, 3.8);
    leftRim.lookAt(0, 0, 0);
    envScene.add(leftRim);

    // 右后方铂金轮廓辅光带（凸显右镜腿内部芯片与钛金属铰链立体棱线）
    const rightKey = new THREE.Mesh(
      new THREE.PlaneGeometry(15, 5.8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.92, 1.04, 1.28), side: THREE.DoubleSide }),
    );
    rightKey.position.set(7.0, 3.2, -3.8);
    rightKey.lookAt(0, 0, 0);
    envScene.add(rightKey);

    // 前向微弱眼神反光板（让前置 OV2640 光学镀膜呈现深邃镜面感）
    const frontFill = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 4.2),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.48, 0.62, 0.92), side: THREE.DoubleSide }),
    );
    frontFill.position.set(-0.6, 1.1, 8.2);
    frontFill.lookAt(0, 0, 0);
    envScene.add(frontFill);

    // 底部暗蓝漫反射地面环
    const floorBounce = new THREE.Mesh(
      new THREE.RingGeometry(2.5, 11, 48),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.15, 0.28), side: THREE.DoubleSide }),
    );
    floorBounce.position.set(0, -5.5, 0);
    floorBounce.rotation.x = -Math.PI / 2;
    envScene.add(floorBounce);

    const renderTarget = pmrem.fromScene(envScene, 0.08);
    const prevEnv = scene.environment;
    scene.environment = renderTarget.texture;

    envScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        (obj.material as THREE.Material).dispose();
      }
    });
    pmrem.dispose();

    return () => {
      scene.environment = prevEnv;
      renderTarget.dispose();
    };
  }, [gl, scene]);

  return null;
}

/**
 * 生成带沉金焊盘、微走线与激光丝印的高清黑色哑光 PCB 纹理。
 */
export function createPcbTexture(label: string, sublabel: string, padCount = 7): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  // 哑光黑阻焊层基底
  const bg = ctx.createLinearGradient(0, 0, 512, 256);
  bg.addColorStop(0, "#0b0e14");
  bg.addColorStop(0.5, "#111622");
  bg.addColorStop(1, "#080a0f");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  // 暗铜内层微走线
  ctx.strokeStyle = "rgba(143, 185, 255, 0.16)";
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 9; i += 1) {
    const y = 34 + i * 23;
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(140 + (i % 3) * 34, y);
    ctx.lineTo(176 + (i % 3) * 34, y + (i % 2 === 0 ? 14 : -14));
    ctx.lineTo(484, y + (i % 2 === 0 ? 14 : -14));
    ctx.stroke();
  }

  // 上下边缘 ENIG 沉金邮票孔焊盘
  const step = 440 / Math.max(1, padCount - 1);
  for (let i = 0; i < padCount; i += 1) {
    const x = 36 + i * step;
    const gold = ctx.createLinearGradient(x - 12, 0, x + 12, 22);
    gold.addColorStop(0, "#f6d365");
    gold.addColorStop(0.5, "#d4af37");
    gold.addColorStop(1, "#9a7b2c");
    ctx.fillStyle = gold;
    ctx.fillRect(x - 11, 2, 22, 16);
    ctx.fillRect(x - 11, 238, 22, 16);

    // 过孔环
    ctx.beginPath();
    ctx.arc(x, 28, 4, 0, Math.PI * 2);
    ctx.arc(x, 228, 4, 0, Math.PI * 2);
    ctx.fillStyle = "#e5c158";
    ctx.fill();
  }

  // 精密丝印文字框
  ctx.strokeStyle = "rgba(226, 232, 240, 0.24)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(56, 52, 236, 152);

  ctx.fillStyle = "rgba(248, 250, 252, 0.9)";
  ctx.font = "700 28px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(label, 74, 118);

  ctx.fillStyle = "rgba(143, 185, 255, 0.78)";
  ctx.font = "500 17px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(sublabel, 74, 152);

  ctx.fillStyle = "rgba(148, 163, 184, 0.55)";
  ctx.font = "500 13px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("Be You Eyes · REV 2.4 OPEN-HW", 74, 182);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 生成银灰铝塑膜软包锂电芯纹理（含极耳胶带与工业铭牌参数）。
 */
export function createBatteryTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  const metal = ctx.createLinearGradient(0, 0, 512, 256);
  metal.addColorStop(0, "#cfd6e3");
  metal.addColorStop(0.45, "#9aa5b8");
  metal.addColorStop(0.82, "#b8c2d4");
  metal.addColorStop(1, "#7c879b");
  ctx.fillStyle = metal;
  ctx.fillRect(0, 0, 512, 256);

  // 拉丝微纹理
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 1;
  for (let y = 4; y < 256; y += 5) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // 头部琥珀色 Kapton 绝缘高温胶带
  ctx.fillStyle = "rgba(217, 119, 6, 0.72)";
  ctx.fillRect(0, 0, 68, 256);
  ctx.fillStyle = "rgba(251, 191, 36, 0.35)";
  ctx.fillRect(58, 0, 10, 256);

  // 激光蚀刻电芯参数
  ctx.fillStyle = "#111827";
  ctx.font = "700 28px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("Be You Eyes Li-Po 3.7V", 98, 108);
  ctx.fillStyle = "rgba(17, 24, 39, 0.72)";
  ctx.font = "600 17px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText("COUNTERWEIGHT CELL · 1.85Wh", 98, 144);
  ctx.fillText("CE · UN38.3 · OPEN HARDWARE", 98, 174);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * 生成右镜片内侧微蚀刻光学 HUD 准星纹理。
 */
export function createLensHudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 320);

  const cx = 256;
  const cy = 160;

  ctx.strokeStyle = "rgba(165, 198, 255, 0.55)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 66, -0.55, 0.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 66, Math.PI - 0.55, Math.PI + 0.55);
  ctx.stroke();

  // 四角微准星
  const s = 34;
  const l = 10;
  ctx.strokeStyle = "rgba(224, 238, 255, 0.72)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(cx - s, cy - s + l);
  ctx.lineTo(cx - s, cy - s);
  ctx.lineTo(cx - s + l, cy - s);
  ctx.moveTo(cx + s - l, cy - s);
  ctx.lineTo(cx + s, cy - s);
  ctx.lineTo(cx + s, cy - s + l);
  ctx.moveTo(cx - s, cy + s - l);
  ctx.lineTo(cx - s, cy + s);
  ctx.lineTo(cx - s + l, cy + s);
  ctx.moveTo(cx + s - l, cy + s);
  ctx.lineTo(cx + s, cy + s);
  ctx.lineTo(cx + s, cy + s - l);
  ctx.stroke();

  ctx.fillStyle = "rgba(191, 219, 254, 0.78)";
  ctx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.fillText("NAV · 2.4M CLEAR", cx, cy + 94);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
