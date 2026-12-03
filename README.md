# Musée des réussites de l'Humanité · 2006 → 2046

Nuit de l'Info 2026. Un musée en 3D à la première personne : on avance dans le **Couloir du Temps**, où chaque écran est une année. On se place devant un écran et on se **téléporte** dans la salle de cette année pour y découvrir ses réussites.

## Lancer

```bash
npm install
npm run dev
```

Ouvrir http://localhost:3000 (redirige vers `/musee`).

## Commandes

| Action | Touche |
| --- | --- |
| Regarder | souris (clic pour verrouiller), ou glisser, ou flèches ← → |
| Marcher | ZQSD / WASD / flèches ↑ ↓ — `Maj` pour courir |
| Se téléporter dans l'année visée | `E`, `Entrée` ou clic |
| Retour au couloir | `R` ou portail doré |
| Année précédente / suivante | `P` / `N` ou portails latéraux |
| Carte du temps (téléportation directe) | `M` |
| Voix (synthèse vocale) | `V` |

Le bouton **✨ Réaliste / ⚡ Léger** passe d'un rendu réaliste (reflets du sol, ombres, bloom, tone mapping filmique) à un rendu léger pour les machines modestes.

La **version texte** (bouton ♿) présente tout le musée sans 3D, pour le clavier, les lecteurs d'écran et les petits appareils. `prefers-reduced-motion` est respecté.

## Où modifier quoi

- `lib/annees.ts` : **tout le contenu** (années, salles, évènements, icônes, formes 3D). Ajoutez un évènement ici, il apparaît partout : écran, salle, carte, version texte.
- `components/musee/Hall.tsx` : le Couloir du Temps (écrans, bandeaux, ligne du temps).
- `components/musee/SalleAnnee.tsx` : la salle d'une année (socles, panneaux, portails).
- `components/musee/Musee.tsx` : état global, téléportation, HUD, clavier.
- `components/musee/Interfaces.tsx` : effet de téléportation, carte du temps, version texte.
- `components/musee/textures.ts` : tous les visuels dessinés sur canvas (aucune image à charger).
