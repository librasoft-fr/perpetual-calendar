# Contribuer

Merci de votre intérêt ! Les signalements de problèmes, les idées et les corrections sont les bienvenus.

## Signaler un problème ou proposer une idée

Ouvrez une [issue](https://github.com/librasoft-fr/perpetual-calendar/issues/new/choose). Pour une date fausse, indiquez la fin de l'adresse affichée par l'application (`#year=2026&semester=2&zone=A`).

Une faille de sécurité ne se signale pas dans une issue : voir [SECURITY.md](SECURITY.md).

## Proposer une modification

1. Pour un changement important, ouvrez d'abord une issue afin d'en discuter.
2. Créez une branche depuis `main`, puis installez le projet avec `npm ci` (Node.js 20 ou plus récent).
3. Vérifiez votre travail :

   ```bash
   npm run typecheck
   npm test
   npx playwright install --with-deps chromium   # la première fois
   npm run test:e2e
   ```

4. Ouvrez une pull request.

## Principes du code

- **Simple avant tout** : du JavaScript natif, sans framework ni étape de build. Une nouvelle dépendance doit être vraiment nécessaire.
- **Factoriser ce qui se répète réellement**, pas par anticipation.
- **Types en JSDoc** sur les fonctions, contrôlés par TypeScript.
- **Code et commentaires en anglais**, interface et documentation en français. Les commentaires expliquent le pourquoi.
- **Dates** : chaînes `AAAA-MM-JJ` (`2027-01-31` pour le 31 janvier). Dans les fonctions, les mois sont numérotés comme en JavaScript, de 0 (janvier) à 11 (décembre), mais les jours de la semaine vont de 0 (lundi) à 6 (dimanche), alors que JavaScript commence au dimanche.
- Un nouveau module de `src/js/` s'ajoute à la liste de `src/sw.js`, sans quoi l'application ne s'ouvre plus hors ligne (un test le vérifie).

En contribuant, vous acceptez que votre contribution soit publiée sous la [licence MIT](LICENSE) du projet, et vous vous engagez à respecter le [code de conduite](CODE_OF_CONDUCT.md).
