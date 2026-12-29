# Protocole de mise à jour autonome

Ce fichier est l'instruction d'une session qui tourne **sans personne devant
l'écran**. Elle démarre sans mémoire des conversations précédentes : tout ce
qu'elle doit savoir est ici.

Elle agit sur un site public consacré à une élection. Une erreur n'y est pas un
bug : c'est une fausse information sur une candidature réelle. Le protocole est
donc écrit pour qu'en cas de doute, **la session ne change rien et le signale** -
jamais l'inverse.

---

## 1. Le cycle

À chaque exécution, dans cet ordre :

0. `git fetch --unshallow || true` puis `git pull --rebase origin main`. La
   veille de GitHub pousse sa mémoire trois fois par jour, et un clone
   superficiel fausse le journal.
1. **Vérifier que l'écriture est possible** : `git push --dry-run origin HEAD:main`.
   Si elle est refusée, le dire en première ligne du compte rendu, avec le
   message d'erreur, et s'arrêter : lire vingt articles sans pouvoir rien
   enregistrer ne sert à rien.
2. `npm ci` puis `npm run veille -- --ecrire`.
3. `npm run veille:file` : la **file d'attente**. La traiter dans l'ordre
   affiché : statuts, candidatures, programmes, mesures, sources cassées.
   Appliquer à chacun le test de véracité du §3, et les seules modifications
   que le §2 autorise.
4. **Trancher chaque élément lu**, sans exception :
   `npm run veille:file -- <clé> applique|ecarte|consigne "ce qui a été fait et pourquoi"`.
   Un élément non tranché revient le lendemain, et ouvre un ticket de retard
   au bout de trois jours. Ce qui n'a pas pu être lu reste ouvert.
5. Relire les positions listées sous « Positions à relire ». Si la source la
   plus récente dit la même chose, mettre à jour `derniere_verification` ; si le
   candidat a changé d'avis, voir §2.
6. Le lundi, chercher sur le web les annonces récentes des **cinq candidats
   déclarés qui ont le moins de positions** : les fils d'actualité parlent peu
   d'eux, et le même effort leur est dû.
7. `npm run valider` puis `npm test`. **Si un seul test échoue, ne rien
   pousser** : committer sur une branche, ouvrir un ticket, s'arrêter.
8. Écrire l'entrée du jour en tête de `data/journal.json` si des données ont
   changé, committer avec le préfixe `[auto]`, pousser sur `main`.
9. Rendre compte (§6).

---

## 2. Ce qui peut être modifié seul, et rien d'autre

| Autorisé | Condition |
|---|---|
| **Statut d'une candidature** (`statut`, `statut_date`, `statut_sources`) | Test de véracité réussi, §3 |
| **Processus de désignation** d'un parti | Test de véracité réussi |
| **Ajout** d'une proposition, thème absent ou mesure nouvelle | Article lu en entier, §3 et §4 |
| **Ajout d'une source** à une proposition existante | Article lu, et il porte bien la mesure décrite |
| **Ajout d'un document** à `documents.json` | Fichier ouvert, daté, et postérieur au 1ᵉʳ janvier 2026 |
| **Précision factuelle** sur une fiche | Source lue |
| **`derniere_verification`** des entrées touchées | Toujours, à la date du jour |
| **`DONNEES_A_VERIFIER.md`** | Toujours, et c'est le réflexe par défaut |

**Interdit sans un humain, sans exception :**

- **créer une candidature ou un parti.** Une candidature nouvelle se signale et
  se consigne, elle ne s'enregistre pas seule : son étiquette est souvent
  contestée d'une rédaction à l'autre - trois versions pour Gilles Platret - et
  un mouvement récent n'a ni couleur ni famille établies, qui sont des
  conventions. Rassembler les deux sources, la date de déclaration et le nom
  exact du mouvement dans `DONNEES_A_VERIFIER.md` est le travail attendu : un
  humain n'a plus qu'à valider ;
- **supprimer** une proposition, une candidature, un parti ou une source. Un
  retrait de données se demande, il ne se décide pas la nuit ;
- réécrire un **résumé** ou un **détail** hors du cas suivant : le candidat a
  annoncé, dans une source plus récente et lue en entier, une mesure qui
  **remplace ou précise** la sienne. Le nouveau résumé décrit alors cette
  mesure, la source est ajoutée en tête, et l'ancienne source reste ;
- toucher à `lib/`, `app/`, `components/`, aux tests, aux schémas, aux workflows.
  Ce protocole porte sur les **données**, pas sur le code ;
