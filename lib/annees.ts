/* ------------------------------------------------------------------
   Contenu du musée : une entrée par année, de 2006 à 2046.
   - ere 'reel'  : souvenir réel (2006 → 2026)
   - ere 'futur' : futur aperçu lors du voyage (2027 → 2046)
   Pour ajouter / modifier un évènement, il suffit d'éditer ce fichier.
------------------------------------------------------------------- */

export type Forme = 'sphere' | 'tore' | 'cube' | 'cone' | 'icosa' | 'noeud' | 'cylindre' | 'octa';

export type Evenement = {
  titre: string;
  texte: string;
  icone: string; // emoji affiché sur le panneau
  forme: Forme; // objet 3D posé sur le socle
};

export type Annee = {
  annee: number;
  ere: 'reel' | 'futur';
  salle: string; // nom de la salle d'exposition
  evenements: Evenement[];
};

const r = (annee: number, salle: string, evenements: Evenement[]): Annee => ({ annee, ere: 'reel', salle, evenements });
const f = (annee: number, salle: string, evenements: Evenement[]): Annee => ({ annee, ere: 'futur', salle, evenements });

export const ANNEES: Annee[] = [
  r(2006, 'Salle du partage', [
    { titre: 'Le web devient social', texte: "Twitter est lancé et YouTube est racheté par Google : chacun peut désormais publier et partager à l'échelle du monde.", icone: '🌐', forme: 'sphere' },
    { titre: 'Pluton change de statut', texte: "Les astronomes redéfinissent le mot « planète » : la science accepte de se corriger elle-même.", icone: '🪐', forme: 'tore' },
  ]),
  r(2007, 'Salle des poches connectées', [
    { titre: 'Le smartphone tactile', texte: "Un ordinateur tient désormais dans la poche : la communication, la photo et la carte du monde deviennent mobiles.", icone: '📱', forme: 'cube' },
    { titre: "La première Nuit de l'Info", texte: "Des étudiants codent toute une nuit pour des causes utiles. Vingt éditions plus tard, vous y êtes.", icone: '🌙', forme: 'icosa' },
  ]),
  r(2008, 'Salle des particules', [
    { titre: 'Le Grand collisionneur de hadrons', texte: "Au CERN, le plus grand instrument scientifique jamais construit fait circuler ses premiers faisceaux.", icone: '⚛️', forme: 'tore' },
  ]),
  r(2009, 'Salle des autres mondes', [
    { titre: 'Le télescope Kepler', texte: "Kepler part chasser les exoplanètes. Il en découvrira des milliers : nous ne sommes pas seuls à avoir un soleil.", icone: '🔭', forme: 'sphere' },
  ]),
  r(2010, 'Salle du vivant', [
    { titre: 'Une cellule au génome synthétique', texte: "Des chercheurs font fonctionner une bactérie avec un génome entièrement écrit par ordinateur.", icone: '🧬', forme: 'noeud' },
  ]),
  r(2011, 'Salle des machines pensantes', [
    { titre: 'Une IA gagne un jeu de culture générale', texte: "Le programme Watson bat les champions du jeu télévisé Jeopardy! en comprenant des questions en langage naturel.", icone: '🤖', forme: 'octa' },
  ]),
  r(2012, 'Salle des grandes découvertes', [
    { titre: 'CRISPR-Cas9', texte: "Des « ciseaux génétiques » permettent de modifier l'ADN avec une précision inédite.", icone: '✂️', forme: 'noeud' },
    { titre: 'Le boson de Higgs', texte: "Le CERN confirme l'existence de la particule qui donne leur masse aux autres.", icone: '✨', forme: 'icosa' },
    { titre: 'Curiosity sur Mars', texte: "Un robot de la taille d'une voiture se pose sur Mars pour chercher les traces d'un passé habitable.", icone: '🚙', forme: 'cube' },
  ]),
  r(2013, 'Salle de l’assiette', [
    { titre: 'Le premier steak cultivé', texte: "Un burger fabriqué à partir de cellules cultivées en laboratoire est dégusté pour la première fois.", icone: '🍔', forme: 'cylindre' },
  ]),
  r(2014, 'Salle des comètes', [
    { titre: 'Philae se pose sur une comète', texte: "La mission européenne Rosetta dépose un robot sur la comète 67P, à 500 millions de km de la Terre.", icone: '☄️', forme: 'icosa' },
  ]),
  r(2015, 'Salle du climat', [
    { titre: "L'Accord de Paris", texte: "Près de 200 pays s'engagent ensemble pour limiter le réchauffement climatique.", icone: '🌍', forme: 'sphere' },
    { titre: 'La fusée qui revient', texte: "Pour la première fois, l'étage d'une fusée orbitale revient se poser debout : l'espace devient réutilisable.", icone: '🚀', forme: 'cone' },
  ]),
  r(2016, 'Salle des ondes', [
    { titre: 'Les ondes gravitationnelles', texte: "Annonce historique : on « entend » la collision de deux trous noirs, comme l'avait prédit Einstein.", icone: '〰️', forme: 'tore' },
    { titre: 'AlphaGo', texte: "Une IA bat l'un des meilleurs joueurs du monde au jeu de go, réputé imprenable pour les machines.", icone: '⚫', forme: 'sphere' },
  ]),
  r(2017, 'Salle des étoiles mortes', [
    { titre: 'La collision de deux étoiles à neutrons', texte: "Observée à la fois en ondes gravitationnelles et en lumière : on comprend d'où vient l'or de l'Univers.", icone: '🌟', forme: 'octa' },
  ]),
  r(2018, 'Salle de la jeunesse', [
    { titre: 'Les grèves pour le climat', texte: "Une lycéenne fait grève devant son parlement ; des millions de jeunes la rejoignent dans le monde entier.", icone: '✊', forme: 'cylindre' },
  ]),
  r(2019, 'Salle de l’invisible', [
    { titre: "La première image d'un trou noir", texte: "Un réseau mondial de radiotélescopes photographie l'ombre d'un trou noir.", icone: '🕳️', forme: 'tore' },
  ]),
  r(2020, 'Salle de la résilience', [
    { titre: 'Vaccins à ARN messager', texte: "Un vaccin est conçu, testé et déployé en moins d'un an face à une pandémie mondiale.", icone: '💉', forme: 'cylindre' },
    { titre: 'AlphaFold', texte: "Une IA prédit la forme des protéines, une énigme de la biologie vieille de 50 ans.", icone: '🧩', forme: 'noeud' },
  ]),
  r(2021, 'Salle du ciel martien', [
    { titre: 'Un hélicoptère vole sur Mars', texte: "Ingenuity réalise le premier vol motorisé sur une autre planète.", icone: '🚁', forme: 'octa' },
  ]),
  r(2022, 'Salle des premières lumières', [
    { titre: 'Le télescope James Webb', texte: "Ses premières images révèlent des galaxies vieilles de plus de 13 milliards d'années.", icone: '🔭', forme: 'icosa' },
    { titre: 'Dévier un astéroïde', texte: "La sonde DART percute un astéroïde et modifie sa trajectoire : la défense planétaire devient réelle.", icone: '🎯', forme: 'sphere' },
    { titre: 'Allumer une étoile', texte: "Pour la première fois, une réaction de fusion produit plus d'énergie qu'elle n'en reçoit du laser.", icone: '☀️', forme: 'sphere' },
  ]),
  r(2023, 'Salle des assistants', [
    { titre: "L'IA générative au quotidien", texte: "Des assistants capables d'écrire, traduire et créer entrent dans la vie de millions de personnes.", icone: '💬', forme: 'cube' },
    { titre: 'Une thérapie CRISPR approuvée', texte: "Pour la première fois, un traitement par édition du génome est autorisé contre une maladie du sang.", icone: '🩸', forme: 'noeud' },
  ]),
  r(2024, 'Salle de Paris', [
    { titre: 'Les Jeux de Paris', texte: "Jeux olympiques et paralympiques réunissent le monde autour du sport et de l'inclusion.", icone: '🏅', forme: 'tore' },
    { titre: 'Notre-Dame renaît', texte: "Cinq ans après l'incendie, la cathédrale rouvre grâce au savoir-faire de milliers d'artisans.", icone: '⛪', forme: 'cone' },
  ]),
  r(2025, 'Salle du grand relevé', [
    { titre: "L'observatoire Vera Rubin", texte: "Ses premières images lancent un film de dix ans du ciel austral, pour cartographier l'Univers en mouvement.", icone: '🌌', forme: 'icosa' },
  ]),
  r(2026, 'Salle du présent — vous êtes ici', [
    { titre: 'Retour vers la Lune', texte: "Quatre astronautes refont le tour de la Lune, une première depuis plus de cinquante ans.", icone: '🌕', forme: 'sphere' },
    { titre: "La 20e Nuit de l'Info", texte: "Des Nuitudiants reviennent du futur et décident de construire ce musée. C'est vous.", icone: '🌙', forme: 'icosa' },
  ]),

  /* ----------------------- Le futur aperçu ----------------------- */
  f(2027, 'Salle de la vigilance', [
    { titre: 'Alerte pour tous', texte: "Chaque habitant de la planète est couvert par un système d'alerte précoce aux catastrophes naturelles.", icone: '📡', forme: 'cone' },
  ]),
  f(2028, 'Salle de l’immunité', [
    { titre: 'Le vaccin universel contre la grippe', texte: "Une seule injection protège contre toutes les souches de grippe pendant dix ans.", icone: '🛡️', forme: 'octa' },
  ]),
  f(2029, 'Salle quantique', [
    { titre: 'Le calcul quantique utile', texte: "Un ordinateur quantique sans erreurs conçoit un catalyseur qui divise par dix l'énergie des engrais.", icone: '🧊', forme: 'cube' },
  ]),
  f(2030, 'Salle des étés de feu', [
    { titre: 'Les étés de feu', texte: "Après des canicules record, des dizaines de pays relient leurs réseaux d'énergie et s'entraident. L'humanité rebondit.", icone: '🔥', forme: 'cone' },
  ]),
  f(2031, 'Salle du soin', [
    { titre: 'Diagnostic IA en 30 secondes', texte: "Un scanner de poche détecte plus de 200 maladies à partir d'une simple photo.", icone: '🩺', forme: 'sphere' },
  ]),
  f(2032, 'Salle du plastique dévoré', [
    { titre: 'Le recyclage infini', texte: "Des enzymes industrielles décomposent n'importe quel plastique en briques neuves, encore et encore.", icone: '♻️', forme: 'tore' },
  ]),
  f(2033, 'Salle des moustiques', [
    { titre: 'Le paludisme recule de 90 %', texte: "Vaccins, moustiquaires intelligentes et suivi par satellite font reculer la maladie la plus meurtrière de l'histoire.", icone: '🦟', forme: 'icosa' },
  ]),
  f(2034, 'Salle des villes-forêts', [
    { titre: 'Les villes éponges', texte: "Toits végétaux et sols perméables rafraîchissent les villes de 4 °C et rendent les fleuves baignables.", icone: '🌳', forme: 'cone' },
  ]),
  f(2035, 'Salle du soleil de nuit', [
    { titre: 'Le soleil de nuit', texte: "Des batteries à sels fondus rendent l'énergie solaire disponible 24h/24 dans des villes entières.", icone: '🔋', forme: 'cylindre' },
  ]),
  f(2036, 'Salle de l’étoile domestiquée', [
    { titre: 'La fusion sur le réseau', texte: "Un réacteur à fusion injecte pour la première fois de l'électricité sur le réseau, pendant un an sans interruption.", icone: '☀️', forme: 'tore' },
  ]),
  f(2037, 'Salle des voix retrouvées', [
    { titre: 'Les interfaces neuronales rendent la parole', texte: "Des implants permettent aux personnes paralysées de parler et d'écrire à la vitesse de la pensée.", icone: '🧠', forme: 'noeud' },
  ]),
  f(2038, 'Salle de Babel', [
    { titre: 'Le traducteur universel', texte: "Une oreillette traduit en direct plus de 6000 langues, y compris les plus rares.", icone: '🗣️', forme: 'sphere' },
  ]),
  f(2039, 'Salle de la planète rouge', [
    { titre: 'Premiers pas sur Mars', texte: "Une équipe internationale de six astronautes pose le pied sur Mars et y reste 500 jours.", icone: '👣', forme: 'sphere' },
  ]),
  f(2040, 'Salle des océans', [
    { titre: 'Les récifs repoussent', texte: "Un tiers des océans est protégé ; des coraux résistants à la chaleur repeuplent les récifs.", icone: '🐠', forme: 'icosa' },
  ]),
  f(2041, 'Salle de l’école-monde', [
    { titre: "L'école ouverte à chaque enfant", texte: "Grâce à des satellites et à des tablettes solaires, tous les enfants du monde ont accès à une éducation gratuite.", icone: '📚', forme: 'cube' },
  ]),
  f(2042, 'Salle lunaire', [
    { titre: 'Base lunaire habitée', texte: "Une base permanente, alimentée par la glace d'eau du pôle sud lunaire, accueille ses premiers résidents.", icone: '🏠', forme: 'cylindre' },
  ]),
  f(2043, 'Salle de la guérison', [
    { titre: 'Des vaccins contre le cancer', texte: "Des vaccins à ARN conçus pour chaque patient rendent la plupart des cancers guérissables.", icone: '🎗️', forme: 'octa' },
  ]),
  f(2044, 'Salle de la courbe', [
    { titre: 'La courbe du CO₂ s’inverse', texte: "Pour la première fois depuis deux siècles, la concentration de CO₂ dans l'atmosphère commence à baisser.", icone: '📉', forme: 'cone' },
  ]),
  f(2045, 'Salle des communs', [
    { titre: 'Le pacte des communs numériques', texte: "Logiciels, savoirs et modèles d'IA d'intérêt général deviennent un bien commun, libre et sobre.", icone: '🤝', forme: 'noeud' },
  ]),
  f(2046, 'Salle d’honneur', [
    { titre: 'Le musée ouvre ses portes', texte: "Vingt ans de réussites sont enfin exposés. À vous de construire la suite.", icone: '🏛️', forme: 'icosa' },
  ]),
];

export const ANNEE_PRESENT = 2026;

export const couleurEre = (ere: Annee['ere']) => (ere === 'reel' ? '#4cc9f0' : '#ff5ca8');
export const libelleEre = (ere: Annee['ere']) => (ere === 'reel' ? 'Souvenir réel' : 'Futur aperçu');
