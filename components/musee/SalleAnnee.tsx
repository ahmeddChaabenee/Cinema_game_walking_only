'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { couleurEre, type Annee, type Forme } from '@/lib/annees';
import Joueur, { type Spawn } from './Joueur';
import { AmbianceGalerie, type Qualite } from './Rendu';
import { repete, texMarbre, texPlatre, textureBandeau, textureLettrage, texturePanneau, texturePortail } from './textures';

/* ------------------------------------------------------------------
   Salle d'une année : une rotonde en marbre et pierre, coiffée d'une
   coupole à oculus. Chaque évènement est une œuvre sous vitrine, sur
   un socle, éclairée par un projecteur, avec son cartel au mur.
   Trois portails : derrière = retour au couloir,
   à gauche = année précédente, à droite = année suivante.
------------------------------------------------------------------- */

const RAYON = 7;
const H_MUR = 6;
const R_SOCLE = 3.2;
const R_CARTEL = 6.9;
const R_PORTAIL = 6.45;
const R_COLONNE = 6.5;

export const SPAWN_SALLE: Spawn = { x: 0, z: 3, yaw: 0 };

export type Sortie = 'couloir' | 'precedente' | 'suivante';

const angleExpo = (k: number, n: number) => (k - (n - 1) / 2) * 0.8;
const posExpo = (k: number, n: number, r: number) => {
  const t = angleExpo(k, n);
  return [Math.sin(t) * r, -Math.cos(t) * r] as const;
};
/** Position sur le cercle : angle 0 = face au visiteur à l'arrivée. */
const surCercle = (angle: number, r: number) => [Math.sin(angle) * r, -Math.cos(angle) * r] as const;

const PORTAILS: { sortie: Sortie; x: number; z: number }[] = [
  { sortie: 'couloir', x: 0, z: R_PORTAIL },
  { sortie: 'precedente', x: -R_PORTAIL, z: 0 },
  { sortie: 'suivante', x: R_PORTAIL, z: 0 },
];

/* Colonnes placées entre les cartels et les portails */
const ANGLES_COLONNES = [22.5, 67.5, 112.5, 157.5, -22.5, -67.5, -112.5, -157.5].map((d) => (d * Math.PI) / 180);

/* ---------- Matériaux nobles ---------- */
type Materiaux = ReturnType<typeof useMateriaux>;

function useMateriaux() {
  return useMemo(() => {
    const marbreSol = repete(texMarbre(), 7, 7);
    const platre = repete(texPlatre(), 10, 2);
    const platreDome = repete(texPlatre(), 8, 4);
    return {
      marbreSol,
      platre,
      platreDome,
      pierre: new THREE.MeshStandardMaterial({ color: '#e6e1d8', map: repete(texPlatre(), 1, 3), roughness: 0.7 }),
    };
  }, []);
}

/* ---------- Objet exposé ---------- */
function Geometrie({ forme }: { forme: Forme }) {
  switch (forme) {
    case 'sphere': return <sphereGeometry args={[0.2, 48, 24]} />;
    case 'tore': return <torusGeometry args={[0.17, 0.06, 24, 64]} />;
    case 'cube': return <boxGeometry args={[0.28, 0.28, 0.28]} />;
    case 'cone': return <coneGeometry args={[0.18, 0.38, 48]} />;
    case 'icosa': return <icosahedronGeometry args={[0.22, 0]} />;
    case 'noeud': return <torusKnotGeometry args={[0.14, 0.045, 160, 20]} />;
    case 'cylindre': return <cylinderGeometry args={[0.13, 0.13, 0.36, 48]} />;
    case 'octa': return <octahedronGeometry args={[0.23, 0]} />;
  }
}

function MateriauObjet({ ere }: { ere: Annee['ere'] }) {
  // Passé : bronze doré patiné. Futur : métal irisé.
  return ere === 'reel' ? (
    <meshPhysicalMaterial color="#c49a52" metalness={1} roughness={0.28} clearcoat={0.3} />
  ) : (
    <meshPhysicalMaterial color="#d9dee6" metalness={1} roughness={0.12} iridescence={1} iridescenceIOR={1.6} iridescenceThicknessRange={[200, 900]} />
  );
}