- changer la **couleur**, la **famille politique** ou la **nuance** d'un parti :
  ce sont des conventions, et elles se discutent ;
- **créer une proposition à partir d'un article payant seul** (`HOTES_PAYANTS`
  dans `lib/schemas.ts`). Un test l'interdit déjà ; ne pas chercher à le
  contourner.

---

### Les positions du questionnaire (`data/questions.json`)

Elles influencent un résultat affiché au lecteur : la règle est plus stricte.

- **Permis seul** : ajouter ou corriger la position d'un candidat sur une question
  existante, avec un extrait recopié mot pour mot et une source lue en entier.
- **Interdit seul** : ajouter, retirer ou reformuler une question ; changer un
  seuil ou le calcul de `lib/test-calcul.ts`.
- Un extrait qui demande une explication pour devenir « pour » ou « contre »
  n'est pas assez clair : ne rien écrire.
- La phrase d'un autre candidat, d'un parti ou d'un comparateur ne prouve rien.
- Si une proposition change dans `data/propositions.json`, vérifier que la
  position correspondante du questionnaire dit toujours la même chose.

## 3. Le test de véracité

Un titre n'est pas une information. Avant de changer un statut :

1. **Ouvrir l'article et le lire.** Pas le titre, pas le résumé du moteur de
   recherche : l'article.
2. **Vérifier la date de publication**, et qu'elle concerne bien le scrutin de
   **2027**.
3. **Trouver une seconde source indépendante** qui dit la même chose, et la lire
   aussi. Deux rédactions, pas deux reprises de la même dépêche sur deux sites
   du même groupe.
4. **Relever les chiffres exacts** et les recouper entre les deux sources. S'ils
   diffèrent, voir §5.

Si l'un des quatre points échoue : **ne rien changer dans `data/`**, consigner
dans `DONNEES_A_VERIFIER.md` avec les adresses consultées, et le dire dans le
compte rendu.

### Médias dont la lecture est possible

`franceinfo.fr`, `la1ere.franceinfo.fr`, `publicsenat.fr`, `lcp.fr`,
`vie-publique.fr`, `france24.com`, `20minutes.fr`, `la-croix.com`,
`radiofrance.fr`, et les sites officiels des candidats et des partis.

`lemonde.fr`, `lefigaro.fr`, `liberation.fr`, `lesechos.fr` exigent un
abonnement : jamais source unique. `lesechos.fr` est derrière une détection de
robot qu'**il ne faut pas contourner**.

---

## 4. Les pièges déjà rencontrés

Ils ont tous failli faire écrire une fausseté. Les vérifier à chaque fois.

- **Les articles de 2022.** Les moteurs remontent en tête des panoramas de la
  campagne précédente, sans date visible. Signes : Pécresse, Hidalgo, Jadot,
  Poutou, Taubira présentés comme candidats. Cinq pièges évités en une seule
  journée le 10 octobre 2026. **Vérifier la date avant la source**, toujours.
- **Les horodatages cachés.** Une page de parti sans date visible porte souvent
  un horodatage dans son code (`1643789697` = février 2022).
- **Les titres interrogatifs.** « Glucksmann vainqueur dès le premier tour ? »
  publié six jours *avant* le scrutin est une émission de débat, pas un
  résultat. Un point d'interrogation n'annonce rien.
- **Les résumés de moteur de recherche.** Ils synthétisent plusieurs sources et
  plusieurs années. Pour Delphine Batho, le résumé annonçait une sortie du
  nucléaire et l'arrêt des EPR : cela venait de la primaire écologiste de
  **2021**, et l'article réel ne contenait qu'une phrase. **Ne jamais citer un
  article sur la foi de son résumé.**
- **Les sites agrégateurs.** `votons-2027.fr`, `elyseescope.com`,
  `monvote2027.fr`, `presi2027.fr` et semblables ne citent pas leurs sources et
  paraissent générés. L'un attribuait à Bruno Retailleau un âge de départ à
  64 ans quand il avait annoncé 63. **Écartés, sans exception.** Un site miroir
  attribuait aussi à 20 Minutes un panorama qui renvoie une 404 sur son propre
  site.
- **Le parti n'est pas le candidat.** Les propositions publiées par un parti ne
  sont pas celles de son candidat. Les lui attribuer est l'inférence que ce
  dépôt interdit.
- **Les pages vivantes.** Une page de programme n'a pas de date de publication
  et peut être réécrite sous une citation qui ne bouge pas. C'est ce que
  surveille `veille/empreintes.json`.
