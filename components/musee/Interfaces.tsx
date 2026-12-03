'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ANNEES, couleurEre, libelleEre } from '@/lib/annees';
import styles from './musee.module.css';

/* ---------- Effet de téléportation (compteur d'années qui défile) ---------- */
export type Saut = { de: number; a: number; sous: string; couleur: string };

export function Teleportation({ saut, reduit }: { saut: Saut; reduit: boolean }) {
  const { de, a: anneeCible, sous, couleur } = saut;
  const [affiche, setAffiche] = useState(de);

  useEffect(() => {
    if (reduit) return;
    const t0 = performance.now();
    let id = 0;
    const tic = (t: number) => {
      const p = Math.min(1, (t - t0) / 900);
      const e = 1 - Math.pow(1 - p, 3);
      setAffiche(Math.round(de + (anneeCible - de) * e));
      if (p < 1) id = requestAnimationFrame(tic);
    };
    id = requestAnimationFrame(tic);
    return () => cancelAnimationFrame(id);
  }, [de, anneeCible, reduit]);

  if (reduit) {
    return (
      <div className={styles.warpReduit} aria-hidden="true">
        <div className={styles.warpTexte}>
          <div className={styles.warpAnnee}>{anneeCible}</div>
          <div className={styles.warpSous}>{sous}</div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.warp} style={{ '--couleur': couleur } as CSSProperties} aria-hidden="true">
      <div className={styles.warpFlash} />
      <div className={styles.warpRayons} />
      <div className={styles.warpTexte}>
        <div className={styles.warpAnnee}>{affiche}</div>
        <div className={styles.warpSous}>{sous}</div>
      </div>
    </div>
  );
}

/* ---------- Carte du temps : se téléporter directement ---------- */
export function Carte({ visites, onChoix, onFermer }: { visites: number[]; onChoix: (i: number) => void; onFermer: () => void }) {
  const premier = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    premier.current?.focus();
    const echap = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFermer();
    };
    window.addEventListener('keydown', echap);
    return () => window.removeEventListener('keydown', echap);
  }, [onFermer]);

  return (
    <div className={styles.fond} onClick={onFermer}>
      <div className={styles.carte} role="dialog" aria-modal="true" aria-labelledby="titre-carte" onClick={(e) => e.stopPropagation()}>
        <h2 id="titre-carte">🗺️ Carte du temps</h2>
        <p>
          Choisissez une année pour vous y téléporter. <span style={{ color: '#4cc9f0' }}>Bleu</span> : souvenirs réels ·{' '}
          <span style={{ color: '#ff5ca8' }}>Rose</span> : futur aperçu · <span style={{ color: '#ffd166' }}>Doré</span> : déjà visitée.
          Fermer : <kbd>Échap</kbd>
        </p>
        <ul className={styles.grille}>
          {ANNEES.map((a, i) => (
            <li key={a.annee}>
              <button
                ref={i === 0 ? premier : undefined}
                type="button"
                className={`${styles.anneeBouton} ${visites.includes(i) ? styles.anneeVisitee : ''}`}
                style={{ '--couleur': couleurEre(a.ere) } as CSSProperties}
                onClick={() => onChoix(i)}
                aria-label={`${a.annee}, ${a.salle}${visites.includes(i) ? ', déjà visitée' : ''}`}
              >
                {a.annee}
                <small>{a.evenements[0].icone} {a.evenements.length} souv.</small>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className={styles.bouton} onClick={onFermer}>
          Fermer la carte
        </button>
      </div>
    </div>
  );
}

/* ---------- Version texte : tout le musée sans 3D ---------- */
export function VersionTexte({ nom, onVisiter, onFermer }: { nom: string; onVisiter: (i: number) => void; onFermer: () => void }) {
  const titre = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titre.current?.focus();
  }, []);

  return (
    <main className={styles.texte}>
      <div className={styles.texteInterne}>
        <h1 ref={titre} tabIndex={-1}>
          Musée des réussites de l&apos;Humanité — version texte
        </h1>
        <p>
          Bienvenue {nom}. Cette version présente toutes les salles du musée, de 2006 à 2046, sans animation ni 3D :
          lisible au clavier, avec un lecteur d&apos;écran ou sur un petit appareil.
        </p>
        <p style={{ marginTop: 12 }}>
          <button type="button" className={styles.bouton} onClick={onFermer}>
            Revenir à la visite en 3D
          </button>
        </p>

        <nav aria-label="Accès direct aux années">
          <ol>
            {ANNEES.map((a) => (
              <li key={a.annee}>
                <a className={styles.lien} href={`#annee-${a.annee}`}>
                  {a.annee}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {ANNEES.map((a, i) => (
          <section key={a.annee} id={`annee-${a.annee}`} aria-labelledby={`h-${a.annee}`} style={{ '--couleur': couleurEre(a.ere) } as CSSProperties}>
            <h2 id={`h-${a.annee}`}>
              {a.annee} — {a.salle}
            </h2>
            <div className={styles.ere} style={{ color: couleurEre(a.ere) }}>
              {libelleEre(a.ere)}
            </div>
            {a.evenements.map((e) => (
              <article key={e.titre}>
                <h3>
                  <span aria-hidden="true">{e.icone} </span>
                  {e.titre}
                </h3>
                <p>{e.texte}</p>
              </article>
            ))}
            <button type="button" className={styles.bouton} style={{ marginTop: 8 }} onClick={() => onVisiter(i)}>
              Visiter la salle {a.annee} en 3D
            </button>
          </section>
        ))}
      </div>
    </main>
  );
}
