'use client';
import { PointerLockControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ANNEES, ANNEE_PRESENT, couleurEre, libelleEre } from '@/lib/annees';
import Hall, { SPAWN_HALL, spawnDevantAnnee } from './Hall';
import { Carte, Teleportation, VersionTexte, type Saut } from './Interfaces';
import type { Spawn } from './Joueur';
import { Effets, type Qualite } from './Rendu';
import SalleAnnee, { type Sortie } from './SalleAnnee';
import styles from './musee.module.css';

const N = ANNEES.length;

export default function Musee({ nom }: { nom: string }) {
  /* lieu = null : dans le Couloir du Temps ; sinon index de l'année visitée */
  const [lieu, setLieu] = useState<number | null>(null);
  const [spawnHall, setSpawnHall] = useState<Spawn>(SPAWN_HALL);
  const [focusHall, setFocusHall] = useState<number | null>(null);
  const [focusExpo, setFocusExpo] = useState<number | null>(null);
  const [saut, setSaut] = useState<Saut | null>(null);
  const [carte, setCarte] = useState(false);
  const [texte, setTexte] = useState(false);
  const [voix, setVoix] = useState(false);
  const [qualite, setQualite] = useState<Qualite>('haute');
  const [verrou, setVerrou] = useState(false);
  const [visites, setVisites] = useState<number[]>([]);
  const [annonce, setAnnonce] = useState('');
  const [reduit] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const enCours = useRef(false);
  const lieuRef = useRef(lieu);
  const focusHallRef = useRef(focusHall);
  const voixRef = useRef(voix);
  useEffect(() => {
    lieuRef.current = lieu;
    focusHallRef.current = focusHall;
    voixRef.current = voix;
  }, [lieu, focusHall, voix]);

  /* ---------- Voix (synthèse vocale du navigateur) ---------- */
  const parle = useCallback((texteLu: string) => {
    if (!voixRef.current || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texteLu);
    u.lang = 'fr-FR';
    u.rate = 1;
    window.speechSynthesis.speak(u);
  }, []);

  useEffect(() => {
    if (!voix) window.speechSynthesis?.cancel();
  }, [voix]);

  useEffect(() => {
    if (lieu === null || focusExpo === null) return;
    const e = ANNEES[lieu].evenements[focusExpo];
    if (e) parle(`${e.titre}. ${e.texte}`);
  }, [lieu, focusExpo, parle]);

  /* ---------- Téléportation ---------- */
  const teleporter = useCallback(
    (vers: number | null) => {
      const depuis = lieuRef.current;
      if (enCours.current || vers === depuis) return;
      enCours.current = true;

      const de = depuis === null ? ANNEE_PRESENT : ANNEES[depuis].annee;
      const cible = vers === null ? null : ANNEES[vers];
      setSaut({
        de,
        a: cible ? cible.annee : ANNEE_PRESENT,
        sous: cible ? cible.salle : 'Retour au Couloir du Temps',
        couleur: cible ? couleurEre(cible.ere) : '#ffd166',
      });

      window.setTimeout(
        () => {
          if (vers === null) {
            setSpawnHall(spawnDevantAnnee(depuis ?? 0));
          } else {
            setVisites((v) => (v.includes(vers) ? v : [...v, vers]));
          }
          setLieu(vers);
          setFocusHall(null);
          setFocusExpo(null);
          const msg = cible
            ? `Bienvenue en ${cible.annee}, ${cible.salle}. ${cible.evenements.length} souvenir${cible.evenements.length > 1 ? 's' : ''} exposé${cible.evenements.length > 1 ? 's' : ''}.`
            : `Retour au Couloir du Temps, devant l'écran ${de}.`;
          setAnnonce(msg);
          parle(msg);
        },
        reduit ? 200 : 650,
      );
      window.setTimeout(
        () => {
          setSaut(null);
          enCours.current = false;
        },
        reduit ? 500 : 1500,
      );
    },
    [parle, reduit],
  );

  const onSortie = useCallback(
    (s: Sortie) => {
      const l = lieuRef.current;
      if (l === null) return;
      if (s === 'couloir') teleporter(null);
      else if (s === 'precedente' && l > 0) teleporter(l - 1);
      else if (s === 'suivante' && l < N - 1) teleporter(l + 1);
    },
    [teleporter],
  );

  const ouvrirCarte = useCallback(() => {
    document.exitPointerLock?.();
    setCarte(true);
  }, []);
  const fermerCarte = useCallback(() => setCarte(false), []);

  /* ---------- Clavier ---------- */
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.repeat || carte || e.target instanceof HTMLInputElement) return;
      const surBouton = e.target instanceof HTMLButtonElement;
      const l = lieuRef.current;
      switch (e.code) {
        case 'KeyE':
        case 'Enter':
          if (surBouton && e.code === 'Enter') return;
          if (l === null && focusHallRef.current !== null) {
            e.preventDefault();
            teleporter(focusHallRef.current);
          }
          break;
        case 'KeyR':
        case 'Backspace':
          if (l !== null) teleporter(null);
          break;
        case 'KeyN':
        case 'PageDown':
          if (l !== null && l < N - 1) teleporter(l + 1);
          break;
        case 'KeyP':
        case 'PageUp':
          if (l !== null && l > 0) teleporter(l - 1);
          break;
        case 'KeyM':
          ouvrirCarte();
          break;
        case 'KeyV':
          setVoix((v) => !v);
          break;
      }
    };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, [carte, teleporter, ouvrirCarte]);

  /* ---------- Verrouillage de la souris ---------- */
  useEffect(() => {
    const change = () => setVerrou(!!document.pointerLockElement);
    document.addEventListener('pointerlockchange', change);
    return () => document.removeEventListener('pointerlockchange', change);
  }, []);

  const clicScene = () => {
    // Souris déjà verrouillée + écran visé : le clic téléporte
    if (document.pointerLockElement && lieuRef.current === null && focusHallRef.current !== null) {
      teleporter(focusHallRef.current);
    }
  };

  /* ---------- Version texte (accessibilité) ---------- */
  if (texte) {
    return (
      <VersionTexte
        nom={nom}
        onFermer={() => setTexte(false)}
        onVisiter={(i) => {
          setTexte(false);
          setLieu(i);
          setFocusExpo(null);
          setVisites((v) => (v.includes(i) ? v : [...v, i]));
        }}
      />
    );
  }

  const annee = lieu === null ? null : ANNEES[lieu];
  const ecranVise = lieu === null && focusHall !== null ? ANNEES[focusHall] : null;
  const expo = annee && focusExpo !== null ? annee.evenements[focusExpo] : null;
  const couleurCarte = annee ? couleurEre(annee.ere) : ecranVise ? couleurEre(ecranVise.ere) : '#ffd166';

  return (
    <div className={styles.racine}>
      <div id="musee-canvas" className={styles.canvas} onClick={clicScene}>
        <Canvas
          key={qualite}
          shadows={qualite === 'haute'}
          camera={{ fov: 70, near: 0.05, far: 120, position: [0, 1.65, 4.5] }}
          dpr={qualite === 'haute' ? [1, 1.25] : 1}
          gl={{ antialias: qualite !== 'haute', powerPreference: 'high-performance' }}
        >
          {annee === null || lieu === null ? (
            <Hall spawn={spawnHall} focus={focusHall} visites={visites} onFocus={setFocusHall} actif={!carte} qualite={qualite} />
          ) : (
            <SalleAnnee
              key={annee.annee}
              a={annee}
              precedente={lieu > 0 ? ANNEES[lieu - 1] : null}
              suivante={lieu < N - 1 ? ANNEES[lieu + 1] : null}
              focus={focusExpo}
              onFocus={setFocusExpo}
              onSortie={onSortie}
              actif={!carte}
              qualite={qualite}
            />
          )}
          <PointerLockControls selector="#musee-canvas" enabled={!carte} />
          <Effets qualite={qualite} />
        </Canvas>
      </div>

      {/* Annonces pour lecteurs d'écran */}
      <div className={styles.srOnly} role="status" aria-live="polite">
        {annonce}
      </div>

      {/* ---------- En-tête ---------- */}
      <div className={styles.hautGauche}>
        <strong>{annee ? `${annee.annee} · ${annee.salle}` : `Le Couloir du Temps — bienvenue, ${nom}`}</strong>
        <div className={styles.aide}>
          Souris : regarder · <kbd>Z</kbd>
          <kbd>Q</kbd>
          <kbd>S</kbd>
          <kbd>D</kbd> ou flèches : marcher · <kbd>Maj</kbd> : courir
          <br />
          {annee ? (
            <>
              <kbd>R</kbd> retour au couloir · <kbd>P</kbd>/<kbd>N</kbd> année précédente / suivante · <kbd>M</kbd> carte
            </>
          ) : (
            <>
              Devant un écran : <kbd>E</kbd> ou clic pour se téléporter · <kbd>M</kbd> carte du temps
            </>
          )}
        </div>
      </div>

      <div className={styles.hautDroite}>
        <button type="button" className={styles.bouton} onClick={ouvrirCarte}>
          🗺️ Carte du temps
        </button>
        <button type="button" className={styles.bouton} onClick={() => setVoix((v) => !v)} aria-pressed={voix}>
          {voix ? '🔊 Voix activée' : '🔈 Activer la voix'}
        </button>
        <button
          type="button"
          className={styles.bouton}
          onClick={() => setQualite((q) => (q === 'haute' ? 'basse' : 'haute'))}
          aria-label={qualite === 'haute' ? 'Graphismes réalistes activés, passer en mode léger' : 'Mode léger activé, passer en graphismes réalistes'}
        >
          {qualite === 'haute' ? '✨ Réaliste' : '⚡ Léger'}
        </button>
        <button type="button" className={styles.bouton} onClick={() => setTexte(true)}>
          ♿ Version texte
        </button>
        <div className={styles.compteur}>
          Années visitées : {visites.length} / {N}
        </div>
      </div>

      {verrou && !saut && <div className={styles.viseur} aria-hidden="true" />}
      {!verrou && !saut && !carte && (
        <div className={styles.clicPourEntrer} aria-hidden="true">
          🖱️ Cliquez (ou glissez) sur la scène pour regarder autour de vous
          <br />
          <small>(ou utilisez les flèches du clavier)</small>
        </div>
      )}

      {/* ---------- Carte d'information en bas ---------- */}
      {!saut && (
        <div className={styles.invite} style={{ borderColor: couleurCarte }}>
          {ecranVise && focusHall !== null && (
            <>
              <div className={styles.etiquette} style={{ color: couleurEre(ecranVise.ere) }}>
                {libelleEre(ecranVise.ere)} · {ecranVise.annee}
              </div>
              <strong>{ecranVise.salle}</strong>
              <p>{ecranVise.evenements.map((e) => `${e.icone} ${e.titre}`).join(' · ')}</p>
              <div className={styles.rangee}>
                <button type="button" className={styles.bouton} onClick={() => teleporter(focusHall)}>
                  ✨ Se téléporter en {ecranVise.annee} <kbd>E</kbd>
                </button>
              </div>
            </>
          )}

          {lieu === null && focusHall === null && (
            <>
              <div className={styles.etiquette} style={{ color: '#ffd166' }}>
                Couloir du Temps · 2006 → 2046
              </div>
              <p>
                Chaque écran est une année. Avancez dans le couloir pour voyager vers le futur : la ligne{' '}
                <span style={{ color: '#4cc9f0' }}>bleue</span> marque les souvenirs réels, la ligne{' '}
                <span style={{ color: '#ff5ca8' }}>rose</span> le futur aperçu. Placez-vous devant un écran pour vous
                téléporter dans son année.
              </p>
            </>
          )}

          {annee && lieu !== null && (
            <>
              {expo ? (
                <>
                  <div className={styles.etiquette} style={{ color: couleurEre(annee.ere) }}>
                    {libelleEre(annee.ere)} · {annee.annee}
                  </div>
                  <strong>
                    {expo.icone} {expo.titre}
                  </strong>
                  <p>{expo.texte}</p>
                </>
              ) : (
                <>
                  <div className={styles.etiquette} style={{ color: couleurEre(annee.ere) }}>
                    Vous êtes en {annee.annee} · {libelleEre(annee.ere)}
                  </div>
                  <p>
                    Approchez-vous d&apos;un socle pour découvrir son histoire. Derrière vous, le portail doré ramène au
                    couloir ; à gauche et à droite, les portails mènent aux années voisines.
                  </p>
                </>
              )}
              <div className={styles.rangee}>
                <button type="button" className={styles.bouton} disabled={lieu === 0} onClick={() => teleporter(lieu - 1)}>
                  ◀ {lieu > 0 ? ANNEES[lieu - 1].annee : '—'}
                </button>
                <button type="button" className={styles.bouton} onClick={() => teleporter(null)}>
                  ⟲ Couloir du Temps <kbd>R</kbd>
                </button>
                <button type="button" className={styles.bouton} disabled={lieu === N - 1} onClick={() => teleporter(lieu + 1)}>
                  {lieu < N - 1 ? ANNEES[lieu + 1].annee : '—'} ▶
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {saut && <Teleportation saut={saut} reduit={reduit} />}
      {carte && (
        <Carte
          visites={visites}
          onFermer={fermerCarte}
          onChoix={(i) => {
            setCarte(false);
            teleporter(i);
          }}
        />
      )}
    </div>
  );
}
