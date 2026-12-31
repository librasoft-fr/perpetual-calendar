# Calendrier perpétuel français

[![CI](https://github.com/librasoft-fr/perpetual-calendar/actions/workflows/ci.yml/badge.svg)](https://github.com/librasoft-fr/perpetual-calendar/actions/workflows/ci.yml)
[![Format des API](https://github.com/librasoft-fr/perpetual-calendar/actions/workflows/api-check.yml/badge.svg)](https://github.com/librasoft-fr/perpetual-calendar/actions/workflows/api-check.yml)
[![Licence MIT](https://img.shields.io/badge/licence-MIT-blue.svg)](LICENSE)

Application web affichant un calendrier perpétuel français sur six mois (semestre), avec jours fériés officiels, vacances scolaires par zone, et numéros de semaine ISO 8601.

*A French perpetual calendar: six months at a glance, with official public holidays, school holidays by zone and ISO 8601 week numbers. Plain JavaScript, no build step.*

| Bureau | Mobile |
|---|---|
| ![Six mois côte à côte, avec les vacances des zones A, B et C](docs/desktop.webp) | ![Un mois par écran, en thème sombre](docs/mobile.webp) |

## Fonctionnalités

- **Vue semestrielle** : six mois en colonnes (janvier–juin ou juillet–décembre)
- **Navigation** : semestre précédent/suivant, sélection directe de l'année et du semestre, bouton « Aujourd'hui », raccourcis clavier (←/→)
- **URL partageable** : `#year=2026&semester=2&zone=A`
- **Jours fériés** : données officielles de [calendrier.api.gouv.fr](https://calendrier.api.gouv.fr) (métropole)
- **Vacances scolaires** : données du [ministère de l'Éducation nationale](https://data.education.gouv.fr), zones A/B/C ou toutes zones, dédoublonnage par académie, pagination automatique
- **Semaines ISO 8601** : numéro affiché sur les lundis, année ISO indiquée si différente de l'année civile
- **Mise en évidence** : aujourd'hui (fuseau Europe/Paris), samedis, dimanches, jours fériés, vacances scolaires — cumulable
- **Zones de vacances** : une couleur et une bande par zone (A, B, C), côte à côte sans chevauchement ; récapitulatif par zone avec les académies concernées
- **Thème clair / sombre** : suit le système par défaut, bouton de bascule en haut à droite, choix mémorisé
- **Application installable (PWA)** : installation proposée sur mobile, consultation hors ligne des semestres déjà affichés
- **Mobile** : un mois par écran (balayage ou onglets toujours visibles), ouverture sur le jour courant, vacances du mois nommées en tête
- **Impression** optimisée
- **Accessibilité** : navigation clavier, attributs ARIA, infobulles, légende

## Démarrage rapide

### Avec Docker (recommandé)

```bash
docker compose up web
```

L'application est accessible sur [http://localhost:3000](http://localhost:3000).

### Sans Docker

Avec Node.js 20 ou plus récent :

```bash
npm ci
npm start
```

Le port se change avec la variable `PORT` (3000 par défaut). L'application n'est faite que de fichiers statiques : n'importe quel serveur web peut aussi servir le dossier `src/`, à la racine d'un domaine et en HTTPS pour l'installation sur mobile.

## Tests

### Tests unitaires et d'intégration

```bash
# Via Docker
docker compose run --rm test

# Sans Docker
npm test
```

### Vérification des types

Le code est en JavaScript, les types sont décrits en JSDoc et contrôlés par TypeScript, sans étape de build.

```bash
npm run typecheck
```

### Tests E2E (Playwright)

```bash
# Via Docker (nécessite que le service web soit démarré)
docker compose up web -d
docker compose run --rm e2e

# Sans Docker
npx playwright install --with-deps chromium
npx playwright test
```

## Architecture

```
├── src/
│   ├── index.html          Page principale
│   ├── manifest.webmanifest Manifeste PWA
│   ├── sw.js                Service worker (réseau d'abord, cache en secours)
│   ├── icons/               Icônes de l'application
│   ├── css/style.css        Styles (thème clair/sombre)
│   ├── data/
│   │   └── saints.json      Fêtes/saints du jour (source communautaire, nettoyée)
│   └── js/
│       ├── app.js           Point d'entrée : état, navigation, événements
│       ├── calendar.js      Calculs de dates (semaines ISO, années bissextiles)
│       ├── api.js           Appels aux API officielles (fériés, vacances scolaires)
│       ├── zones.js         Vacances par zone et académies
│       ├── saints.js        Chargement des fêtes/saints du jour
│       ├── calendar-view.js Affichage de la grille des six mois
│       ├── holiday-panel.js Affichage du récapitulatif des fériés et vacances
│       ├── dom.js           Création et accès aux éléments HTML
│       ├── storage.js       Préférences gardées dans le navigateur
│       ├── theme.js         Bascule du thème clair/sombre
│       ├── mobile.js        Affichage mois par mois sur petit écran
│       └── install.js       Service worker et bannière d'installation
├── scripts/                 Contrôle du format des API, ouverture d'issues
├── tests/
│   ├── unit/                Tests unitaires (Vitest)
│   ├── integration/         Tests des appels aux API (Vitest)
│   └── e2e/                 Tests dans le navigateur (Playwright)
├── .github/                 Intégration continue, contrôles hebdomadaires, modèles
├── server.js                Serveur Express (fichiers statiques)
├── compose.yaml             Services Docker (web, test, e2e)
├── Dockerfile               Image Node 20 Alpine
├── tsconfig.json            Contrôle des types (JSDoc)
└── package.json
```

## Sources de données

| Donnée | Source | Couverture |
|--------|--------|------------|
| Jours fériés | [calendrier.api.gouv.fr](https://api.gouv.fr/les-api/jours-feries) | Métropole, années couvertes par l'API (2000 à 2031 fin 2026). Répond 404 hors couverture. |
| Vacances scolaires | [data.education.gouv.fr](https://www.data.gouv.fr/dataservices/api-calendrier-scolaire) | Zones A/B/C, années scolaires publiées par le ministère. |
| Saints / fêtes du jour | [Les saints et fêtes du calendrier](https://www.data.gouv.fr/datasets/les-saints-et-fetes-du-calendrier) (Licence Ouverte, contributeur : UnExtraterrestres Delespace) | 366 jours couverts (y compris 29 février). Source communautaire, **non officielle**. Cinq libellés à encodage corrompu ont été corrigés ou écartés lors de l'intégration. |

### Contrôles hebdomadaires

Chaque lundi, une [action GitHub](.github/workflows/api-check.yml) interroge les deux API officielles avec les mêmes requêtes que l'application et vérifie le format des réponses. S'il ne convient plus, elle ouvre automatiquement une issue `api-format`. Une simple panne d'une API fait échouer le contrôle sans ouvrir d'issue. Pour le lancer à la main :

```bash
npm run check:apis
```

Une [seconde action](.github/workflows/dependency-check.yml) cherche les failles connues dans les dépendances avec `npm audit` et ouvre une issue `vulnerability` si elle en trouve.

## Limites connues

- Les **jours fériés** et **vacances scolaires** dépendent des API gouvernementales. Pour les années non couvertes, le calendrier reste fonctionnel mais affiche un avertissement.
- Les **saints/fêtes du jour** proviennent d'un jeu de données communautaire publié sur data.gouv.fr sous Licence Ouverte (contributeur tiers « UnExtraterrestres Delespace »). Cette source n'est **pas officielle** et n'est pas produite par l'État. Cinq libellés présentant un encodage corrompu (ex. `Noà«l`) ont été corrigés ou écartés. La couverture est de 366 jours (y compris le 29 février).
- **Installation sur mobile** : aucun navigateur n'autorise une installation sans action de l'utilisateur. Sur Android (Chrome), une bannière propose l'installation en un geste ; sur iOS, elle explique le passage par Partager → « Sur l'écran d'accueil ». HTTPS est requis.
- La détection de la date du jour utilise le fuseau `Europe/Paris`.

## Contribuer

Les signalements et les propositions sont bienvenus : voir [CONTRIBUTING.md](CONTRIBUTING.md). Les changements de chaque version sont dans [CHANGELOG.md](CHANGELOG.md).

## Licence

© 2026 [Librasoft](https://github.com/librasoft-fr). Code publié sous [licence MIT](LICENSE) : utilisation, modification et redistribution libres, y compris commerciales, à condition de conserver la mention de l'auteur. **Le logiciel est fourni « en l'état », sans aucune garantie**, notamment sur l'exactitude des dates affichées.

Les données gardent leur propre licence : `src/data/saints.json` est adapté du jeu « Les saints et fêtes du calendrier » (contributeur : UnExtraterrestres Delespace, [Licence Ouverte](https://www.etalab.gouv.fr/licence-ouverte-open-licence/)). Les jours fériés et les vacances scolaires sont chargés depuis les API officielles et ne sont pas redistribués ici.
