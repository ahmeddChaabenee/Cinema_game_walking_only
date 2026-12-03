'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ANNEES, ANNEE_PRESENT, couleurEre, type Annee } from '@/lib/annees';
import Joueur, { type Spawn } from './Joueur';
import { AmbianceGalerie, SolPoli, type Qualite } from './Rendu';
import { repete, texBeton, texBois, texHalo, texSol, texSolRugosite, textureBandeau, textureEcranAnnee } from './textures';

/* ------------------------------------------------------------------
   Le Couloir du Temps : une galerie de musée en béton brut,
   sol en pierre polie, un écran par année.
   Avancer dans le couloir = avancer dans le temps.
------------------------------------------------------------------- */

const N = ANNEES.length;
const DZ = 1.7; // écart entre deux années (alternées gauche / droite)
const Z0 = -2; // position de la première année
export const DEMI_LARGEUR = 4;
const HAUTEUR = 4.2;
const zAnnee = (i: number) => Z0 - i * DZ;
const coteAnnee = (i: number) => (i % 2 === 0 ? -1 : 1);
const Z_FIN = zAnnee(N - 1) - 4;
const Z_DEBUT = 6.5;
const LONGUEUR = Z_DEBUT - Z_FIN;
const Z_MILIEU = (Z_DEBUT + Z_FIN) / 2;
const I_PRESENT = ANNEES.findIndex((a) => a.annee === ANNEE_PRESENT);
const Z_PRESENT = (zAnnee(I_PRESENT) + zAnnee(I_PRESENT + 1)) / 2;

/* Bancs au centre du couloir (on ne peut pas les traverser) */
const BANCS = [6, 16, 26, 34].map((i) => zAnnee(i) - DZ / 2);
const BANC_DX = 1.1;
const BANC_DZ = 0.32;

export const SPAWN_HALL: Spawn = { x: 0, z: 4.5, yaw: 0 };

/** Position du visiteur devant l'écran de l'année i, tourné vers lui. */
export function spawnDevantAnnee(i: number): Spawn {
  const s = coteAnnee(i);
  return { x: s * (DEMI_LARGEUR - 2.3), z: zAnnee(i), yaw: (-s * Math.PI) / 2 };
}

const contrainteHall = (p: THREE.Vector3) => {
  p.x = THREE.MathUtils.clamp(p.x, -(DEMI_LARGEUR - 0.6), DEMI_LARGEUR - 0.6);
  p.z = THREE.MathUtils.clamp(p.z, Z_FIN + 0.8, Z_DEBUT - 0.8);
  for (const zb of BANCS) {
    const mx = BANC_DX + 0.35;
    const mz = BANC_DZ + 0.35;
    const dx = p.x;
    const dz = p.z - zb;
    if (Math.abs(dx) < mx && Math.abs(dz) < mz) {
      // sortir par le côté le plus proche
      if (mx - Math.abs(dx) < mz - Math.abs(dz)) p.x = Math.sign(dx || 1) * mx;
      else p.z = zb + Math.sign(dz || 1) * mz;
    }
  }
};

/* ---------- Matériaux partagés ---------- */
function useMateriaux() {
  return useMemo(() => {
    const beton = repete(texBeton(), LONGUEUR / 3.4, 1);
    const betonFond = repete(texBeton(), (DEMI_LARGEUR * 2) / 3.4, 1);
    const sol = repete(texSol(), (DEMI_LARGEUR * 2) / 4, LONGUEUR / 4);
    const solR = repete(texSolRugosite(), (DEMI_LARGEUR * 2) / 4, LONGUEUR / 4);
    const bois = repete(texBois(), 1, 1);
    return { beton, betonFond, sol, solR, bois, halo: texHalo() };
  }, []);
}

