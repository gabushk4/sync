# Architecture & Engineering Decisions

## YYYY-MM-DD — Initial Stack Setup (**Template**)
- **Context:** Setting up Expo mobile client + Node.js backend.
- **Decision:** Use Expo Router, TypeScript strict mode, and Zod validation.
- **Consequences:** Shared types live in `/packages/shared` (or `/types`).

## 2026-11-19 - Le passage de la date courante au formulaire de création d'évènement
- **Context:** En appuyant sur le FAB + de la home page on tombe sur le formulaire de création d'évènement et la date courante affichée y est passée. Cependant, si on visualise une date antérieure a la date d'aujourd'hui, il nous ait renvoyé une erreur comme quoi on ne peut créer dans le passé.
- **Decision:** La date minimale acceptée devrait être la date d'aujourdhui a l'heure du touché sur le + avec une heure additionné. Ainsi, si on lui passe une date antérieure, le formulaire change pour une date valide ; étant la date d'aujourd'hui à une heure plus tard que l'heure de l'horloge système.
- **Conséquence:** Si l'usager visualise une date considérée comme étant dans le passé, le formulaire d'ajout doit être au courant de l'heure présente. Il doit alors valider et gérer le input depuis un localSearchParams. 

## 2026-11-20 - Animation du tutoriel
- **Contexte :** Les changements d'étape déplaçaient immédiatement la bulle et la découpe SVG du spotlight ne suivait pas ses valeurs Reanimated.
- **Décision :** Animer les coordonnées de la bulle avec Reanimated, piloter les attributs du masque SVG avec `useAnimatedProps`, et appliquer un fondu entrant/sortant au texte lors du changement d'explication.
- **Fichiers impactés :** `components/TutorielEcran.tsx`, `components/spotlightOverlay.tsx`.

## 2026-11-20 - Suppression des animations de position inter-page du tutoriel
- **Contexte :** Lors d'un changement de route, la cible du spotlight et la bulle peuvent se retrouver à une autre position sans que le déplacement entre les deux pages soit souhaitable.
- **Décision :** Utiliser le `pathname` Expo Router comme frontière d'animation : repositionner la bulle immédiatement, et remonter le spotlight à chaque changement de route. Conserver les animations lorsque la route reste la même.
- **Fichiers impactés :** `components/TutorielEcran.tsx`.

## 2026-11-20 - Animations limitées aux explications d'une même étape
- **Contexte :** Le tutoriel change d'écran à chaque étape ; une mesure tardive de la cible pouvait encore déplacer la bulle pendant la transition de page.
- **Décision :** N'animer les positions que lorsque l'index d'explication change sans changement de route ni d'étape. Appliquer directement les nouvelles positions pour les changements d'étape, de route et les mesures.
- **Fichiers impactés :** `components/TutorielEcran.tsx`, `components/spotlightOverlay.tsx`.

## 2026-11-21 - Séparation des styles statiques et dynamiques
- **Contexte :** Les styles de `PagesGlissables` mélangeaient les valeurs statiques avec celles provenant du contexte et des mesures, et certains objets étaient définis directement dans le JSX.
- **Décision :** Déclarer les styles statiques au niveau du module avec `StyleSheet.create`. Construire dans le composant un objet nommé pour les styles dépendant du contexte, des props, de l'état ou du layout, puis le combiner aux styles statiques. Utiliser `useMemo` lorsque la stabilité de la référence est utile, sans mémoïser systématiquement tous les styles.
- **Fichiers impactés :** `components/pagesGlissables.tsx`, `.agents/skills/vercel-react-native-skills/AGENTS.md`, `.agents/skills/vercel-react-native-skills/SKILL.md`.

## 2026-11-21 - Rafraîchissement du spotlight après défilement des onglets
- **Contexte :** La mesure initiale du tutoriel ne suivait pas la position d'une cible lorsque la barre des onglets défilait.
- **Décision :** Utiliser un événement dédié émis en fin de défilement pour remesurer la cible active; nettoyer l'abonnement et invalider les mesures asynchrones devenues obsolètes.
- **Fichiers impactés :** `components/pagesGlissables.tsx`, `components/TutorielEcran.tsx`, `events/mesureSpotlightEvents.ts`.

## 2026-11-21 - Coordonnées du spotlight relatives à son calque
- **Contexte :** La cible mesurée dans la fenêtre pouvait être décalée par rapport au calque plein écran du tutoriel.
- **Décision :** Mesurer aussi l'origine du calque et soustraire cette origine aux coordonnées fenêtre de la cible.
- **Fichiers impactés :** `components/TutorielEcran.tsx`.

## 2026-11-21 - Mesure après la transition de création
- **Contexte :** La mesure initiale du spotlight pouvait se faire avant la fin de l'animation d'entrée de l'écran `create`.
- **Décision :** Émettre une nouvelle demande de mesure à l'événement `transitionEnd` de l'écran natif, uniquement pour une transition d'entrée.
- **Fichiers impactés :** `app/(tabs)/home/create.tsx`, `events/mesureSpotlightEvents.ts`.

## 2026-11-21 - Fondu entrant du voile du spotlight
- **Contexte :** L'assombrissement apparaissait brusquement au montage du spotlight.
- **Décision :** Animer l'opacité du rectangle SVG du voile avec Reanimated, sans modifier la géométrie du trou ni les bloqueurs tactiles.
- **Fichiers impactés :** `components/spotlightOverlay.tsx`.

