'use client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PointerLockControls } from '@react-three/drei';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import * as THREE from 'three';

/* ---------- Données ---------- */
type Evenement = { annee: number; titre: string; texte: string; reel: boolean };

const EVENTS: Evenement[] = [
  { annee: 2006, titre: 'Le web devient social', texte: "YouTube et Twitter s'imposent : chacun peut publier et partager à l'échelle du monde.", reel: true },
  { annee: 2007, titre: "Le smartphone tactile", texte: "L'iPhone lance l'ère des ordinateurs de poche connectés, qui transforment la communication.", reel: true },
  { annee: 2012, titre: 'CRISPR-Cas9', texte: "Des « ciseaux génétiques » permettent de modifier l'ADN avec une précision inédite.", reel: true },
  { annee: 2015, titre: "L'Accord de Paris", texte: "Près de 200 pays s'engagent ensemble pour limiter le réchauffement climatique.", reel: true },
  { annee: 2019, titre: "La première image d'un trou noir", texte: "Un réseau mondial de radiotélescopes photographie l'ombre d'un trou noir.", reel: true },
  { annee: 2020, titre: 'Vaccins à ARN messager', texte: "Un vaccin est conçu, testé et déployé en moins d'un an face à une pandémie mondiale.", reel: true },
  { annee: 2022, titre: 'Le télescope James Webb', texte: "Ses premières images révèlent des galaxies vieilles de plus de 13 milliards d'années.", reel: true },
  { annee: 2023, titre: "L'IA générative au quotidien", texte: "Des assistants capables d'écrire, traduire et créer entrent dans la vie de millions de personnes.", reel: true },
  { annee: 2030, titre: 'Les étés de feu', texte: "Après des canicules record, des dizaines de pays relient leurs réseaux d'énergie et s'entraident. L'humanité rebondit.", reel: false },
  { annee: 2031, titre: 'Diagnostic IA en 30 secondes', texte: "Un scanner de poche détecte plus de 200 maladies à partir d'une simple photo.", reel: false },
  { annee: 2035, titre: 'Le soleil de nuit', texte: "Des batteries à sels fondus rendent l'énergie solaire disponible 24h/24 dans des villes entières.", reel: false },
  { annee: 2038, titre: 'Le traducteur universel', texte: "Une oreillette traduit en direct plus de 6000 langues, y compris les plus rares.", reel: false },
  { annee: 2042, titre: 'Base lunaire habitée', texte: "Une base permanente, alimentée par la glace d'eau du pôle sud lunaire, accueille ses premiers résidents.", reel: false },
  { annee: 2046, titre: 'Le musée ouvre ses portes', texte: "Vingt ans de réussites sont enfin exposés. À vous de construire la suite.", reel: false },
];

const W = 1024;
const H = 576;

/* ---------- Dessin ---------- */
function coupeTexte(ctx: CanvasRenderingContext2D, texte: string, x: number, y: number, max: number, lh: number) {
  const mots = texte.split(' ');
  let ligne = '';
  for (const m of mots) {
    const test = ligne ? ligne + ' ' + m : m;
    if (ctx.measureText(test).width > max && ligne) {
      ctx.fillText(ligne, x, y);
      ligne = m;
      y += lh;
    } else ligne = test;
  }
  ctx.fillText(ligne, x, y);
}

function dessineBase(canvas: HTMLCanvasElement, e: Evenement, nom: string, i: number) {
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#071026');
  g.addColorStop(1, e.reel ? '#0b3a4a' : '#3a0b3a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = e.reel ? '#4cc9f0' : '#ff5ca8';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(e.reel ? 'SOUVENIR RÉEL' : 'FUTUR IMAGINÉ', 56, 60);

  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 170px sans-serif';
  ctx.fillText(String(e.annee), 50, 230);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px sans-serif';
  coupeTexte(ctx, e.titre, 56, 310, W - 112, 52);

  ctx.fillStyle = '#cfd8ff';
  ctx.font = '28px sans-serif';
  coupeTexte(ctx, e.texte, 56, 380, W - 112, 38);

  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '20px sans-serif';
  ctx.fillText(`Mémoire de ${nom}  ·  ${i + 1}/${EVENTS.length}`, 56, H - 32);
}

/* ---------- Texture animée ---------- */
type EcranResource = {
  base: HTMLCanvasElement;
  vue: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
};

function useEcranTexture(nom: string, index: number, reduit: boolean) {
  const res = useRef<EcranResource | null>(null);
  const debut = useRef(0);

  if (typeof window !== 'undefined' && res.current === null) {
    const base = document.createElement('canvas');
    base.width = W;
    base.height = H;
    const vue = document.createElement('canvas');
    vue.width = W;
    vue.height = H;
    const texture = new THREE.CanvasTexture(vue);
    texture.colorSpace = THREE.SRGBColorSpace;

    dessineBase(base, EVENTS[index], nom, index);
    const vctx = vue.getContext('2d');
    if (vctx) vctx.drawImage(base, 0, 0);
    texture.needsUpdate = true;

    res.current = { base, vue, texture };
    debut.current = performance.now();
  }

  useEffect(() => {
    if (!res.current) return;
    dessineBase(res.current.base, EVENTS[index], nom, index);
    debut.current = performance.now();
  }, [index, nom]);

  useFrame(() => {
    if (!res.current) return;
    const ctx = res.current.vue.getContext('2d');
    if (!ctx) return;

    const age = performance.now() - debut.current;
    const intensite = reduit ? 0 : age < 700 ? 1 - age / 700 : 0.05;

    ctx.drawImage(res.current.base, 0, 0);

    const tranches = Math.floor(intensite * 14);
    for (let k = 0; k < tranches; k++) {
      const y = Math.random() * H;
      const h = 4 + Math.random() * 36;
      const dx = (Math.random() - 0.5) * 140 * intensite;
      ctx.drawImage(res.current.base, 0, y, W, h, dx, y, W, h);
    }

    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);

    if (intensite > 0.5) {
      ctx.fillStyle = `rgba(255,255,255,${(intensite - 0.5) * 0.4})`;
      ctx.fillRect(0, 0, W, H);
    }

    res.current.texture.needsUpdate = true;
  });

  return res;
}