/* ---------- Un écran d'année : vrai moniteur mural éclairé par un projecteur ---------- */
function Ecran({ a, i, actif, visite, halo }: { a: Annee; i: number; actif: boolean; visite: boolean; halo: THREE.Texture }) {
  const groupe = useRef<THREE.Group>(null!);
  const dalle = useRef<THREE.MeshStandardMaterial>(null!);
  const lavage = useRef<THREE.MeshBasicMaterial>(null!);
  const texture = useMemo(() => textureEcranAnnee(a), [a]);
  const s = coteAnnee(i);
  const z = zAnnee(i);

  useFrame((_, dt) => {
    const k = Math.min(1, dt * 6);
    const echelle = groupe.current.scale.x + ((actif ? 1.04 : 1) - groupe.current.scale.x) * k;
    groupe.current.scale.setScalar(echelle);
    dalle.current.emissiveIntensity += ((actif ? 1.35 : 0.9) - dalle.current.emissiveIntensity) * k;
    lavage.current.opacity += ((actif ? 0.32 : 0.16) - lavage.current.opacity) * k;
  });

  return (
    <group position={[s * DEMI_LARGEUR, 0, z]} rotation={[0, s === -1 ? Math.PI / 2 : -Math.PI / 2, 0]}>
      {/* lumière du projecteur sur le béton */}
      <mesh position={[0, 2.3, 0.012]}>
        <planeGeometry args={[4.2, 3.6]} />
        <meshBasicMaterial ref={lavage} map={halo} transparent opacity={0.16} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {/* projecteur sur rail au plafond */}
      <mesh position={[0, HAUTEUR - 0.25, 0.9]} rotation={[-0.7, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.09, 0.28, 20]} />
        <meshStandardMaterial color="#1a1a1c" metalness={0.8} roughness={0.35} />
      </mesh>
      <group ref={groupe} position={[0, 2.15, 0.06]}>
        {/* boîtier */}
        <mesh castShadow>
          <boxGeometry args={[2.78, 1.62, 0.07]} />
          <meshStandardMaterial color="#111113" metalness={0.6} roughness={0.35} />
        </mesh>
        {/* dalle (image émise + vitre brillante) */}
        <mesh position={[0, 0, 0.036]}>
          <planeGeometry args={[2.7, 1.52]} />
          <meshStandardMaterial ref={dalle} color="#000000" emissive="#ffffff" emissiveMap={texture} emissiveIntensity={0.9} roughness={0.12} metalness={0} />
        </mesh>
      </group>
      {/* plaque laiton sous l'écran */}
      <mesh position={[0, 1.05, 0.03]}>
        <boxGeometry args={[0.5, 0.12, 0.02]} />
        <meshStandardMaterial color={visite ? '#d8b45a' : couleurEre(a.ere)} metalness={0.9} roughness={0.3} emissive={visite ? '#5a4310' : '#000000'} />
      </mesh>
      {/* flaque de lumière au sol devant l'écran */}
      <mesh position={[0, 0.006, 1.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.6, 2.6]} />
        <meshBasicMaterial map={halo} transparent opacity={actif ? 0.22 : 0.08} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

/* ---------- Bannière textile suspendue ---------- */
function Banniere({ z, lignes, largeur = 6.4, y = 3.35, face = 1 }: { z: number; lignes: Parameters<typeof textureBandeau>[0]; largeur?: number; y?: number; face?: 1 | -1 }) {
  const texture = useMemo(() => textureBandeau(lignes), [lignes]);
  const h = largeur / 6;
  return (
    <group position={[0, y, z]} rotation={[0, face === 1 ? 0 : Math.PI, 0]}>
      <mesh castShadow>
        <planeGeometry args={[largeur, h]} />
        <meshStandardMaterial map={texture} roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      {/* tringle + câbles */}
      <mesh position={[0, h / 2 + 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.015, 0.015, largeur + 0.1, 8]} />
        <meshStandardMaterial color="#888" metalness={1} roughness={0.3} />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (largeur / 2 - 0.2), h / 2 + (HAUTEUR - y - h / 2) / 2, 0]}>
          <cylinderGeometry args={[0.004, 0.004, HAUTEUR - y - h / 2, 4]} />
          <meshStandardMaterial color="#999" metalness={1} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

const LIGNES_ENTREE = [
  { texte: 'LE COULOIR DU TEMPS', taille: 84, couleur: '#f2ede4' },
  { texte: "Musée des réussites de l'Humanité  ·  2006 → 2046", taille: 40, couleur: '#c9a961' },
];
const LIGNES_PRESENT = [
  { texte: `VOUS QUITTEZ ${ANNEE_PRESENT}`, taille: 80, couleur: '#f2ede4' },
  { texte: 'Au-delà : le futur aperçu lors de votre voyage', taille: 40, couleur: '#e58bb5' },
];
const LIGNES_RETOUR = [{ texte: `◀  LE PASSÉ  ·  souvenirs réels jusqu'en ${ANNEE_PRESENT}`, taille: 56, couleur: '#9fd8ea' }];
const LIGNES_FIN = [
  { texte: '… ET LA SUITE ?', taille: 100, couleur: '#f2ede4' },
  { texte: "Elle n'est pas encore écrite. C'est à vous de la construire.", taille: 44, couleur: '#c9a961' },
];

/* ---------- Banc de musée (chêne + acier) ---------- */
function Banc({ z, bois }: { z: number; bois: THREE.Texture }) {
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[BANC_DX * 2, 0.07, BANC_DZ * 2]} />
        <meshStandardMaterial map={bois} roughness={0.55} />
      </mesh>
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (BANC_DX - 0.15), 0.21, 0]} castShadow>
          <boxGeometry args={[0.05, 0.42, BANC_DZ * 2 - 0.08]} />
          <meshStandardMaterial color="#1b1b1d" metalness={0.85} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- Détection de l'écran regardé ---------- */
