'use client';
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import type * as THREE from 'three';

/* ------------------------------------------------------------------
   Briques de rendu « réaliste » partagées par le couloir et les salles.
   qualite = 'haute' : reflets au sol, ombres, bloom, tone mapping filmique…
   qualite = 'basse' : rendu simple pour les machines modestes.
   (L'occlusion ambiante N8AO a été testée : trop coûteuse, ~4× moins d'images/s.)
------------------------------------------------------------------- */

export type Qualite = 'haute' | 'basse';

/** Post-traitement léger : halo des sources lumineuses, tone mapping filmique, grain, vignette. */
export function Effets({ qualite }: { qualite: Qualite }) {
  if (qualite !== 'haute') return null;
  return (
    <EffectComposer multisampling={2}>
      <Bloom mipmapBlur luminanceThreshold={0.95} luminanceSmoothing={0.2} intensity={0.55} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <Noise opacity={0.02} premultiply />
      <Vignette offset={0.32} darkness={0.55} />
    </EffectComposer>
  );
}

/**
 * Éclairage d'ambiance par « image d'environnement » construite en direct
 * (des panneaux lumineux virtuels) : donne des reflets crédibles au métal, au verre
 * et au sol, sans télécharger d'HDRI.
 */
export function AmbianceGalerie({ teinte = '#ffe2bf', intensite = 1 }: { teinte?: string; intensite?: number }) {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={0.55 * intensite}>
      <color attach="background" args={['#0d0c0f']} />
      {[-6, -2, 2, 6].map((z) => (
        <Lightformer key={z} form="rect" intensity={2.2} color="#fff4e6" position={[0, 5, z]} rotation-x={Math.PI / 2} scale={[1.2, 3, 1]} />
      ))}
      <Lightformer form="rect" intensity={0.6} color={teinte} position={[-8, 2, 0]} rotation-y={Math.PI / 2} scale={[20, 3, 1]} />
      <Lightformer form="rect" intensity={0.6} color={teinte} position={[8, 2, 0]} rotation-y={-Math.PI / 2} scale={[20, 3, 1]} />
      <Lightformer form="circle" intensity={1.5} color="#ffffff" position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={4} />
    </Environment>
  );
}

/** Sol poli : vrai reflet en qualité haute, simple matériau brillant sinon. */
export function SolPoli({
  qualite,
  map,
  roughnessMap,
  couleur = '#ffffff',
  miroir = 0.6,
}: {
  qualite: Qualite;
  map: THREE.Texture;
  roughnessMap?: THREE.Texture;
  couleur?: string;
  miroir?: number;
}) {
  if (qualite === 'haute') {
    return (
      <MeshReflectorMaterial
        map={map}
        roughnessMap={roughnessMap}
        color={couleur}
        resolution={256}
        blur={[300, 90]}
        mixBlur={1}
        mixStrength={miroir * 2.2}
        mixContrast={1}
        mirror={miroir}
        depthScale={1}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.3}
        roughness={0.55}
        metalness={0.1}
      />
    );
  }
  return <meshStandardMaterial map={map} roughnessMap={roughnessMap} color={couleur} roughness={0.35} metalness={0.1} />;
}