function Vitrine({ qualite }: { qualite: Qualite }) {
  const aretes = [-1, 1].flatMap((x) => [-1, 1].map((z) => [x * 0.33, z * 0.33] as const));
  return (
    <>
      {aretes.map(([x, z]) => (
        <mesh key={`${x}:${z}`} position={[x, 1.42, z]}>
          <boxGeometry args={[0.012, 0.8, 0.012]} />
          <meshStandardMaterial color="#9a9ca0" metalness={1} roughness={0.25} />
        </mesh>
      ))}
      <mesh position={[0, 1.825, 0]}>
        <boxGeometry args={[0.672, 0.012, 0.672]} />
        <meshStandardMaterial color="#9a9ca0" metalness={1} roughness={0.25} />
      </mesh>
      {/* verre : reflets de l'environnement + légère teinte (moins coûteux qu'une vraie transmission) */}
      <mesh position={[0, 1.42, 0]}>
        <boxGeometry args={[0.66, 0.8, 0.66]} />
        <meshPhysicalMaterial color="#e8f6ff" transparent opacity={qualite === 'haute' ? 0.14 : 0.1} roughness={0.02} metalness={0.1} clearcoat={1} clearcoatRoughness={0.02} envMapIntensity={2.5} depthWrite={false} />
      </mesh>
    </>
  );
}

function Oeuvre({ a, k, actif, qualite }: { a: Annee; k: number; actif: boolean; qualite: Qualite }) {
  const e = a.evenements[k];
  const n = a.evenements.length;
  const [sx, sz] = posExpo(k, n, R_SOCLE);
  const [cx, cz] = posExpo(k, n, R_CARTEL);
  const objet = useRef<THREE.Group>(null!);
  const spot = useRef<THREE.SpotLight>(null!);
  const cible = useRef<THREE.Object3D>(null!);
  const cartel = useMemo(() => texturePanneau(a, e), [a, e]);
  useEffect(() => () => cartel.dispose(), [cartel]);
  useEffect(() => {
    spot.current.target = cible.current;
  }, []);

  useFrame((_, dt) => {
    // plateau tournant lent, comme dans une vraie vitrine
    objet.current.rotation.y += dt * (actif ? 0.8 : 0.3);
    spot.current.intensity += ((actif ? 55 : 32) - spot.current.intensity) * Math.min(1, dt * 4);
  });

  return (
    <>
      <group position={[sx, 0, sz]} rotation={[0, -angleExpo(k, n), 0]}>
        {/* socle en marbre */}
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 1, 0.72]} />
          <meshStandardMaterial color="#efede8" roughness={0.6} />
        </mesh>
        {/* plateau noir sous la vitrine */}
        <mesh position={[0, 1.02, 0]} receiveShadow>
          <boxGeometry args={[0.7, 0.04, 0.7]} />
          <meshStandardMaterial color="#121214" roughness={0.4} metalness={0.3} />
        </mesh>
        <group ref={objet} position={[0, 1.36, 0]}>
          <mesh castShadow>
            <Geometrie forme={e.forme} />
            <MateriauObjet ere={a.ere} />
          </mesh>
        </group>
        <mesh position={[0, 1.06, 0]}>
          <cylinderGeometry args={[0.03, 0.05, 0.08, 16]} />
          <meshStandardMaterial color="#222" metalness={0.9} roughness={0.3} />
        </mesh>
        <Vitrine qualite={qualite} />
        <object3D ref={cible} position={[0, 1.3, 0]} />
      </group>
      {/* projecteur dédié */}
      <spotLight
        ref={spot}
        position={[sx * 0.55, H_MUR - 0.2, sz * 0.55]}
        angle={0.22}
        penumbra={0.65}
        intensity={32}
        distance={12}
        decay={1.5}
        color="#fff0dc"
      />
      {/* cartel au mur */}
      <group position={[cx, 1.75, cz]} rotation={[0, -angleExpo(k, n), 0]}>
        <mesh position={[0, 0, -0.015]}>
          <boxGeometry args={[2.14, 1.36, 0.03]} />
          <meshStandardMaterial color="#2b2926" roughness={0.6} />
        </mesh>
        <mesh>
          <planeGeometry args={[2.08, 1.3]} />
          <meshStandardMaterial map={cartel} roughness={0.85} emissive="#ffffff" emissiveMap={cartel} emissiveIntensity={actif ? 0.25 : 0.1} />
        </mesh>
      </group>
    </>
  );
}