/* ---------- Joueur ---------- */
function Joueur() {
  const { camera } = useThree();
  const touches = useRef<Record<string, boolean>>({});

  useEffect(() => {
    camera.position.set(0, 1.65, 5);
    const down = (e: KeyboardEvent) => { touches.current[e.code] = true; };
    const up = (e: KeyboardEvent) => { touches.current[e.code] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [camera]);

  useFrame((_, dt) => {
    const t = touches.current;
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0;
    dir.normalize();
    const cote = new THREE.Vector3().crossVectors(dir, camera.up).normalize();
    const m = new THREE.Vector3();
    if (t.KeyW || t.KeyZ) m.add(dir);
    if (t.KeyS) m.sub(dir);
    if (t.KeyD) m.add(cote);
    if (t.KeyA || t.KeyQ) m.sub(cote);
    if (m.lengthSq() > 0) camera.position.addScaledVector(m.normalize(), 3 * dt);
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -5, 5);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -4, 8);
    camera.position.y = 1.65;
  });

  return null;
}

/* ---------- Salle ---------- */
function Salle({ nom, index, reduit }: { nom: string; index: number; reduit: boolean }) {
  const ecran = useEcranTexture(nom, index, reduit);
  const lumiere = useRef<THREE.PointLight>(null!);

  useFrame(({ clock }) => {
    if (!lumiere.current) return;
    const flick = reduit ? 0 : (Math.random() - 0.5) * 6;
    lumiere.current.intensity = 22 + Math.sin(clock.elapsedTime * 3) * 3 + flick;
  });

  const texture = ecran.current?.texture;

  return (
    <>
      <color attach="background" args={['#02030a']} />
      <ambientLight intensity={0.5} />
      <pointLight ref={lumiere} position={[0, 2.5, -4]} color="#6fa8ff" distance={20} intensity={22} />

      {/* Sol */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 16]} />
        <meshStandardMaterial color="#1a1424" roughness={0.9} />
      </mesh>
      {/* Plafond */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 4.5, 0]}>
        <planeGeometry args={[12, 16]} />
        <meshStandardMaterial color="#0a0a12" />
      </mesh>
      {/* Murs */}
      <mesh position={[0, 2.25, -8]}>
        <planeGeometry args={[12, 4.5]} />
        <meshStandardMaterial color="#0c0c18" />
      </mesh>
      <mesh position={[0, 2.25, 8]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[12, 4.5]} />
        <meshStandardMaterial color="#0c0c18" />
      </mesh>
      <mesh position={[-6, 2.25, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[16, 4.5]} />
        <meshStandardMaterial color="#0c0c18" />
      </mesh>
      <mesh position={[6, 2.25, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[16, 4.5]} />
        <meshStandardMaterial color="#0c0c18" />
      </mesh>

      {/* Grand écran central */}
      <mesh position={[0, 2.4, -7.9]}>
        <planeGeometry args={[8, 4.5]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>

      {/* Télés latérales */}
      {[-1, 1].map((side) =>
        [-2, 0, 2].flatMap((y) =>
          [-4, -1.5].map((z) => (
            <mesh
              key={`${side}-${y}-${z}`}
              position={[side * 5.9, 2 + y * 0.6, z]}
              rotation={[0, side === -1 ? Math.PI / 2 : -Math.PI / 2, 0]}
            >
              <planeGeometry args={[1.6, 0.9]} />
              <meshBasicMaterial map={texture} toneMapped={false} />
            </mesh>
          ))
        )
      )}

      {/* Fauteuils */}
      {[1, 3].flatMap((z) =>
        [-3, -1.5, 0, 1.5, 3].map((x) => (
          <group key={`${z}-${x}`} position={[x, 0, z]}>
            <mesh position={[0, 0.3, 0]}>
              <boxGeometry args={[0.8, 0.6, 0.8]} />
              <meshStandardMaterial color="#5b1020" />
            </mesh>
            <mesh position={[0, 0.8, 0.35]}>
              <boxGeometry args={[0.8, 0.9, 0.12]} />
              <meshStandardMaterial color="#5b1020" />
            </mesh>
          </group>
        ))
      )}

      <Joueur />
    </>
  );
}

/* ---------- Composant principal ---------- */
export default function Cinema({ nom }: { nom: string }) {
  const [index, setIndex] = useState(0);
  const [pause, setPause] = useState(false);
  const [voix, setVoix] = useState(false);
  const [reduit, setReduit] = useState(false);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    setReduit(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  useEffect(() => {
    if (pause) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % EVENTS.length), 8000);
    return () => clearInterval(id);
  }, [pause]);

  useEffect(() => {
    if (!voix || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const e = EVENTS[index];
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(`${nom}, souviens-toi. ${e.annee}. ${e.titre}. ${e.texte}`);
    u.lang = 'fr-FR';
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
    return () => window.speechSynthesis.cancel();
  }, [index, voix, nom]);

  const e = EVENTS[index];
  const prec = () => setIndex((i) => (i - 1 + EVENTS.length) % EVENTS.length);
  const suiv = () => setIndex((i) => (i + 1) % EVENTS.length);

  const btn: CSSProperties = {
    padding: '8px 14px', borderRadius: 8, border: '1px solid #4cc9f0',
    background: 'rgba(5,6,13,0.85)', color: '#fff', cursor: 'pointer',
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', background: '#000' }}>
      {/* Canvas 3D */}
      <div id="cinema-canvas" style={{ position: 'absolute', inset: 0 }}>
        <Canvas camera={{ position: [0, 1.65, 5], fov: 70 }}>
          <Salle nom={nom} index={index} reduit={reduit} />
          <PointerLockControls
            makeDefault
            onLock={() => setLocked(true)}
            onUnlock={() => setLocked(false)}
          />
        </Canvas>
      </div>

      {/* Vignette cinéma (bords assombris) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 5,
          background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)',
        }}
      />

      {/* 🎯 Crosshair FPS (visible seulement quand la souris est verrouillée) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: '#ffffff',
          boxShadow: '0 0 0 1.5px rgba(0,0,0,0.6), 0 0 8px rgba(76,201,240,0.8)',
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none',
          zIndex: 10,
          opacity: locked ? 1 : 0,
          transition: 'opacity 150ms ease-out',
        }}
      />

      {/* Message « Cliquez pour verrouiller » quand pas en jeu */}
      {!locked && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            color: '#fff',
            fontFamily: 'sans-serif',
            fontSize: 18,
            textShadow: '0 0 8px #000',
            pointerEvents: 'none',
            background: 'rgba(0,0,0,0.5)',
            padding: '10px 20px',
            borderRadius: 8,
            textAlign: 'center',
            zIndex: 10,
          }}
        >
          🖱️ Cliquez sur la scène pour verrouiller la souris
        </div>
      )}

      {/* Consignes */}
      <div
        style={{
          position: 'absolute',
          top: 16,
          left: 16,
          color: '#fff',
          fontFamily: 'sans-serif',
          textShadow: '0 0 6px #000',
          pointerEvents: 'none',
          zIndex: 10,
        }}
      >
        <strong>Bienvenue, {nom}</strong>
        <div style={{ fontSize: 13, opacity: 0.85 }}>
          Cliquez sur la scène pour regarder autour de vous · ZQSD / WASD pour marcher · Échap pour libérer la souris
        </div>
      </div>

      {/* Panneau de contrôle bas */}
      <div
        style={{
          position: 'absolute',
          bottom: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'min(640px, 92vw)',
          color: '#fff',
          fontFamily: 'sans-serif',
          background: 'rgba(5,6,13,0.85)',
          padding: 14,
          borderRadius: 12,
          border: `1px solid ${e.reel ? '#4cc9f0' : '#ff5ca8'}`,
          zIndex: 10,
        }}
      >
        <div role="status" aria-live="polite">
          <div style={{ fontSize: 13, color: e.reel ? '#4cc9f0' : '#ff5ca8' }}>
            {e.reel ? 'Souvenir réel' : 'Futur imaginé'} · {e.annee}
          </div>
          <strong>{e.titre}</strong>
          <p style={{ margin: '4px 0 10px' }}>{e.texte}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button style={btn} onClick={prec} aria-label="Souvenir précédent">◀ Précédent</button>
          <button style={btn} onClick={() => setPause((p) => !p)}>{pause ? '▶ Lecture' : '⏸ Pause'}</button>
          <button style={btn} onClick={suiv} aria-label="Souvenir suivant">Suivant ▶</button>
          <button style={btn} onClick={() => setVoix((v) => !v)} aria-pressed={voix}>
            {voix ? '🔊 Voix activée' : '🔈 Activer la voix'}
          </button>
        </div>
      </div>
    </div>
  );
}