# Sécurité

## Signaler une faille

Merci de **ne pas ouvrir d'issue publique**. Utilisez le [signalement privé](https://github.com/librasoft-fr/perpetual-calendar/security/advisories/new) de GitHub, en décrivant la faille et la façon de la reproduire.

Seule la dernière version publiée reçoit des correctifs. Le projet est fourni sans garantie (voir [LICENSE](LICENSE)) : aucun délai de réponse n'est promis.

## Ce qu'il faut savoir

- L'application n'a ni compte, ni base de données, ni traceur. Le thème choisi et la fermeture de la bannière d'installation restent dans le navigateur.
- Le navigateur interroge directement `calendrier.api.gouv.fr` et `data.education.gouv.fr`, qui voient donc l'adresse IP du visiteur.