## 2026-11-21 - Opacité du voile sur une vue native
- **Contexte :** L'animation de l'opacité comme propriété SVG pouvait invalider le dessin du masque à chaque frame.
- **Décision :** Appliquer le fondu sur une `Animated.View` native enveloppant le SVG, en laissant le masque SVG statique hors du fondu.
- **Fichiers impactés :** `components/spotlightOverlay.tsx`.

## 2026-11-21 - Fondu du voile limité aux changements d'étape et d'écran
- **Contexte :** La cible du spotlight peut disparaître momentanément pendant sa mesure, ce qui remontait le composant et relançait son fondu au milieu d'une même étape.
- **Décision :** Ne lancer le fondu qu'à la première apparition et lors d'un changement de route ou d'étape; réafficher le voile sans animation si la cible revient dans le même contexte.
- **Fichiers impactés :** `components/TutorielEcran.tsx`, `components/spotlightOverlay.tsx`.

## 2026-11-22 - Abstractions de composants dans `abstractions/`
- **Contexte :** Les styles et comportements des composants de base (Touchables, inputs, switch, QR code, etc.) étaient dupliqués dans plusieurs fichiers, sans homogénéité visuelle ni de comportement.
- **Décision :** Développer des abstractions réutilisables dans le dossier `abstractions/` (ex: `touchableOpacityAbs.tsx`, `textInputAbs.tsx`, `switchAbs.tsx`, `toastAbs.tsx`, etc.) pour homogénéiser les styles et comportements des composants à travers l'app.
- **Conséquences :** Tout nouveau composant doit préférer les abstractions existantes avant d'en créer un nouveau. Les fichiers impactés sont dans `abstractions/` et les composants qui les utilisent.

## 2026-11-22 - Animation continue des indicateurs du slideshow
- **Contexte :** Les indicateurs du slideshow devaient changer de couleur selon la page active et suivre progressivement le défilement.
- **Décision :** Utiliser une SharedValue Reanimated pour la page active, l'interpoler avec les couleurs `secondary` et `muted`, et mettre à jour cette valeur pendant le scroll ainsi qu'à la fin du mouvement.
- **Fichiers impactés :** `components/SlideshowIntro.tsx`.

## 2026-11-22 - Transition de largeur de MainBtn
- **Contexte :** Le libellé de `MainBtn` varie selon l'étape et la langue, ce qui fait changer sa largeur brusquement.
- **Décision :** Animer le layout de `MainBtn` avec `LinearTransition`, en conservant sa largeur intrinsèque au contenu.
- **Fichiers impactés :** `abstractions/touchableOpacityAbs.tsx`.

## 2026-11-22 - Rejouer le tutoriel depuis les réglages
- Après avoir terminé le tutoriel, le membre devait pouvoir le relancer sans réinitialiser manuellement le stockage.
- **Décision :** Ajouter une ligne lien dans les réglages qui réinitialise la clé persistée et l'état du contexte afin que le slideshow réapparaisse immédiatement.
- **Conséquences :** `app/(tabs)/profile/settings/index.tsx`, `contextes/contexteTutoriel.tsx`, `types/settings.ts`.

## 2026-12-02 - Remplacement de la galerie maison (expo-media-library) par le sélecteur système (expo-image-picker)
- **Contexte :** Google Play a rejeté l'envoi (HTTP 403) : les permissions photo/vidéo (`READ_MEDIA_IMAGES` / `READ_MEDIA_VIDEO`) exigent une déclaration de « fonctionnalité principale » que l'app ne peut pas justifier (calendrier de temps libres). La galerie maison (`expo-media-library/legacy`) demandait ces permissions.
- **Décision :** Supprimer toute dépendance aux permissions médias : utiliser le sélecteur système (`ImagePicker.launchImageLibraryAsync`, Photo Picker Android / PHPicker iOS, aucune permission requise), retirer `expo-media-library` du projet, et bloquer `READ_MEDIA_IMAGES`, `READ_MEDIA_VIDEO`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE` via `expo.android.blockedPermissions`.
- **Conséquences :** `components/galeriePhotos.tsx` supprimé ; `components/selecteurPhotos.tsx` devient le seul flux d'ajout de photos (picker système → `preparerPhoto` via `ImageManipulator`, JPEG q0.7, côté max 2048 → `PhotoAEnvoyer` inchangé). `app.json` : plugin `expo-image-picker` ajouté (photosPermission/cameraPermission conservés, CAMERA maintenu pour le scan QR), entrée `expo-media-library` retirée. Aucun appel à `requestMediaLibraryPermissionsAsync`/`requestPermissionsAsync` avant le picker.
- **Note :** le plugin `expo-image-picker` n'ajoute pas les permissions Android médias en lecture seule ; `blockedPermissions` (via `tools:node="remove"`) est le canal officiel pour retirer celles des librairies. Le manifeste fusionné généré par prebuild ne montre plus aucune permission `READ_MEDIA_*` / `READ_EXTERNAL_STORAGE` / `WRITE_EXTERNAL_STORAGE` (CAMERA et RECORD_AUDIO conservés, utilisés).