/* ---------- Colonne ---------- */
function Colonne({ angle, m }: { angle: number; m: Materiaux }) {
  const [x, z] = surCercle(angle, R_COLONNE);
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow material={m.pierre}>
        <boxGeometry args={[0.72, 0.3, 0.72]} />
      </mesh>
      <mesh position={[0, H_MUR / 2, 0]} castShadow receiveShadow material={m.pierre}>
        <cylinderGeometry args={[0.24, 0.27, H_MUR - 0.6, 32]} />
      </mesh>
      <mesh position={[0, H_MUR - 0.15, 0]} castShadow material={m.pierre}>
        <boxGeometry args={[0.66, 0.3, 0.66]} />
      </mesh>
    </group>
  );
}

/* ---------- Portail (arche en laiton et voile lumineux) ---------- */
function Portail({ x, z, couleur, libelle }: { x: number; z: number; couleur: string; libelle: string }) {
  const voile = useRef<THREE.Mesh>(null!);
  const tex = useMemo(() => texturePortail(couleur), [couleur]);
  const texLibelle = useMemo(() => textureBandeau([{ texte: libelle, taille: 60, couleur: '#f2ede4' }], 768, 128), [libelle]);
  useEffect(() => () => { tex.dispose(); texLibelle.dispose(); }, [tex, texLibelle]);
  const rotY = Math.atan2(-x, -z); // face au centre

  useFrame((_, dt) => {
    voile.current.rotation.z -= dt * 0.8;
  });

  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <mesh position={[0, 1.45, 0]} castShadow>
        <torusGeometry args={[0.95, 0.06, 24, 96]} />
        <meshStandardMaterial color="#c9a961" metalness={1} roughness={0.25} />
      </mesh>
      <mesh ref={voile} position={[0, 1.45, -0.02]}>
        <circleGeometry args={[0.9, 64]} />
        <meshBasicMaterial map={tex} transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {/* pied */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.5, 0.5, 0.3]} />
        <meshStandardMaterial color="#1a1a1c" metalness={0.7} roughness={0.4} />
      </mesh>
      {/* signalétique */}
      <mesh position={[0, 2.75, 0]}>
        <planeGeometry args={[1.6, 0.27]} />
        <meshStandardMaterial map={texLibelle} roughness={0.6} emissive="#ffffff" emissiveMap={texLibelle} emissiveIntensity={0.35} />
      </mesh>
      <pointLight position={[0, 1.45, 0.4]} color={couleur} intensity={2} distance={3} />
    </group>
  );
}

/* ---------- Lettrage en laiton au-dessus de l'œuvre centrale ---------- */
function Lettrage({ a }: { a: Annee }) {
  const tex = useMemo(() => textureLettrage(a), [a]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position={[0, 4.35, -6.6]}>
      <planeGeometry args={[4.2, 1.2]} />
      <meshStandardMaterial alphaMap={tex} transparent color="#6b4f22" metalness={0.55} roughness={0.4} />
    </mesh>
  );
}

