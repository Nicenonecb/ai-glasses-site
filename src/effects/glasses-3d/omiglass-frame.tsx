import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type OmiGlassPartName = "front" | "frameBack" | "legR" | "legL" | "coverR" | "coverL";

type PartManifest = {
  name: OmiGlassPartName;
  positionOffset: number;
  positionCount: number;
  indexOffset: number;
  indexCount: number;
};

type FrameManifest = { parts: PartManifest[] };

export type OmiGlassFrameState = { explode: number; xray: number };

const ASSET_BASE = `${import.meta.env.BASE_URL}models/omiglass`;
const CREASE_ANGLE = THREE.MathUtils.degToRad(32);

/** 拆解时各真实结构件的位移方向（模型单位，乘以拆解进度） */
export const OMIGLASS_EXPLODE_OFFSETS: Record<OmiGlassPartName, [number, number, number]> = {
  front: [0, 0.06, 0.4],
  frameBack: [0, 0.02, 0.12],
  legR: [-0.42, 0, -0.08],
  legL: [0.42, 0, -0.08],
  coverR: [-0.82, 0.12, -0.12],
  coverL: [0.82, 0.12, -0.12],
};

let framePromise: Promise<Record<OmiGlassPartName, THREE.BufferGeometry>> | null = null;

/** 读取由 scripts/build-omiglass-asset.mjs 从真实装配 STL 预处理出的分件网格（模块级缓存，只加载一次） */
export function loadOmiGlassFrame(): Promise<Record<OmiGlassPartName, THREE.BufferGeometry>> {
  if (!framePromise) {
    framePromise = Promise.all([
      fetch(`${ASSET_BASE}/omiglass-frame.json`).then((response) => response.json() as Promise<FrameManifest>),
      fetch(`${ASSET_BASE}/omiglass-frame.bin`).then((response) => response.arrayBuffer()),
    ]).then(([manifest, bin]) => {
      const result = {} as Record<OmiGlassPartName, THREE.BufferGeometry>;
      for (const part of manifest.parts) {
        const indexed = new THREE.BufferGeometry();
        indexed.setAttribute(
          "position",
          new THREE.BufferAttribute(new Float32Array(bin, part.positionOffset, part.positionCount), 3),
        );
        indexed.setIndex(new THREE.BufferAttribute(new Uint32Array(bin, part.indexOffset, part.indexCount), 1));
        const creased = toCreasedNormals(indexed, CREASE_ANGLE);
        indexed.dispose();
        creased.computeBoundingBox();
        creased.computeBoundingSphere();
        result[part.name] = creased;
      }
      return result;
    });
  }
  return framePromise;
}

export function useOmiGlassFrame(): Record<OmiGlassPartName, THREE.BufferGeometry> | null {
  const [geometries, setGeometries] = useState<Record<OmiGlassPartName, THREE.BufferGeometry> | null>(null);
  useEffect(() => {
    let alive = true;
    loadOmiGlassFrame()
      .then((loaded) => {
        if (alive) setGeometries(loaded);
      })
      .catch((error) => console.error("omiGlass frame failed to load", error));
    return () => {
      alive = false;
    };
  }, []);
  return geometries;
}

type OmiGlassFrameProps = {
  stateRef: { current: OmiGlassFrameState };
  bodyMaterial: THREE.Material;
  accentMaterial: THREE.Material;
  onLoaded?: () => void;
};

/** 真实 omiGlass 镜架：前框、后壳、双镜腿与外盖板，按拆解进度沿各自方向平移 */
export function OmiGlassFrame({ stateRef, bodyMaterial, accentMaterial, onLoaded }: OmiGlassFrameProps) {
  const geometries = useOmiGlassFrame();
  const partRefs = useRef<Partial<Record<OmiGlassPartName, THREE.Mesh | null>>>({});

  useEffect(() => {
    if (geometries) onLoaded?.();
  }, [geometries, onLoaded]);

  const parts = useMemo(
    () =>
      (Object.keys(OMIGLASS_EXPLODE_OFFSETS) as OmiGlassPartName[]).map((name) => ({
        name,
        accent: name.startsWith("cover"),
      })),
    [],
  );

  useFrame(() => {
    const explode = stateRef.current.explode;
    for (const { name } of parts) {
      const mesh = partRefs.current[name];
      if (!mesh) continue;
      const offset = OMIGLASS_EXPLODE_OFFSETS[name];
      mesh.position.set(offset[0] * explode, offset[1] * explode, offset[2] * explode);
    }
  });

  if (!geometries) return null;

  return (
    <group>
      {parts.map(({ name, accent }) => (
        <mesh
          key={name}
          ref={(mesh) => {
            partRefs.current[name] = mesh;
          }}
          geometry={geometries[name]}
          material={accent ? accentMaterial : bodyMaterial}
          renderOrder={6}
        />
      ))}
    </group>
  );
}
