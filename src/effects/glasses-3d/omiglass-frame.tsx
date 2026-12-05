import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type OmiGlassPartName =
  | "front"
  | "frameBack"
  | "legR"
  | "legL"
  | "coverR"
  | "coverL"
  | "earCoverR"
  | "earCoverL";

type PartManifest = {
  name: OmiGlassPartName;
  positionOffset: number;
  positionCount: number;
  indexOffset: number;
  indexCount: number;
  edgeOffset: number;
  edgeCount: number;
};

type FrameManifest = { parts: PartManifest[] };

export type OmiGlassFrameState = { explode: number; xray: number };

export type OmiGlassLoadedAsset = {
  meshes: Record<OmiGlassPartName, THREE.BufferGeometry>;
  edges: Record<OmiGlassPartName, THREE.BufferGeometry>;
};

const ASSET_BASE = `${import.meta.env.BASE_URL}models/omiglass`;
const CREASE_ANGLE = THREE.MathUtils.degToRad(32);

/** 拆解时 8 枚真实 CAD 结构件的分层爆炸位移（模型单位，乘以拆解进度） */
export const OMIGLASS_EXPLODE_OFFSETS: Record<OmiGlassPartName, [number, number, number]> = {
  front: [0, 0.05, 0.42],
  frameBack: [0, 0.015, 0.08],
  legR: [-0.36, 0.02, -0.06],
  legL: [0.36, 0.02, -0.06],
  coverR: [-0.68, 0.11, -0.1],
  coverL: [0.68, 0.11, -0.1],
  earCoverR: [-0.56, -0.15, -0.32],
  earCoverL: [0.56, -0.15, -0.32],
};

let framePromise: Promise<OmiGlassLoadedAsset> | null = null;

/** 读取由 scripts/build-omiglass-asset.mjs 从真实装配 STL 预处理出的 8 分件网格与特征棱线 */
export function loadOmiGlassFrame(): Promise<OmiGlassLoadedAsset> {
  if (!framePromise) {
    framePromise = Promise.all([
      fetch(`${ASSET_BASE}/omiglass-frame.json`).then((response) => response.json() as Promise<FrameManifest>),
      fetch(`${ASSET_BASE}/omiglass-frame.bin`).then((response) => response.arrayBuffer()),
    ]).then(([manifest, bin]) => {
      const meshes = {} as Record<OmiGlassPartName, THREE.BufferGeometry>;
      const edges = {} as Record<OmiGlassPartName, THREE.BufferGeometry>;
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
        meshes[part.name] = creased;

        const edgeGeo = new THREE.BufferGeometry();
        edgeGeo.setAttribute(
          "position",
          new THREE.BufferAttribute(new Float32Array(bin, part.edgeOffset, part.edgeCount), 3),
        );
        edgeGeo.computeBoundingSphere();
        edges[part.name] = edgeGeo;
      }
      return { meshes, edges };
    });
  }
  return framePromise;
}

export function useOmiGlassFrame(): OmiGlassLoadedAsset | null {
  const [asset, setAsset] = useState<OmiGlassLoadedAsset | null>(null);
  useEffect(() => {
    let alive = true;
    loadOmiGlassFrame()
      .then((loaded) => {
        if (alive) setAsset(loaded);
      })
      .catch((error) => console.error("omiGlass frame failed to load", error));
    return () => {
      alive = false;
    };
  }, []);
  return asset;
}

type OmiGlassFrameProps = {
  stateRef: { current: OmiGlassFrameState };
  bodyMaterial: THREE.Material;
  accentMaterial: THREE.Material;
  edgeMaterial?: THREE.Material;
  onLoaded?: () => void;
};

/** 真实 omiGlass 8 分件镜架与精密 CAD 特征棱线，按拆解进度同步分层展开 */
export function OmiGlassFrame({
  stateRef,
  bodyMaterial,
  accentMaterial,
  edgeMaterial,
  onLoaded,
}: OmiGlassFrameProps) {
  const asset = useOmiGlassFrame();
  const partRefs = useRef<Partial<Record<OmiGlassPartName, THREE.Group | null>>>({});

  useEffect(() => {
    if (asset) onLoaded?.();
  }, [asset, onLoaded]);

  const parts = useMemo(
    () =>
      (Object.keys(OMIGLASS_EXPLODE_OFFSETS) as OmiGlassPartName[]).map((name) => ({
        name,
        accent: name.startsWith("cover") || name.startsWith("earCover"),
      })),
    [],
  );

  useFrame(() => {
    const explode = stateRef.current.explode;
    for (const { name } of parts) {
      const group = partRefs.current[name];
      if (!group) continue;
      const offset = OMIGLASS_EXPLODE_OFFSETS[name];
      group.position.set(offset[0] * explode, offset[1] * explode, offset[2] * explode);
    }
  });

  if (!asset) return null;

  return (
    <group>
      {parts.map(({ name, accent }) => (
        <group
          key={name}
          ref={(group) => {
            partRefs.current[name] = group;
          }}
        >
          <mesh
            geometry={asset.meshes[name]}
            material={accent ? accentMaterial : bodyMaterial}
            renderOrder={6}
          />
          {edgeMaterial && (
            <lineSegments geometry={asset.edges[name]} material={edgeMaterial} renderOrder={8} />
          )}
        </group>
      ))}
    </group>
  );
}