/* ---------- Poussière dans la lumière de l'oculus ---------- */
function Poussiere() {
  const ref = useRef<THREE.Points>(null!);
  const positions = useMemo(() => {
    let graine = 98765;
    const alea = () => {
      graine = (graine * 1664525 + 1013904223) % 4294967296;
      return graine / 4294967296;
    };
    const p = new Float32Array(120 * 3);
    for (let k = 0; k < 120; k++) {
      const r = Math.sqrt(alea()) * 1.6;
      const t = alea() * Math.PI * 2;
      p[k * 3] = Math.cos(t) * r;
      p[k * 3 + 1] = 0.3 + alea() * 8;
      p[k * 3 + 2] = Math.sin(t) * r;
    }
    return p;
  }, []);
  useFrame((_, dt) => {
    ref.current.rotation.y += dt * 0.02;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#fff6e8" size={0.01} transparent opacity={0.35} depthWrite={false} />
    </points>
  );
}

/* ---------- Logique : visée des œuvres et passage des portails ---------- */
function Capteurs({
  n,
  onFocus,
  onSortie,
  sorties,
}: {
  n: number;
  onFocus: (k: number | null) => void;
  onSortie: (s: Sortie) => void;
  sorties: Record<Sortie, boolean>;
}) {
  const { camera } = useThree();
  const dernier = useRef<number | null>(null);
  const parti = useRef(false);
  const d = useRef(new THREE.Vector3());

  useFrame(() => {
    if (parti.current) return;
    const p = camera.position;
    camera.getWorldDirection(d.current);
    d.current.y = 0;
    d.current.normalize();

    let meilleur: number | null = null;
    let meilleureDist = Infinity;
    for (let k = 0; k < n; k++) {
      const [sx, sz] = posExpo(k, n, R_SOCLE);
      const dx = sx - p.x;
      const dz = sz - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 3) continue;
      const alignement = (dx * d.current.x + dz * d.current.z) / dist;
      if (alignement < 0.6 && dist > 1.5) continue;
      if (dist < meilleureDist) {
        meilleureDist = dist;
        meilleur = k;
      }
    }
    if (meilleur !== dernier.current) {
      dernier.current = meilleur;
      onFocus(meilleur);
    }

    for (const portail of PORTAILS) {
      if (!sorties[portail.sortie]) continue;
      if (Math.hypot(portail.x - p.x, portail.z - p.z) < 0.85) {
        parti.current = true;
        onSortie(portail.sortie);
        return;
      }
    }
  });
  return null;
}

