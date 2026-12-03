import * as THREE from 'three';
import { couleurEre, libelleEre, type Annee, type Evenement } from '@/lib/annees';

/* ------------------------------------------------------------------
   Toutes les textures sont générées sur <canvas> au chargement :
   aucune image à télécharger, tout fonctionne hors ligne.
   - Matériaux réalistes : sol en pierre polie, béton banché, marbre,
     plâtre, bois (+ cartes de rugosité).
   - Contenus : écrans d'année, cartels de musée, lettrages, bandeaux.
------------------------------------------------------------------- */

const POLICE = '"Segoe UI", system-ui, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const EMOJI = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';

function creeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}

function versTexture(c: HTMLCanvasElement, couleur = true) {
  const t = new THREE.CanvasTexture(c);
  if (couleur) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Générateur pseudo-aléatoire déterministe : même rendu à chaque chargement. */
function prng(graine: number) {
  let s = graine >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Taches douces (variations de teinte) pour casser l'aspect « uni ». */
function taches(ctx: CanvasRenderingContext2D, w: number, h: number, n: number, rMin: number, rMax: number, teintes: string[], alpha: number, alea: () => number) {
  for (let k = 0; k < n; k++) {
    const x = alea() * w;
    const y = alea() * h;
    const r = rMin + alea() * (rMax - rMin);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const c = teintes[Math.floor(alea() * teintes.length)];
    g.addColorStop(0, c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;
}

/** Grain fin (pixels isolés). */
function grain(ctx: CanvasRenderingContext2D, w: number, h: number, n: number, teintes: string[], alea: () => number, taille = 1.5) {
  for (let k = 0; k < n; k++) {
    ctx.fillStyle = teintes[Math.floor(alea() * teintes.length)];
    const s = 0.5 + alea() * taille;
    ctx.fillRect(alea() * w, alea() * h, s, s);
  }
}

/* ---------- Cache + répétition ---------- */
const cache = new Map<string, THREE.CanvasTexture>();
function enCache(cle: string, fabrique: () => THREE.CanvasTexture) {
  let t = cache.get(cle);
  if (!t) {
    t = fabrique();
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    cache.set(cle, t);
  }
  return t;
}
/** Copie d'une texture de matériau avec sa propre répétition (l'image est partagée). */
export function repete(t: THREE.Texture, rx: number, ry: number) {
  const c = t.clone();
  c.repeat.set(rx, ry);
  c.needsUpdate = true;
  return c;
}

/* ================== MATÉRIAUX ================== */

/** Sol en pierre reconstituée polie, dalles de 2 m (la texture couvre 4 m × 4 m). */
export function texSol() {
  return enCache('sol', () => {
    const S = 1024;
    const [c, ctx] = creeCanvas(S, S);
    const alea = prng(11);
    ctx.fillStyle = '#2e2d30';
    ctx.fillRect(0, 0, S, S);
    taches(ctx, S, S, 900, 20, 120, ['#3c3a3e', '#232225', '#35322f'], 0.35, alea);
    grain(ctx, S, S, 26000, ['#4a484c', '#1c1b1d', '#5c5853'], alea, 1.6);
    grain(ctx, S, S, 2500, ['#8d8a85', '#a8a39b'], alea, 2.2); // éclats de granulat
    ctx.strokeStyle = '#141315';
    ctx.lineWidth = 3;
    for (const p of [1.5, S / 2]) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke();
    }
    return versTexture(c);
  });
}
export function texSolRugosite() {
  return enCache('sol-r', () => {
    const S = 512;
    const [c, ctx] = creeCanvas(S, S);
    const alea = prng(12);
    ctx.fillStyle = 'rgb(58,58,58)';
    ctx.fillRect(0, 0, S, S);
    taches(ctx, S, S, 300, 10, 70, ['#8a8a8a', '#2a2a2a'], 0.35, alea);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    for (const p of [1.5, S / 2]) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke();
    }
    return versTexture(c, false);
  });
}

/** Béton banché (un panneau de coffrage = 1 répétition : 3,4 m × 4,2 m). */
export function texBeton() {
  return enCache('beton', () => {
    const W = 860;
    const H = 1064;
    const [c, ctx] = creeCanvas(W, H);
    const alea = prng(21);
    ctx.fillStyle = '#8f8c87';
    ctx.fillRect(0, 0, W, H);
    taches(ctx, W, H, 700, 15, 110, ['#a19e98', '#7b7873', '#96918a', '#85827c'], 0.4, alea);
    grain(ctx, W, H, 40000, ['#6e6b66', '#a9a6a0', '#7f7c77'], alea, 1.2);
    // bulles d'air
    for (let k = 0; k < 500; k++) {
      ctx.fillStyle = 'rgba(40,38,35,0.55)';
      ctx.beginPath();
      ctx.arc(alea() * W, alea() * H, 0.6 + alea() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // joints de coffrage
    ctx.strokeStyle = 'rgba(55,52,48,0.8)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, W - 3, H - 3);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
    // trous de banches
    for (const fx of [0.2, 0.8]) {
      for (const fy of [0.25, 0.75]) {
        const x = fx * W;
        const y = fy * H;
        ctx.fillStyle = '#5d5a55';
        ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3c3a37';
        ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
    return versTexture(c);
  });
}

/** Marbre blanc veiné. */
export function texMarbre() {
  return enCache('marbre', () => {
    const S = 1024;
    const [c, ctx] = creeCanvas(S, S);
    const alea = prng(31);
    ctx.fillStyle = '#e9e6e0';
    ctx.fillRect(0, 0, S, S);
    taches(ctx, S, S, 500, 30, 160, ['#f4f2ee', '#dedad3', '#e6e1d8'], 0.3, alea);
    ctx.filter = 'blur(1.2px)';
    for (let v = 0; v < 34; v++) {
      let x = alea() * S;
      let y = alea() * S;
      let ang = alea() * Math.PI * 2;
      ctx.strokeStyle = v % 5 === 0 ? 'rgba(170,140,90,0.35)' : `rgba(110,110,118,${0.12 + alea() * 0.3})`;
      ctx.lineWidth = 0.6 + alea() * 2.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const pas = 120 + alea() * 260;
      for (let k = 0; k < pas; k++) {
        ang += (alea() - 0.5) * 0.35;
        x += Math.cos(ang) * 4;
        y += Math.sin(ang) * 4;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.filter = 'none';
    grain(ctx, S, S, 1500, ['#ffffff', '#d8d3cb'], alea, 1);
    // joints de dalles (dalles d'1 m, texture = 2 m)
    ctx.strokeStyle = 'rgba(120,115,108,0.6)';
    ctx.lineWidth = 2;
    for (const p of [1, S / 2]) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke();
    }
    return versTexture(c);
  });
}

/** Enduit à la chaux, légèrement nuancé. */
export function texPlatre() {
  return enCache('platre', () => {
    const S = 512;
    const [c, ctx] = creeCanvas(S, S);
    const alea = prng(41);
    ctx.fillStyle = '#ebe6dc';
    ctx.fillRect(0, 0, S, S);
    taches(ctx, S, S, 400, 20, 90, ['#f0ece4', '#ddd6ca', '#e4ddd1'], 0.15, alea);
    grain(ctx, S, S, 3000, ['#d9d2c6', '#f2eee7'], alea, 1);
    return versTexture(c);
  });
}

/** Chêne huilé (lattes des bancs). */
export function texBois() {
  return enCache('bois', () => {
    const W = 512;
    const H = 512;
    const [c, ctx] = creeCanvas(W, H);
    const alea = prng(51);
    const lattes = 6;
    for (let l = 0; l < lattes; l++) {
      const y0 = (l * H) / lattes;
      const teinte = 0.85 + alea() * 0.3;
      ctx.fillStyle = `rgb(${Math.round(132 * teinte)},${Math.round(92 * teinte)},${Math.round(58 * teinte)})`;
      ctx.fillRect(0, y0, W, H / lattes);
      for (let k = 0; k < 40; k++) {
        ctx.strokeStyle = `rgba(60,38,20,${0.08 + alea() * 0.2})`;
        ctx.lineWidth = 0.5 + alea() * 1.5;
        ctx.beginPath();
        const y = y0 + alea() * (H / lattes);
        ctx.moveTo(0, y);
        for (let x = 0; x <= W; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.02 + k) * 2 + (alea() - 0.5) * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(30,18,10,0.7)';
      ctx.fillRect(0, y0, W, 2);
    }
    return versTexture(c);
  });
}

/** Halo de lumière (lavage de mur, flaque de lumière au sol). */
export function texHalo() {
  return enCache('halo', () => {
    const S = 256;
    const [c, ctx] = creeCanvas(S, S);
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(255,236,205,1)');
    g.addColorStop(0.4, 'rgba(255,226,185,0.45)');
    g.addColorStop(1, 'rgba(255,220,180,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, S, S);
    return versTexture(c);
  });
}

/* ================== CONTENUS ================== */

/** Écrit un texte sur plusieurs lignes ; renvoie le y de la dernière ligne. */
function coupeTexte(ctx: CanvasRenderingContext2D, texte: string, x: number, y: number, max: number, lh: number, maxLignes = 99) {
  const mots = texte.split(' ');
  let ligne = '';
  let n = 0;
  for (const m of mots) {
    const test = ligne ? ligne + ' ' + m : m;
    if (ctx.measureText(test).width > max && ligne) {
      if (n === maxLignes - 1) {
        ctx.fillText(ligne + '…', x, y);
        return y;
      }
      ctx.fillText(ligne, x, y);
      ligne = m;
      y += lh;
      n++;
    } else ligne = test;
  }
  ctx.fillText(ligne, x, y);
  return y;
}

/* ---------- Écran d'une année dans le couloir (image diffusée par l'écran) ---------- */
const cacheEcrans = new Map<number, THREE.CanvasTexture>();

export function textureEcranAnnee(a: Annee) {
  const deja = cacheEcrans.get(a.annee);
  if (deja) return deja;
  const W = 1024;
  const H = 576;
  const [c, ctx] = creeCanvas(W, H);
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#0b0f1c');
  g.addColorStop(1, a.ere === 'reel' ? '#123848' : '#3a1636');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // grande icône en filigrane
  ctx.globalAlpha = 0.18;
  ctx.font = `360px ${EMOJI}`;
  ctx.textAlign = 'right';
  ctx.fillText(a.evenements[0].icone, W + 20, H - 40);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';

  const coul = couleurEre(a.ere);
  ctx.fillStyle = coul;
  ctx.fillRect(56, 56, 6, 34);
  ctx.font = `600 26px ${POLICE}`;
  ctx.fillText(libelleEre(a.ere).toUpperCase(), 76, 84);

  ctx.fillStyle = '#ffffff';
  ctx.font = `300 190px ${POLICE}`;
  ctx.fillText(String(a.annee), 48, 270);

  ctx.font = `600 42px ${POLICE}`;
  coupeTexte(ctx, a.salle, 56, 350, W - 112, 50, 2);

  ctx.fillStyle = 'rgba(230,236,255,0.85)';
  ctx.font = `28px ${POLICE}`;
  coupeTexte(ctx, a.evenements.map((e) => e.titre).join('  ·  '), 56, 430, W - 112, 36, 2);

  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = `22px ${POLICE}`;
  const n = a.evenements.length;
  ctx.fillText(`${n} œuvre${n > 1 ? 's' : ''} exposée${n > 1 ? 's' : ''}   —   approchez-vous et appuyez sur E pour entrer`, 56, H - 40);

  const t = versTexture(c);
  cacheEcrans.set(a.annee, t);
  return t;
}

/* ---------- Cartel de musée (texte mural d'une œuvre) ---------- */
export function texturePanneau(a: Annee, e: Evenement) {
  const W = 900;
  const H = 560;
  const [c, ctx] = creeCanvas(W, H);
  const alea = prng(a.annee);
  ctx.fillStyle = '#f3efe6';
  ctx.fillRect(0, 0, W, H);
  grain(ctx, W, H, 4000, ['#e6e0d4', '#faf7f1'], alea, 1);

  ctx.fillStyle = couleurEre(a.ere);
  ctx.fillRect(56, 60, 8, 86);

  ctx.fillStyle = '#6b665d';
  ctx.font = `600 22px ${POLICE}`;
  ctx.fillText(`${a.annee}  ·  ${libelleEre(a.ere).toUpperCase()}`, 84, 82);

  ctx.fillStyle = '#1d1b18';
  ctx.font = `bold 44px ${SERIF}`;
  coupeTexte(ctx, e.titre, 84, 136, W - 240, 50, 2);

  ctx.font = `72px ${EMOJI}`;
  ctx.textAlign = 'right';
  ctx.fillText(e.icone, W - 56, 138);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#c9c2b4';
  ctx.fillRect(56, 214, W - 112, 2);

  ctx.fillStyle = '#34312c';
  ctx.font = `30px ${SERIF}`;
  coupeTexte(ctx, e.texte, 56, 270, W - 112, 42, 6);

  ctx.fillStyle = '#8b857a';
  ctx.font = `italic 20px ${SERIF}`;
  ctx.fillText(a.salle, 56, H - 40);

  return versTexture(c);
}

/* ---------- Lettrage mural de la salle (année + nom), fond transparent ---------- */
export function textureLettrage(a: Annee) {
  const W = 1400;
  const H = 400;
  const [c, ctx] = creeCanvas(W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `300 230px ${SERIF}`;
  ctx.fillText(String(a.annee), W / 2, 230);
  ctx.font = `600 54px ${POLICE}`;
  ctx.fillText(a.salle.toUpperCase(), W / 2, 330, W - 40);
  return versTexture(c);
}

/* ---------- Bandeaux / signalétique ---------- */
export function textureBandeau(lignes: { texte: string; taille: number; couleur: string }[], w = 1536, h = 256) {
  const [c, ctx] = creeCanvas(w, h);
  ctx.fillStyle = '#1b1a1d';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const total = lignes.reduce((s, l) => s + l.taille * 1.25, 0);
  let y = (h - total) / 2;
  for (const l of lignes) {
    y += (l.taille * 1.25) / 2;
    ctx.fillStyle = l.couleur;
    ctx.font = `600 ${l.taille}px ${POLICE}`;
    ctx.fillText(l.texte, w / 2, y, w - 60);
    y += (l.taille * 1.25) / 2;
  }
  return versTexture(c);
}

/* ---------- Voile lumineux du portail ---------- */
export function texturePortail(couleur: string) {
  const S = 512;
  const [c, ctx] = creeCanvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.35, couleur);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 3;
  for (let k = 0; k < 8; k++) {
    ctx.beginPath();
    for (let t = 0; t < 1; t += 0.01) {
      const ang = t * Math.PI * 2.5 + (k * Math.PI * 2) / 8;
      const rr = t * (S / 2 - 30);
      const x = S / 2 + Math.cos(ang) * rr;
      const y = S / 2 + Math.sin(ang) * rr;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return versTexture(c);
}