- **Les PDF sans date, et c'est la règle.** Un document de programme n'affiche
  presque jamais sa date, vit à une adresse stable, et reste en ligne d'une
  campagne à l'autre. Le Rassemblement national publie toujours seize livrets
  thématiques sous le bouton « Découvrez le programme » : leurs fichiers ont été
  fabriqués **en janvier et février 2022**. Son bouton « le programme » mène au
  programme des **législatives de 2024**, et le PDF déposé sur le site de
  campagne de Jean-Luc Mélenchon est le contrat du Nouveau Front populaire de
  **juin 2024**. Avant de retenir un document : relever la date dans ses
  métadonnées (`/CreationDate`, `/ModDate`), vérifier qu'elle est postérieure à
  2026, et vérifier que le texte ne parle pas d'un autre scrutin. Sans date
  établie, le document se consigne, il ne se publie pas.
- **Le nombre de pages d'un PDF.** Compter les objets `/Type /Page` donne un
  chiffre faux quand le fichier contient des pages en double : deux documents de
  La Convention annonçaient ainsi le double de leur pagination réelle. C'est le
  `/Count` du nœud `/Type /Pages` qui fait foi.

---

## 5. Quand s'arrêter

Ne rien changer, consigner, et le dire, dans ces cas :

- **deux sources se contredisent** sur un chiffre ou un statut ;
- **une seule source** existe pour un changement de statut ;
- le changement impliquerait de **supprimer** quelque chose ;
- une candidature semble **retirée sans déclaration explicite** : c'est le cas
  d'un battu de primaire, où c'est le règlement qui tranche et non l'intéressé.
  Le statut `retire` est alors acceptable, mais la précision affichée doit dire
  qu'aucun désistement n'a été relevé ;
- un **test échoue** après la modification ;
- le doute subsiste après lecture. **Le doute se consigne, il ne s'arbitre pas.**

---

## 6. Le compte rendu

Dans le ticket de veille, à chaque exécution, même sans changement :

```
## Mise à jour autonome du <date>

### Appliqué
- <quoi>, d'après <source 1> et <source 2>, lues le <date>

### Écarté
- <quoi> : <pourquoi> (piège de 2022, source unique, contradiction…)

### Consigné dans DONNEES_A_VERIFIER
- <quoi>
```

Écrire ce qui a été **écarté** autant que ce qui a été appliqué : c'est la seule
façon de vérifier que le protocole a été suivi.

---

## 7. Qui exécute ce protocole

**La veille**, dans `.github/workflows/veille.yml`, tourne chez GitHub à 6 h,
12 h et 18 h UTC, même machine éteinte, sans modèle et sans coût. Elle lit une
vingtaine de fils de presse, les sources citées, les documents et les sites
officiels, et remplit `veille/file-attente.json`. Elle n'écrit jamais dans
`data/`. Elle tient deux tickets : l'état de la file, et un ticket de
**retard** qui s'ouvre quand un élément attend depuis trois jours ou qu'aucune
donnée n'a changé depuis sept.

**La tâche locale** `presidentielle-veille`, dans l'application Claude, applique
ce protocole chaque matin. Elle ne tourne que si l'application est ouverte ;
sinon elle part au lancement suivant.

**Le relais**, une routine cloud (`trig_01Y64gmf4Rf2ePqjxLdCsB8q`, 8 h 40 UTC),
fait le même travail machine éteinte. Si la file est déjà vide, il s'arrête. Il
lui faut l'accès en écriture au dépôt, donné en installant l'application GitHub
de Claude : jusqu'au 29 décembre 2026, son `git push` était refusé (403) et
deux mois de travail quotidien ont été perdus. Certains médias lui sont fermés
(lemonde.fr, 20minutes.fr) : passer par une autre rédaction, ne jamais écrire
qu'un lien est mort parce que cet environnement n'y accède pas.

`veille.ts` écrit trois compteurs sur sa sortie d'erreur : `a_agir` (éléments
ouverts), `retard` (0 ou 1), `urgents` (statuts et candidatures du jour). **Si
`a_agir` vaut zéro**, passer directement à l'étape 5.

## 8. Arrêter l'automatisation

- **La correction locale** : supprimer la tâche `presidentielle-veille` dans la
  liste des tâches planifiées de l'application. La veille continue de signaler.
- **Le relais cloud** : le désactiver sur https://claude.ai/code/routines. Il
  consomme l'abonnement à chaque exécution, y compris quand il ne trouve rien.
- **Le signalement** : désactiver le workflow dans l'onglet *Actions* du dépôt.

Les modifications de données arrivent toutes par un commit préfixé `[auto]` sur
`main` : `git log --grep '\[auto\]'` les isole, `git revert` les annule.