function Visee({ onFocus }: { onFocus: (i: number | null) => void }) {
  const { camera } = useThree();
  const dernier = useRef<number | null>(null);
  const d = useRef(new THREE.Vector3());

  useFrame(() => {
    camera.getWorldDirection(d.current);
    d.current.y = 0;
    d.current.normalize();
    let meilleur: number | null = null;
    let meilleureDist = Infinity;
    for (let i = 0; i < N; i++) {
      const dx = coteAnnee(i) * DEMI_LARGEUR - camera.position.x;
      const dz = zAnnee(i) - camera.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 3.6) continue;
      const alignement = (dx * d.current.x + dz * d.current.z) / dist;
      if (alignement < 0.5 && dist > 1.9) continue;
      if (dist < meilleureDist) {
        meilleureDist = dist;
        meilleur = i;
      }
    }
    if (meilleur !== dernier.current) {
      dernier.current = meilleur;
      onFocus(meilleur);
    }
  });
  return null;
}

/* ---------- Scène ---------- */
export default function Hall({
  spawn,
  focus,
  visites,
  onFocus,
  actif,
  qualite,
}: {
  spawn: Spawn;
  focus: number | null;
  visites: number[];
  onFocus: (i: number | null) => void;
  actif: boolean;
  qualite: Qualite;
}) {
  const m = useMateriaux();
  const texFin = useMemo(() => textureBandeau(LIGNES_FIN), []);
  const poutres = useMemo(() => {
    const out: number[] = [];
    for (let z = Z_DEBUT - 1.7; z > Z_FIN; z -= 3.4) out.push(z);
    return out;
  }, []);
  const lampes = useMemo(() => {
    const out: number[] = [];
    for (let z = Z_DEBUT - 5; z > Z_FIN + 2; z -= 11) out.push(z);
    return out;
  }, []);

  const longueurPasse = Z_DEBUT - Z_PRESENT;
  const longueurFutur = Z_PRESENT - Z_FIN;

  return (
    <>
      <color attach="background" args={['#0b0a0c']} />
      <fog attach="fog" args={['#0b0a0c', 18, 70]} />
      <AmbianceGalerie />
      <ambientLight intensity={0.08} />
      <hemisphereLight args={['#fff1de', '#2a2622', 0.25]} />
      {lampes.map((z) => (
        <pointLight key={z} position={[0, HAUTEUR - 0.4, z]} color="#ffdcb0" intensity={14} distance={16} decay={1.6} />
      ))}

      {/* Sol en pierre polie */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, Z_MILIEU]} receiveShadow>
        <planeGeometry args={[DEMI_LARGEUR * 2, LONGUEUR]} />
        <SolPoli qualite={qualite} map={m.sol} roughnessMap={m.solR} miroir={0.55} />
      </mesh>

      {/* Murs en béton banché */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * DEMI_LARGEUR, HAUTEUR / 2, Z_MILIEU]} rotation={[0, -s * (Math.PI / 2), 0]} receiveShadow>
          <planeGeometry args={[LONGUEUR, HAUTEUR]} />
          <meshStandardMaterial map={m.beton} roughness={0.92} />
        </mesh>
      ))}
      <mesh position={[0, HAUTEUR / 2, Z_DEBUT]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[DEMI_LARGEUR * 2, HAUTEUR]} />
        <meshStandardMaterial map={m.betonFond} roughness={0.92} />
      </mesh>
      <mesh position={[0, HAUTEUR / 2, Z_FIN]}>
        <planeGeometry args={[DEMI_LARGEUR * 2, HAUTEUR]} />
        <meshStandardMaterial map={m.betonFond} roughness={0.92} />
      </mesh>
      {/* Plinthes en acier noirci */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (DEMI_LARGEUR - 0.01), 0.06, Z_MILIEU]}>
          <boxGeometry args={[0.02, 0.12, LONGUEUR]} />
          <meshStandardMaterial color="#1c1b1d" metalness={0.7} roughness={0.4} />
        </mesh>
      ))}

      {/* Plafond sombre, poutres, luminaires linéaires */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, HAUTEUR, Z_MILIEU]}>
        <planeGeometry args={[DEMI_LARGEUR * 2, LONGUEUR]} />
        <meshStandardMaterial color="#141316" roughness={0.9} />
      </mesh>
      {poutres.map((z) => (
        <mesh key={z} position={[0, HAUTEUR - 0.15, z]}>
          <boxGeometry args={[DEMI_LARGEUR * 2, 0.3, 0.22]} />
          <meshStandardMaterial map={m.betonFond} roughness={0.9} />
        </mesh>
      ))}
      {[-1.4, 1.4].map((x) => (
        <group key={x}>
          <mesh position={[x, HAUTEUR - 0.33, Z_MILIEU]}>
            <boxGeometry args={[0.14, 0.05, LONGUEUR - 1]} />
            <meshStandardMaterial color="#1a1a1c" metalness={0.8} roughness={0.4} />
          </mesh>
          <mesh position={[x, HAUTEUR - 0.36, Z_MILIEU]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.08, LONGUEUR - 1]} />
            <meshStandardMaterial color="#000" emissive="#fff1dc" emissiveIntensity={2.2} />
          </mesh>
        </group>
      ))}

      {/* Ligne du temps : incrustation en laiton (passé) puis en acier rosé (futur) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, Z_DEBUT - longueurPasse / 2]}>
        <planeGeometry args={[0.06, longueurPasse]} />
        <meshStandardMaterial color="#c9a961" metalness={1} roughness={0.25} emissive="#3a2c10" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, Z_PRESENT - longueurFutur / 2]}>
        <planeGeometry args={[0.06, longueurFutur]} />
        <meshStandardMaterial color="#e6b3c8" metalness={1} roughness={0.2} emissive="#4a1530" />
      </mesh>

      {BANCS.map((z) => (
        <Banc key={z} z={z} bois={m.bois} />
      ))}

      <Banniere z={0.6} lignes={LIGNES_ENTREE} />
      <Banniere z={Z_PRESENT} lignes={LIGNES_PRESENT} />
      <Banniere z={Z_PRESENT - 0.03} lignes={LIGNES_RETOUR} face={-1} />
      <mesh position={[0, 2.1, Z_FIN + 0.02]}>
        <planeGeometry args={[6.4, 6.4 / 6]} />
        <meshStandardMaterial map={texFin} roughness={0.9} />
      </mesh>

      {ANNEES.map((a, i) => (
        <Ecran key={a.annee} a={a} i={i} actif={focus === i} visite={visites.includes(i)} halo={m.halo} />
      ))}

      <Visee onFocus={onFocus} />
      <Joueur spawn={spawn} contrainte={contrainteHall} actif={actif} />
    </>
  );
}