/* ---------- Scène ---------- */
export default function SalleAnnee({
  a,
  precedente,
  suivante,
  focus,
  onFocus,
  onSortie,
  actif,
  qualite,
}: {
  a: Annee;
  precedente: Annee | null;
  suivante: Annee | null;
  focus: number | null;
  onFocus: (k: number | null) => void;
  onSortie: (s: Sortie) => void;
  actif: boolean;
  qualite: Qualite;
}) {
  const m = useMateriaux();
  const n = a.evenements.length;
  const spawn = useMemo(() => ({ ...SPAWN_SALLE }), []);
  const sorties = useMemo(() => ({ couloir: true, precedente: !!precedente, suivante: !!suivante }), [precedente, suivante]);
  const soleil = useRef<THREE.SpotLight>(null!);
  const cibleSoleil = useRef<THREE.Object3D>(null!);
  useEffect(() => {
    soleil.current.target = cibleSoleil.current;
  }, []);

  const contrainte = useMemo(
    () => (p: THREE.Vector3) => {
      const r = Math.hypot(p.x, p.z);
      const max = RAYON - 0.9;
      if (r > max) {
        p.x *= max / r;
        p.z *= max / r;
      }
      // on ne traverse ni les socles ni les colonnes
      const obstacles: (readonly [number, number, number])[] = [];
      for (let k = 0; k < n; k++) {
        const [sx, sz] = posExpo(k, n, R_SOCLE);
        obstacles.push([sx, sz, 0.8]);
      }
      for (const ang of ANGLES_COLONNES) {
        const [x, z] = surCercle(ang, R_COLONNE);
        obstacles.push([x, z, 0.7]);
      }
      for (const [ox, oz, ray] of obstacles) {
        const dx = p.x - ox;
        const dz = p.z - oz;
        const dist = Math.hypot(dx, dz);
        if (dist < ray && dist > 0.0001) {
          p.x = ox + (dx / dist) * ray;
          p.z = oz + (dz / dist) * ray;
        }
      }
    },
    [n],
  );

  return (
    <>
      <color attach="background" args={['#0d0c0f']} />
      <fog attach="fog" args={['#0d0c0f', 14, 32]} />
      <AmbianceGalerie teinte={a.ere === 'reel' ? '#ffe2bf' : '#f3d6ff'} intensite={2} />
      <ambientLight intensity={0.06} />
      <hemisphereLight args={['#fff4e2', '#6b6153', 0.9]} />

      {/* Lumière zénithale de l'oculus */}
      <spotLight
        ref={soleil}
        position={[0, H_MUR + RAYON - 0.3, 0]}
        angle={0.3}
        penumbra={0.9}
        intensity={320}
        distance={30}
        decay={1.6}
        color="#fff7ea"
        castShadow={qualite === 'haute'}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <object3D ref={cibleSoleil} position={[0, 0, 0]} />
      {/* faisceau visible (rayon de lumière dans la poussière) */}
      <mesh position={[0, (H_MUR + RAYON) / 2, 0]}>
        <cylinderGeometry args={[0.9, 2.4, H_MUR + RAYON, 48, 1, true]} />
        <meshBasicMaterial color="#fff3df" transparent opacity={0.035} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
      <Poussiere />

      {/* Sol en marbre poli */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[RAYON, 96]} />
        <meshStandardMaterial map={m.marbreSol} color="#d8d4cd" roughness={0.18} metalness={0.05} envMapIntensity={1.4} />
      </mesh>
      {/* Rosace centrale en laiton */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
        <ringGeometry args={[1.15, 1.2, 96]} />
        <meshStandardMaterial color="#c9a961" metalness={1} roughness={0.3} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
        <ringGeometry args={[RAYON - 0.62, RAYON - 0.58, 128]} />
        <meshStandardMaterial color={couleurEre(a.ere)} metalness={1} roughness={0.35} />
      </mesh>

      {/* Mur enduit, plinthe, corniche */}
      <mesh position={[0, H_MUR / 2, 0]} receiveShadow>
        <cylinderGeometry args={[RAYON, RAYON, H_MUR, 96, 1, true]} />
        <meshStandardMaterial map={m.platre} roughness={0.95} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[RAYON - 0.02, RAYON - 0.02, 0.24, 96, 1, true]} />
        <meshStandardMaterial color="#2a2724" roughness={0.5} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, H_MUR - 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[RAYON - 0.1, 0.12, 12, 96]} />
        <meshStandardMaterial color="#e6e1d8" roughness={0.7} />
      </mesh>

      {/* Coupole + oculus */}
      <mesh position={[0, H_MUR, 0]}>
        <sphereGeometry args={[RAYON, 96, 48, 0, Math.PI * 2, 0.17, Math.PI / 2 - 0.17]} />
        <meshStandardMaterial map={m.platreDome} roughness={0.95} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, H_MUR + RAYON * Math.cos(0.17) - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[RAYON * Math.sin(0.17) + 0.05, 48]} />
        <meshBasicMaterial color="#fffaf0" />
      </mesh>

      {ANGLES_COLONNES.map((ang) => (
        <Colonne key={ang} angle={ang} m={m} />
      ))}

      <Lettrage a={a} />

      {a.evenements.map((e, k) => (
        <Oeuvre key={e.titre} a={a} k={k} actif={focus === k} qualite={qualite} />
      ))}

      <Portail x={0} z={R_PORTAIL} couleur="#ffd58a" libelle="⟲  Couloir du Temps" />
      {precedente && <Portail x={-R_PORTAIL} z={0} couleur={couleurEre(precedente.ere)} libelle={`◀  ${precedente.annee}`} />}
      {suivante && <Portail x={R_PORTAIL} z={0} couleur={couleurEre(suivante.ere)} libelle={`${suivante.annee}  ▶`} />}

      <Capteurs n={n} onFocus={onFocus} onSortie={onSortie} sorties={sorties} />
      <Joueur spawn={spawn} contrainte={contrainte} actif={actif} />
    </>
  );
}
