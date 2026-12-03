'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type Spawn = { x: number; z: number; yaw: number };

export const HAUTEUR_YEUX = 1.65;

/**
 * Déplacement à la première personne.
 * - ZQSD / WASD : marcher (souris verrouillée pour regarder)
 * - Flèches ↑ ↓ : avancer / reculer, ← → : tourner (sans souris, accessible)
 * - Maj : courir
 */
export default function Joueur({
  spawn,
  contrainte,
  actif = true,
}: {
  spawn: Spawn;
  contrainte: (p: THREE.Vector3) => void;
  actif?: boolean;
}) {
  const touches = useRef<Record<string, boolean>>({});
  const spawnApplique = useRef<Spawn | null>(null);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      touches.current[e.code] = true;
      if (e.code.startsWith('Arrow')) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => {
      touches.current[e.code] = false;
    };
    const vide = () => {
      touches.current = {};
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', vide);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', vide);
    };
  }, []);

  /* Repli sans verrouillage de souris (tactile, iframe…) : glisser pour regarder */
  const glisse = useRef({ actif: false, x: 0, y: 0, dYaw: 0, dPitch: 0 });
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const el = gl.domElement;
    const bas = (e: PointerEvent) => {
      glisse.current.actif = true;
      glisse.current.x = e.clientX;
      glisse.current.y = e.clientY;
    };
    const bouge = (e: PointerEvent) => {
      const g = glisse.current;
      if (!g.actif || document.pointerLockElement) return;
      g.dYaw += (e.clientX - g.x) * 0.005;
      g.dPitch += (e.clientY - g.y) * 0.005;
      g.x = e.clientX;
      g.y = e.clientY;
    };
    const haut = () => {
      glisse.current.actif = false;
    };
    el.addEventListener('pointerdown', bas);
    window.addEventListener('pointermove', bouge);
    window.addEventListener('pointerup', haut);
    return () => {
      el.removeEventListener('pointerdown', bas);
      window.removeEventListener('pointermove', bouge);
      window.removeEventListener('pointerup', haut);
    };
  }, [gl]);

  const dir = useRef(new THREE.Vector3());
  const cote = useRef(new THREE.Vector3());
  const m = useRef(new THREE.Vector3());

  useFrame(({ camera }, dtBrut) => {
    // Placement initial (arrivée dans une salle ou retour au couloir)
    if (spawnApplique.current !== spawn) {
      spawnApplique.current = spawn;
      camera.rotation.order = 'YXZ';
      camera.position.set(spawn.x, HAUTEUR_YEUX, spawn.z);
      camera.rotation.set(0, spawn.yaw, 0);
    }
    if (!actif) return;
    const dt = Math.min(dtBrut, 0.1);
    const t = touches.current;

    const g = glisse.current;
    if (g.dYaw || g.dPitch) {
      camera.rotation.y += g.dYaw;
      camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x + g.dPitch, -1.2, 1.2);
      g.dYaw = 0;
      g.dPitch = 0;
    }

    if (t.ArrowLeft) camera.rotation.y += 1.9 * dt;
    if (t.ArrowRight) camera.rotation.y -= 1.9 * dt;

    camera.getWorldDirection(dir.current);
    dir.current.y = 0;
    dir.current.normalize();
    cote.current.crossVectors(dir.current, camera.up).normalize();
    m.current.set(0, 0, 0);
    if (t.KeyW || t.KeyZ || t.ArrowUp) m.current.add(dir.current);
    if (t.KeyS || t.ArrowDown) m.current.sub(dir.current);
    if (t.KeyD) m.current.add(cote.current);
    if (t.KeyA || t.KeyQ) m.current.sub(cote.current);
    const vitesse = t.ShiftLeft || t.ShiftRight ? 7.5 : 3.6;
    if (m.current.lengthSq() > 0) camera.position.addScaledVector(m.current.normalize(), vitesse * dt);
    camera.position.y = HAUTEUR_YEUX;
    contrainte(camera.position);
  });

  return null;
}
