import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

const BASE_STRENGTH = 0.15;
const BOOST_STRENGTH = 0.22;
const THRESHOLD = 1.18;

/** 仅让 HDR 自发光（光带、光刃、镜头环）溢出柔和泛光，机身保持在阈值以下 */
export function BloomComposer({ boostRef }: { boostRef: { current: number } }) {
  const { gl, scene, camera, size } = useThree();

  const { composer, bloom } = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const effectComposer = new EffectComposer(gl, target);
    effectComposer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), BASE_STRENGTH, 0.34, THRESHOLD);
    effectComposer.addPass(bloomPass);
    effectComposer.addPass(new OutputPass());
    return { composer: effectComposer, bloom: bloomPass };
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setPixelRatio(gl.getPixelRatio());
    composer.setSize(size.width, size.height);
  }, [composer, gl, size.width, size.height]);

  useEffect(() => () => composer.dispose(), [composer]);

  useFrame((_, delta) => {
    bloom.strength = BASE_STRENGTH + boostRef.current * BOOST_STRENGTH;
    composer.render(delta);
  }, 1);

  return null;
}
