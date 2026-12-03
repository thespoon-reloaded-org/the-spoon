# TheSpoon

Plateforme de réservation de restaurants — concurrent de LaFourchette, note
en cuillères. Voir la page Notion « 🥄 TheSpoon » (backlog + vision) pour le
contexte produit, et `../thespoon-env/CANON.md` pour la mécanique métier
détaillée (facturation, commission, litiges) dont ce produit s'inspire.

**Approche : produit et écrans d'abord, schéma ensuite.** Le modèle de
données n'est pas conçu à l'avance en un bloc — chaque table arrive avec
l'écran qui en a besoin. `prisma/schema.prisma` contient aujourd'hui
`Restaurant`/`PlatCuillere` (recherche + fiche établissement),
`PlageOuverture`/`ExceptionHoraire` (horaires & disponibilités), `Booking`
(réservation), `Avis` (dépôt d'avis), `Staff` (organigramme interne),
`Fonctionnalite`/`JournalFormateur` (console formateur) et, pour chacune des
quatre populations qui se connectent (dîneur, contact restaurant, staff,
formateur), un jeu de tables d'auth dédié généré par better-auth
(`User`/`Session`/`Account`/`Verification` ; `RestaurantContact` +
`RestaurantContactSession`/`RestaurantContactAccount`/
`RestaurantContactVerification` ; `Staff` +
`StaffSession`/`StaffAccount`/`StaffVerification` ; `Formateur` +
`FormateurSession`/`FormateurAccount`/`FormateurVerification`) — même
mécanique, tables et cookies séparés par population.

L'identité visuelle est celle de TheSpoon, pas celle d'Hymaïa (TheSpoon est sa
propre marque, pas une interface interne) — voir « Charte & structure des
écrans » plus bas.

## Un onboarding par univers

Une population, un produit : le dîneur ne gagne rien à lire comment on
instruit un litige. Chaque univers a donc son propre parcours, en quelques
étapes, déclaré comme du contenu dans `src/lib/onboarding.ts` — ajouter une
étape ne demande pas de toucher à la mécanique, qui vit une seule fois dans
`src/components/Onboarding.tsx`.

Il **se rejoue** : un bouton « Comment ça marche » dans le header du site et
dans la barre latérale des espaces connectés. Ce n'est pas un tunnel
d'accueil qu'on subit une fois, c'est un écran qui reste à portée. Il s'ouvre
tout seul à la première arrivée, puis plus jamais sans qu'on le demande —
`onboardingVuLe` porte cette trace, une colonne par population (`User`,
`RestaurantContact`, `Staff`, `Formateur`), comme les quatre instances
better-auth.
`marquerOnboardingVu` résout la session de l'univers concerné et n'accepte
jamais d'identifiant venu du client.

## L'heure, c'est l'heure de Paris

Le produit est français, ses serveurs ne le sont pas : en production (Netlify)
le code tourne en UTC. Toute heure murale — « le créneau de 19h du
22 septembre » — doit donc **nommer son fuseau**, sinon la même ligne de code
donne deux instants différents selon la machine. `src/lib/fuseau.ts` porte
cette décision : conversion heure murale ↔ instant, calendrier (quel jour on
est, quel jour suit), et formateurs d'affichage.

Deux règles, et elles ne coûtent rien à tenir :

- construire une date depuis un jour et une heure passe par `instantLocal` /
  `construireDateCreneau`, jamais par `new Date("2026-09-22T19:00:00")` ;
- afficher une date passe par `formaterDate` / `formaterJourLong` /
  `formaterHeure`, jamais par `toLocaleDateString` sans `timeZone`.

Ne pas compter sur le fuseau du process (`process.env.TZ`) : ça a été essayé,
ça rendait le défaut invisible en dev sans rien corriger en production. Les
tests de `src/lib/fuseau.ts` et `src/lib/creneaux.ts` passent sous n'importe
quel fuseau machine — c'est ce qui rend la garantie vérifiable.

## Charte & structure des écrans

**Un univers, une couleur.** Quatre populations se connectent, sur quatre
instances better-auth séparées, vers des produits qui n'ont rien à voir. Elles
ne partagent donc pas la même peau (`src/lib/univers.ts`, tokens dans
`globals.css`) :

| Univers | Couleur | Où |
|---|---|---|
| Dîneur | framboise `--color-accent` | site public + `/connexion` |
| Restaurateur | vert profond `--color-pro` + jaune | `/espace-restaurant` + `/connexion-restaurant` |
| Staff | encre bleutée `--color-staff` + violet | `/admin` + `/connexion-admin` |
| Formateur | brun encre `--color-formateur` + orange | `/formateur` + `/connexion-formateur` |

`/connexion` et `/connexion-restaurant` affichent le sélecteur « Vous êtes… » :
les deux portes sont visibles d'emblée, chacune avec sa couleur et sa photo.
Le staff et les formateurs n'y figurent pas : accès internes, avec un badge à
la place du sélecteur (lien discret en pied de page pour le staff, aucun lien
public vers `/connexion-formateur`).

**Groupes de routes.** Les univers n'ont pas le même cadre, d'où le
découpage de `src/app/` (les parenthèses n'apparaissent pas dans les URLs) :

- `(site)/` — recherche, fiche établissement, mes réservations : header collant
  + pied de page (`SiteHeader`, `SiteFooter`).
- `(connexion)/` — les écrans de connexion, en pleine page.
- `espace-restaurant/`, `admin/` et `formateur/` — menu latéral (`BarreLaterale`), fixe à
  partir de `lg`, tiroir en dessous. Le contrôle d'accès est fait une fois dans
  le layout, pas page par page.

**Briques partagées.** `src/lib/ui.ts` (champs, boutons, cartes, pastilles
d'état, états vides), `src/components/Icones.tsx` (jeu de pictos maison, pas de
dépendance), `EnteteEspace` (titre de page des espaces connectés),
`MessageFormulaire` (retour de soumission, avec le bon rôle ARIA).

**Photos.** `public/images/` contient des photos libres (voir `SOURCES.md`) qui
servent de repli quand un restaurant ou un plat n'a pas encore la sienne —
choisies par type de cuisine dans `src/lib/images.ts`. `PhotoCouverture` est le
seul endroit qui sait les afficher, parce que les deux provenances ne se
traitent pas pareil : les fichiers statiques passent par `next/image`, les
photos téléversées non. Depuis Next.js 16, une image locale portant une chaîne
de requête doit être déclarée dans `images.localPatterns` avec un `search`
**exact** — impossible pour un cache-bust `?v=<horodatage>`, d'où le `<img>`
simple sur ce chemin.

## Démarrer en local

Chaque participant a son propre dépôt, `thespoon-reloaded-org/the-spoon-<prénom>`,
avec sa CI et sa production : `gh repo clone thespoon-reloaded-org/the-spoon-<prénom>`.

Sur Mac, sans Docker : `./scripts/installer-poste.sh` installe Node.js 24,
pnpm, PostgreSQL 17 (Homebrew) et le CLI GitHub, crée la base
locale, écrit `.env`, applique les migrations et remplit la base. Dans Claude
Code, la skill `installer-poste` le lance et sait corriger les échecs
courants.

PostgreSQL ne tourne que pendant qu'on code : une session Claude Code le
démarre et l'arrête en se fermant (hooks de `.claude/settings.json`), `pnpm dev`
et `pnpm test` le démarrent au besoin, et `pnpm db:start` / `pnpm db:stop` le
pilotent à la main (`scripts/postgres-local.sh`).

À la main, ou hors macOS :

```bash
nvm use
pnpm install
cp .env.example .env   # puis éditer DATABASE_URL, BETTER_AUTH_SECRET et BETTER_AUTH_URL
pnpm db:migrate         # applique les migrations à la base locale
pnpm seed:dev
pnpm dev                # http://localhost:3100
```

`BETTER_AUTH_SECRET` se génère avec `openssl rand -hex 32`.

`pnpm seed:dev` crée les restaurants, les contacts, le staff et un formateur
(`formateur.dev@hymaia.com`) de dev, tous avec le mot de passe `password123` —
connexion dîneur sur `/connexion`, restaurateur sur `/connexion-restaurant`,
staff sur `/connexion-admin`, formateur sur `/connexion-formateur`.

## Se donner un accès sur un environnement déployé

`seed:dev` **commence par vider** restaurants, contacts et staff : il est fait
pour une base de dev jetable et ne doit jamais être lancé contre une base
déployée. Or un déploiement n'a jamais de comptes — `pnpm build` n'y applique
que les migrations — et l'inscription libre est coupée pour les restaurateurs
et le staff (`disableSignUp`, cf. `src/lib/auth.ts`).

`pnpm creer-compte` couvre ce cas : il ne supprime rien, ne touche qu'aux
lignes d'authentification et se relance sans risque.

```bash
COMPTE_EMAIL=prenom.nom@example.com \
COMPTE_MOT_DE_PASSE='…' \
COMPTE_NOM='Prénom Nom' \
DATABASE_URL="$(netlify env:get DATABASE_URL --context production)" \
pnpm creer-compte
```

Par défaut il crée les comptes dîneur, restaurateur et staff ;
`COMPTE_UNIVERS=restaurant,staff` en restreint la liste,
`COMPTE_RESTAURANT='Chez Antoine'` choisit l'établissement du contact
restaurateur. Un compte formateur se demande explicitement
(`COMPTE_UNIVERS=formateur`) et n'est accepté que pour une adresse
@hymaia.com — voir « Console formateur ».

## API d'administration

`/api/admin/*` sert à créer de la donnée en masse — un jeu de formation, un
scénario de démo — depuis un script, `curl` ou un agent, sans passer par les
écrans. Réservée à l'administratrice du produit : un seul jeton, pas de compte.

**Désactivée par défaut.** Sans `ADMIN_API_TOKEN`, toutes les routes
répondent 404. Pour l'ouvrir sur un environnement :

- `ADMIN_API_TOKEN` — `openssl rand -hex 32`, 32 caractères minimum (plus
  court, l'API reste fermée en 503 ; le reste du site n'est pas touché) ;
- `ADMIN_API_STAFF_EMAIL` — un membre du staff déjà en base (`pnpm
  creer-compte`) : les créations de restaurants et de contacts sont tracées
  à son nom dans le journal d'audit, comme depuis la Console.

**Une seule base, la vraie.** Les Deploy Previews et la production partagent
la même base Neon (voir « Migrations de base de données »), et c'est voulu :
les formations se bâtissent sur l'écosystème réel, pas sur une copie. Ce qui
rend ces données acceptables en production, c'est qu'elles sont
**réalistes** — la première règle ci-dessous — pas qu'elles soient isolées.
Pas d'anomalie volontaire ni de piège pédagogique par cette API, et pas de
suppression : ce qui est écrit reste.

```bash
curl -H "Authorization: Bearer $ADMIN_API_TOKEN" http://localhost:3100/api/admin
```

| Route | Effet | Par appel |
|---|---|---|
| `GET /api/admin` | Sommaire des routes | |
| `GET /api/admin/restaurants` | Restaurants et contacts, avec leurs ids | |
| `POST /api/admin/restaurants` | Restaurants : `plats` (`allergenes` absent = non renseigné, `[]` = aucun), `horaires` (`{ jourSemaine: 0-6, debut: "12:00", fin: "14:30" }`), `contacts`, `creeLe?` | 20 |
| `POST /api/admin/restaurants/{id}/contacts` | Contacts d'un restaurant existant | 10 |
| `GET /api/admin/demandes` | Demandes de référencement reçues | |
| `POST /api/admin/demandes` | Demandes de référencement d'un restaurateur pas encore partenaire : `nom`, `email`, `etablissement`, `adresse`, `message`, `creeLe?` — mêmes bornes que le formulaire « Devenir partenaire » | 50 |
| `POST /api/admin/dineurs` | Comptes dîneur (`nom`, `email`, `motDePasse?`, `creeLe?`) | 50 |
| `POST /api/admin/avis` | Avis : `restaurantId`, `dineurEmail`, `noteCuilleres` (1 à 5), `commentaire?`, `creeLe?` — seulement après un service où le dîneur a été servi, un par dîneur et par restaurant ; la note du restaurant est recalculée | 1000 |
| `POST /api/admin/staff` | Membres du staff (`nom`, `email`, `role?`, `motDePasse?`, `creeLe?`) — un instructeur ne signe pas une étape antérieure à son arrivée | 20 |
| `POST /api/admin/reservations` | Réservations : `restaurantId`, `dineurEmail` ou `dineurId`, `jour`, `creneau`, `couverts`, `statut?`, `couvertsServis?`, `signaleeLe?`, `creeLe?` | 1000 |
| `GET /api/admin/factures?mois=AAAA-MM` | Factures du mois et leurs lignes | |
| `POST /api/admin/factures` | Génère les factures de `{ mois }` — idempotent | |
| `POST /api/admin/dossiers` | Dépose une contestation et rejoue son instruction : `factureId`, `contactId`, `lignes: [{ ligneFactureId, motif }]`, `deposeLe?`, `etapes?` (voir plus bas) | 1 |

**L'API ne fabrique que des états que le produit aurait pu atteindre.**
Chaque réservation passe les contrôles de la fiche restaurant, vus du jour où
elle a été prise :

- créneau de la grille (`12:00`…`13:30`, `18:30`…`22:00`, heure de Paris),
  **ouvert** ce jour-là (horaires habituels et exceptions datées) ;
- 1 à 6 couverts, capacité du restaurant respectée ;
- prise au plus 5 jours avant le créneau, et après l'arrivée du restaurant
  et du dîneur sur TheSpoon — d'où `creeLe` sur les restaurants et les
  dîneurs : un historique de trois mois demande des comptes datés d'au
  moins trois mois ;
- honorée ou no-show seulement sur un créneau passé.

Les dates absentes prennent les délais courants : réservée la veille,
signalée trois heures après le service, facture d'un mois émise le 1er du
mois suivant à 6h. Facturation et dépôt de contestation passent par les
fonctions des écrans (commission, seuil de crédit d'office, délai de 30
jours, pas de double contestation).

**Litiges, ouverts ou clos.** Un dossier se dépose à `deposeLe` (par défaut
5 jours après l'émission de la facture), et le délai de 30 jours est jugé à
cette date : un litige de juin se rejoue sur la facture de juin. `etapes`
rejoue ensuite son instruction, dans l'ordre, chaque geste par la fonction
de la Console qui le fait — donc avec ses règles (seul l'instructeur qui a
pris le dossier le tranche, une escalade le libère pour tout le staff, un
accord partiel reste sous le montant contesté) :

```json
"etapes": [
  { "type": "PRISE_EN_CHARGE", "par": "sophie@thespoon.fr" },
  { "type": "COMPLEMENT", "par": "sophie@thespoon.fr", "message": "Merci de joindre le cahier." },
  { "type": "DECISION", "par": "sophie@thespoon.fr", "issue": "ESCALADE", "motif": "Je passe la main." },
  { "type": "DECISION", "par": "karim@thespoon.fr", "issue": "PARTIEL",
    "montantAccordeCentimes": 5000, "imputation": "CLIENT", "motif": "Deux tables absentes confirmées." }
]
```

`par` est l'email d'un membre du staff ; `le` (facultatif) date l'étape, par
défaut un jour après la précédente. Sans `etapes`, le dossier reste en file
d'instruction — ou crédité d'office s'il est sous le seuil. Journal, décision
et avoir portent les dates rejouées.

**Tout-ou-rien.** Les `POST` acceptent un objet ou une liste ; une liste avec
une erreur n'écrit rien, et la réponse (400, 409 ou 422) désigne l'élément
fautif. Les plafonds par appel tiennent dans le délai d'une fonction
Netlify ; au-delà, découper en plusieurs appels.

**Mots de passe.** Sans `motDePasse`, un mot de passe temporaire est généré
et rendu **une seule fois** dans la réponse (`motDePasseGenere`).

Code : `src/lib/api-admin/` (garde, schémas, écritures) et
`src/app/api/admin/`.

## Jeu de formation

`pnpm jeu-formation` construit, puis injecte par l'API d'administration, un
TheSpoon qui a six mois de vie : 50 restaurants (40 à Paris), leurs cartes et
leurs horaires, quelques milliers de dîneurs, une dizaine de milliers de
réservations et leurs avis, les factures de chaque mois terminé et des litiges à tous les
stades — crédités d'office, tranchés, escaladés, et encore en file sur la
dernière facture.

```bash
pnpm jeu-formation plan               # génère le plan et affiche son bilan
pnpm jeu-formation injecter pilote    # trois restaurants, pour vérifier le rendu
pnpm jeu-formation injecter tout      # le reste
```

Variables : `API_URL` (la cible), `ADMIN_API_TOKEN`, et
`JEU_FORMATION_DOSSIER` — là où vivent le plan, l'état de l'injection et
`identifiants.csv` (mots de passe des contacts, du staff et de quelques
dîneurs « personas »). Ce dossier se garde **hors du dépôt**.

- **Reproductible.** Le plan est une fonction de la date et d'une graine
  (`JEU_FORMATION_GRAINE`) : on le relit avant d'injecter, et
  `scripts/jeu-formation/generer.test.ts` le passe au crible des règles de
  l'API — une règle ajoutée à l'API sans que le générateur suive casse la CI,
  pas l'injection.
- **Reprenable.** L'injection garde son état : relancée, elle reprend là où
  elle s'est arrêtée. Un lot envoyé dont la réponse s'est perdue (coupure,
  erreur 5xx de la passerelle) l'arrête net plutôt que de risquer un
  doublon — rien ne se supprime.
- **Le même jour.** Le plan fige sa date : pilote et reste s'injectent dans
  les 12 heures qui suivent sa génération, sinon l'historique s'arrêterait à
  la veille. L'injection vérifie aussi que le seuil de crédit d'office en
  base est celui que le plan a supposé.
- **Réglable.** La demande (semaine, saison, croissance), les taux
  d'annulation et de no-show, la fréquence et l'issue des litiges sont en
  tête de `scripts/jeu-formation/generer.ts`.

Avis et notes compris : environ un dîneur servi sur sept laisse un avis, le
soir même ou dans les jours qui suivent, et la note de chaque restaurant
suit. Hors d'atteinte de l'API, donc absents du jeu : les fermetures
exceptionnelles (congés d'août) et les pièces jointes des dossiers.

## Spoon City (training game)

The game's skills (`/start-game`, `/game-review`) live in the private repository
[`hymaia/spoon-city-game`](https://github.com/hymaia/spoon-city-game). Install them once in
this repository, then run `/start-game` at the start of every session to update them:

```bash
npx skills add hymaia/spoon-city-game --all
```

The exercises are on the HQ page:
https://artifacts.hymalab.com/hymaia-product-builders/spoon-city-hq/

## Console formateur

`/formateur` sert aux formateurs Hymaia à mettre TheSpoon en mouvement
pendant une session. C'est une **quatrième population**, distincte du staff :
le staff fait tourner le produit, le formateur met en scène ce qui lui arrive.
Il ne voit pas la Console staff, et le staff ne voit pas la sienne.

**Qui est formateur.** Une adresse @hymaia.com, et rien d'autre
(`estEmailFormateur`, `src/lib/formateurs.ts`) — le domaine exact, pas
« contient hymaia ». Le domaine seul ne prouve rien (n'importe qui peut taper
une adresse dans un formulaire) : il ne vaut que là où l'adresse est prouvée.

- **« Continuer avec Google »**, la porte d'entrée. Google atteste l'adresse
  et son appartenance au Workspace hymaia.com (claim `hd`, vérifié par
  better-auth) ; `validateUserInfo` revérifie l'adresse elle-même. Le compte
  se crée à la première connexion : rien à demander à personne.
- **Mot de passe**, pour le développement local et en secours : un compte
  créé à la main avec `pnpm creer-compte`, qui refuse tout autre domaine.
  Un formateur qui en a un et se connecte ensuite avec Google retrouve le
  même compte.

La connexion (`authFormateur`) et chaque page (`exigerSessionFormateur`)
revérifient le domaine pour un compte glissé en base à la main.

**Brancher Google.** Un client OAuth « Application Web » dans la console
Google Cloud du Workspace Hymaia, écran de consentement **Interne** (seuls
les comptes hymaia.com le voient), avec ces URI de redirection autorisées :

- `https://the-spoon-bootcamp.netlify.app/api/auth-formateur/callback/google`
- `http://localhost:3100/api/auth-formateur/callback/google`

Puis `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` sur Netlify (tous les
contextes) et dans `.env` en local. Sans eux, le bouton n'apparaît pas et
seul le mot de passe reste. Google n'accepte que des adresses de retour
déclarées une à une, et celle d'une Deploy Preview change à chaque PR : le
plugin `oAuthProxy` fait revenir Google sur la production, qui renvoie la
session à la preview. Une preview ne se connecte donc avec Google qu'une
fois ce code en production.

Un compte à mot de passe, contre la base partagée — la chaîne de connexion
se copie depuis la console Neon (sur Netlify, `DATABASE_URL` est masquée :
`netlify env:get` n'en rend qu'un masque) :

```bash
COMPTE_UNIVERS=formateur COMPTE_EMAIL=prenom.nom@hymaia.com \
COMPTE_MOT_DE_PASSE='…' COMPTE_NOM='Prénom Nom' \
DATABASE_URL='postgresql://…' \
pnpm creer-compte
```

**Événements.** Demandes de référencement, réservations, avis et
contestations, par lots (`src/lib/evenements-formation.ts`). Même règle que
l'API d'administration : on ne fabrique que des états que le produit aurait pu
atteindre. Chaque événement passe par la fonction qu'emprunte l'écran
correspondant — formulaire « Devenir partenaire », création de réservation,
dépôt d'avis, dépôt de contestation — et en hérite les règles. Quand le
produit n'en permet pas autant que demandé (créneaux pleins, pas assez de
dîneurs servis, plus de facture contestable), l'événement en crée moins et
le dit. Tout est daté de maintenant, écrit dans la vraie base, et y reste.

**Fonctionnalités.** Un formateur coupe et rallume une fonctionnalité
(`src/lib/fonctionnalites.ts`) — aujourd'hui l'assistant de recherche. Les
interrupteurs sont **globaux** : la production et les Deploy Previews
partagent la même base, une fonctionnalité coupée l'est pour tout TheSpoon.
Pas de ligne en base = active. Ajouter une fonctionnalité, c'est une valeur de
`CleFonctionnalite` (migration) et l'interrupteur qui la coupe, côté écran
**et** côté serveur — comme `assistantOuvert` pour l'accueil et
`/api/chatbot`.

**Journal.** Chaque bascule et chaque événement s'inscrit dans
`JournalFormateur` — qui, quand, combien demandés, combien créés — affiché
sous chaque écran de la console.

## Hébergement

Depuis novembre 2026, TheSpoon tourne sur Google Cloud (projet
`spoon-city-hymaia`, région `europe-west1`), plus sur Netlify — les
commentaires qui parlent encore de Netlify datent d'avant.

| Brique | Où |
|---|---|
| Application | un service Cloud Run `spoon-<environnement>` (image `runner` du `Dockerfile`, Next.js en mode standalone), mis à zéro instance quand personne ne s'en sert |
| Base | une base `spoon_<environnement>` sur l'instance Cloud SQL partagée `spoon-sql` (PostgreSQL 17), IP privée seule, arrêtée de minuit à 7 h |
| Photos et pièces jointes | un bucket Cloud Storage par environnement (`PHOTOS_BUCKET`, voir `src/lib/photos.ts`) |
| Secrets | Secret Manager : `<environnement>-database-url`, `<environnement>-auth-secret` |
| Déploiement | `.github/workflows/deploy.yml` à chaque commit sur `main`, avec l'identité GitHub du dépôt (fédération d'identité, aucune clé stockée) |

Le workflow lit ses paramètres dans les variables GitHub du dépôt
(`GCP_PROJET`, `ENVIRONNEMENT`, `URL_PROD`...), posées par le formateur à la
création de l'environnement.

## Migrations de base de données

Tout changement de `prisma/schema.prisma` passe par une migration versionnée
et commitée dans `prisma/migrations/`, jamais par `db push` directement sur
une base partagée — trois incidents de prod ont déjà été causés par un schéma
poussé à la main et jamais retrouvé côté base de déploiement.

- En local, après avoir modifié `prisma/schema.prisma` :
  `pnpm db:migrate` (= `prisma migrate dev`) génère le fichier SQL de
  migration, l'applique à votre base locale, et régénère le client Prisma.
  Commitez le dossier créé dans `prisma/migrations/`.
- En déploiement, les migrations ne passent plus par `pnpm build` (qui ne
  fait plus que `next build`) : le workflow `.github/workflows/deploy.yml`
  lance d'abord un job Cloud Run `spoon-<environnement>-migrations`
  (`pnpm db:deploy` = `prisma migrate deploy`, image `migrator` du
  `Dockerfile`), puis déploie le nouveau code seulement si elles sont
  passées — au lieu de laisser la prod tourner avec un schéma différent de
  celui attendu par le code. Le job tourne dans le réseau privé du projet
  GCP : la base n'a pas d'IP publique. Voir « Hébergement » plus bas.
- `prisma db push` reste légitime pour bricoler vite en local (un schéma
  jetable, une expérimentation), mais ne doit jamais être utilisé contre la
  base de production.

**`_prisma_migrations` n'est pas une preuve.** La base de prod porte la trace
de toutes les migrations comme appliquées alors que `20260914000000_init` ne
s'y était jamais déroulée en entier : deux migrations de réparation ont été
nécessaires (`20260915110000_repare_auth_restaurant_partenaire` pour les
colonnes et les tables d'auth restaurateur,
`20260917120000_index_unique_email_contact` pour l'index unique resté manquant
sur `RestaurantContact.email`). Devant un symptôme qui n'arrive qu'en prod —
colonne inconnue, `42P10` sur un `upsert` — comparer le schéma réel plutôt que
l'historique :

```sql
select tablename, indexname from pg_indexes where schemaname = 'public' order by 1, 2;
select table_name, column_name from information_schema.columns where table_schema = 'public' order by 1, 2;
```

Une migration de réparation s'écrit idempotente (`IF NOT EXISTS`, `DO $$ …
EXCEPTION`) : elle doit passer aussi bien sur la base abîmée que sur les bases
saines (local, CI) où elle ne fait rien.

## Ce qui existe

- Recherche de restaurants (`/`) et fiche établissement (`/restaurants/[id]`),
  branchées sur une vraie base PostgreSQL via Prisma.
- Auth dîneur (`/connexion`) : inscription, connexion, session, déconnexion —
  via better-auth.
- Auth restaurant partenaire (`/connexion-restaurant`) : connexion, session,
  déconnexion pour le contact d'un restaurant (gérant/chef de salle) — via
  une deuxième instance better-auth (`authRestaurant` dans `src/lib/auth.ts`),
  entièrement séparée de celle des dîneurs (table, cookie et route API
  dédiés : `/api/auth-restaurant`). Pas d'inscription : les comptes sont
  créés côté TheSpoon (`pnpm seed:dev` en crée trois, voir plus bas — mot de
  passe `password123`).
- Réservation : un dîneur connecté choisit convives/jour/créneau (midi ou
  soir, `CRENEAUX_MIDI`/`CRENEAUX_SOIR` dans `src/lib/creneaux.ts`) sur la
  fiche établissement et confirme (`src/components/BookingCard.tsx` +
  `src/app/restaurants/[id]/actions.ts`). Le créneau doit tomber dans les 5
  prochains jours et ne pas être fermé côté restaurant (voir "Mes
  disponibilités" ci-dessous), sans vérifier les conflits de capacité.
- Espace restaurant (`/espace-restaurant`) : espace du contact connecté, scopé
  à son seul établissement (`src/app/espace-restaurant/`), organisé autour d'un
  menu latéral. Tableau de bord (`/espace-restaurant/tableau-de-bord`, l'écran
  d'accueil) : couverts du jour, réservations à venir, créneaux passés restant à
  pointer, note en cuillères — uniquement une lecture des données que les autres
  écrans détaillent, rien de nouveau n'y est calculé.
  Réservations reçues (à venir / passées) : pour un créneau confirmé déjà
  passé, le restaurant le marque honoré ou no-show
  (`marquerReservation` dans `src/app/espace-restaurant/reservations/actions.ts`)
  — `Booking.signaleeLe` capture l'horodatage du signalement. C'est ce geste
  qui débloquera la facturation (voir "Schéma réservation & facturation").
  Ma fiche établissement : le restaurant tient à jour nom/ville/cuisine/
  adresse/description/capacité/photo, jusqu'ici alimentés
  uniquement par le seed (`mettreAJourFiche` dans
  `src/app/espace-restaurant/fiche/actions.ts`). La photo (facultative) suit
  le même mécanisme que celles des plats — voir la story "Ma carte"
  ci-dessous et `src/lib/photos.ts`. Mes disponibilités : deux
  plannings distincts, tous deux vérifiés par `creerReservation` et tous deux
  lus par la fiche publique (`src/app/espace-restaurant/disponibilites/`) —
  les horaires d'ouverture habituels (`PlageOuverture`, un service continu
  sur un jour de semaine ; c'est ce qui s'affiche sur la fiche du dîneur et
  ce qui décide des créneaux qu'on lui propose) et les exceptions ponctuelles
  sur une date précise, via un calendrier mensuel (`ExceptionHoraire` :
  ouverture *ou* fermeture — chaque créneau du jour sélectionné est
  pré-rempli depuis les horaires habituels, et modifiable juste pour cette
  date, dans un sens ou l'autre). La règle qui combine les deux est écrite
  une seule fois, dans `src/lib/disponibilites.ts` : l'écran qui propose un
  créneau et le serveur qui l'accepte ne peuvent pas diverger. Un restaurant
  qui n'a rien déclaré garde tous ses créneaux proposés
  (`horairesDeclares`, `src/lib/horaires.ts`).
  Politique d'annulation : le restaurant définit
  `Restaurant.delaiAnnulationHeures` sur la fiche établissement. Le dîneur la
  voit avant de réserver (pied de la carte de réservation) et elle est
  appliquée dans "Mes réservations" — même règle des deux côtés, écrite une
  fois dans `src/lib/annulation.ts` : l'écran ne propose jamais un bouton que
  le serveur refuserait. Passé le délai, le dîneur ne peut plus annuler mais
  peut **prévenir qu'il ne viendra pas** (`Booking.absencePrevenueLe`) : la
  réservation reste CONFIRMEE, le restaurant garde la main sur honoré/no-show,
  mais il peut libérer la table, et l'information reste affichée après le
  service — c'est là qu'elle éclaire le choix honoré/no-show. Les écrans de
  litige ne la reprennent pas encore, et le motif `annulation_tardive` reste
  une story à part.
- Gestion de ma réservation (`/mes-reservations`) : un dîneur connecté voit
  ses réservations passées/à venir et peut annuler celles à venir
  (`src/app/mes-reservations/`). Une réservation annulée reste visible avec
  son statut, elle n'est pas supprimée.
- Dépôt d'avis (cuillères) : un dîneur connecté ayant une réservation
  confirmée déjà passée dans un restaurant peut y déposer un avis (note de 1
  à 5 cuillères + commentaire facultatif) ou modifier celui qu'il a déjà
  laissé — un seul avis par (dîneur, restaurant)
  (`src/components/AvisForm.tsx` + `deposerAvis` dans
  `src/app/restaurants/[id]/actions.ts`). `Restaurant.noteCuilleres`/
  `nombreAvis` sont recalculés à chaque dépôt. Pas de modération pour
  l'instant (voir le ticket Notion "Modération des avis") ni de lien avec un
  éventuel déréférencement — décisions volontairement laissées ouvertes sur
  l'epic "Avis & notation".
- Auth staff TheSpoon (`/connexion-admin`) : connexion, session, déconnexion
  pour un membre du staff (table `Staff`) — via une troisième instance
  better-auth (`authAdmin` dans `src/lib/auth.ts`), entièrement séparée des
  deux précédentes (table, cookie et route API dédiés :
  `/api/auth-admin`). Pas d'inscription : les comptes sont créés côté
  TheSpoon (`pnpm seed:dev` en crée deux, voir plus bas — mot de passe
  `password123`). Pas de permissions par rôle pour l'instant : tout le staff
  connecté a le même accès (voir le ticket Notion "Auth staff TheSpoon &
  permissions" pour la suite).
- Tableau de bord staff (`/admin/tableau-de-bord`, l'écran d'arrivée de la
  console, sur lequel `/admin` renvoie) : les habitudes des dîneurs sur 7, 30
  ou 90 jours, comparées à la même durée juste avant — réservations prises,
  couverts, dîneurs actifs, nouveaux inscrits ; fidélité, table moyenne,
  annulations, no-show ; jours et services préférés ; restaurants, villes et
  cuisines les plus réservés ; note des avis déposés et verdict des dîneurs
  sur les propositions de l'assistant de recherche (taux de vote, part de
  cœurs pleins, derniers cœurs brisés avec leur demande). Rien n'est stocké,
  tout se recalcule à l'affichage ; les définitions sont écrites une fois,
  dans `src/lib/indicateurs.ts`. Un taux sans rien à rapporter s'affiche
  « — », pas 0 % : le no-show ne porte que sur les services pointés, la
  satisfaction que sur les propositions votées.
- Console staff / BO admin (`/admin`) :
  liste des restaurants partenaires
  avec recherche (nom/ville), fiche détail (infos, contacts, réservations
  récentes), création et modification d'un restaurant
  (`src/app/admin/`). Toute création ou modification est tracée dans un
  journal d'audit (`JournalAuditRestaurant` : qui, quand, quels champs ont
  changé et leurs valeurs avant/après), affiché sur la fiche détail. Pas de
  section factures : l'epic Facturation & commission n'existe pas encore,
  l'afficher aurait été fictif.
- Console formateur (`/formateur`, `/connexion-formateur`) : réservée aux
  adresses @hymaia.com, connexion avec Google. Déclenche des demandes de référencement, des
  réservations, des avis et des contestations par lots, et coupe ou rallume
  l'assistant de recherche pour tout TheSpoon, avec un journal — voir
  « Console formateur ».
- Ma carte (`/espace-restaurant/menu`) : le contact restaurant connecté gère
  la carte de son établissement — ajoute, modifie, supprime un plat (nom,
  description/ingrédients, catégorie entrée/plat/dessert, prix, allergènes,
  photo facultative), visible immédiatement sur la fiche publique et sur
  l'accueil (`src/app/espace-restaurant/menu/`). Les photos (plats et fiche
  établissement) sont stockées sur Netlify Blobs (`src/lib/photos.ts`, un
  store par type d'entité — `plats-photos.ts`/`restaurants-photos.ts` —
  servis par `/api/plats/[platId]/photo` et `/api/restaurants/[id]/photo`) —
  sans configuration sur Netlify. En local (`pnpm dev`), pas de Netlify Blobs
  disponible : on écrit sur disque dans `.local-blobs/` (ignoré par git),
  même interface, transparent pour le reste du code.

## « Non renseigné » n'est pas « sans allergène »

Les quatorze allergènes à déclaration obligatoire (annexe II du règlement UE
n° 1169/2011) se cochent sur chaque plat dans « Ma carte », et s'affichent sur
la fiche publique sous le plat. La liste est un enum (`Allergene`), pas du
texte libre : elle est réglementaire et fermée, et un dîneur ne peut pas
filtrer sur des orthographes libres.

Le champ qui compte n'est pas la liste, c'est `PlatCuillere.allergenesDeclaresLe`.
Une liste vide, seule, est ambiguë — elle décrit aussi bien un plat sans
allergène qu'un plat que personne n'a renseigné, et les confondre revient à
rassurer un dîneur allergique sur la foi d'un champ jamais rempli. D'où trois
états, et non deux (`lireDeclaration`, `src/lib/allergenes.ts`) :

| En base | À l'écran |
|---|---|
| liste vide, pas de date | « Allergènes non renseignés — demandez au restaurant » |
| liste vide, **datée** | « Aucun des 14 allergènes majeurs » |
| liste remplie, datée | une pastille par allergène |

Conséquence directe sur le formulaire : on ne se déclare « sans allergène »
qu'en cochant explicitement « Aucun de ces allergènes dans ce plat ». Sans
cette case, un restaurateur qui corrige un prix daterait sans le savoir une
déclaration vide sur un plat jamais renseigné. La règle est écrite une fois,
dans `declarationDepuisFormulaire` — l'écran empêche de cocher à la fois
« aucun » et un allergène, le serveur retranche quand même.

Le plat non renseigné le dit, il ne se tait pas : ne rien afficher se lirait
comme « rien à signaler », ce qui est exactement l'information qu'on n'a pas.
Côté restaurateur, « Ma carte » compte les plats concernés en tête de liste.
Le carrousel de l'accueil, lui, n'affiche pas les allergènes : c'est une
vignette de 270 px qui mène à la fiche, pas une fiche produit.

## Ce qui n'existe pas encore

Le reste du backlog Notion : facturation, litiges, modération des avis,
ticketing, base documentaire.
