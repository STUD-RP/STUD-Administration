# Spécifications techniques des interfaces

Application : **ADMINISTRATION STUD'RP** (STUD'EDITEUR), nommée ADMIN dans ce document.

Ce document décrit comment ADMIN échange des données avec les autres applications. Deux fichiers l'accompagnent, avec des exemples de chaque échange :

- [Données transmises](./donnees-transmises.json) : ce qu'ADMIN envoie
- [Données reçues](./donnees-recues.json) : ce qu'ADMIN reçoit

L'équipe 6 (architecture) fixe la forme des échanges dans un contrat commun à toutes les applications : [`admin.openapi.yaml`](https://github.com/STUD-RP/api-gateway/blob/main/contracts/admin.openapi.yaml) pour l'API d'ADMIN, et [`events.yaml`](https://github.com/STUD-RP/api-gateway/blob/main/contracts/common/events.yaml) pour les événements. En cas de différence avec ce document, le contrat fait foi.

## 1. Vue d'ensemble

Les applications ne partagent aucune base de données et ne s'appellent jamais directement. Tout passe par la **gateway** de l'équipe 6. **Keycloak** gère les comptes et les mots de passe de toutes les applications.

```mermaid
flowchart LR
    Autres["STUD, BACK, RMS, MONEY"] <--> Gateway
    Gateway -- "requêtes /v1 et événements signés" --> ADMIN
    ADMIN -- "événements publiés" --> Gateway
    ADMIN -- "groupes, comptes et invitations" --> Keycloak
```

Il y a deux façons d'échanger :

- **Une requête**, quand une application a besoin d'une réponse tout de suite. Exemple : MONEY demande le compte bancaire de CNAMUS.
- **Un événement**, quand une application annonce un fait aux autres. Exemple : MONEY annonce qu'un paiement a réussi.

### Exemple : une cotisation de 12 €

1. Un étudiant de CNAMUS paie sa cotisation en ligne. MONEY encaisse le paiement et publie `payment.succeeded`.
2. La gateway livre cet événement à ADMIN, qui compte 12 € de transactions et 0,54 € de commission (4,5 %).
3. BACK crée l'écriture de vente et publie `accounting.entry.created`. ADMIN l'ajoute au récapitulatif des écritures.
4. Le bureau de CNAMUS et l'équipe STUD'RP voient les deux récapitulatifs dans ADMIN, sans aucune saisie.

## 2. Règles communes

| Sujet        | Règle                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------- |
| Format       | JSON, encodé en UTF-8                                                                       |
| Association  | Désignée par son nom court (`cnamus`, `adecaweb`), la clé commune à toutes les applications |
| Montants     | Entiers, en centimes d'euro (`1200` pour 12 €), dans un champ dont le nom finit par `Cents` |
| Taux         | Nombre entre 0 et 1 (`0.045` pour 4,5 %)                                                    |
| Dates        | ISO 8601, en UTC (`2026-11-10T10:40:00Z`)                                                   |
| Identifiants | UUID                                                                                        |
| Listes       | Par pages : paramètres `page` et `pageSize` (20 par défaut)                                 |
| Suivi        | `X-Request-Id` identifie une requête dans les journaux de toutes les applications           |

## 3. Sécurité

| Échange                       | Preuve de l'origine                                                                                                        |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Requête de la gateway à ADMIN | `X-Gateway-Secret`, un secret que seules la gateway et les applications connaissent                                        |
| Événement livré à ADMIN       | `X-StudRP-Signature`, la signature HMAC-SHA256 du corps, tel qu'il est envoyé                                              |
| ADMIN vers la gateway         | Un jeton de service, qu'ADMIN demande à Keycloak                                                                           |
| ADMIN vers Keycloak           | Le même type de jeton, limité aux groupes et aux comptes des associations                                                  |
| Connexion d'une personne      | Page de connexion de Keycloak (OpenID Connect avec PKCE), avec un code à usage unique obligatoire pour les administrateurs |

La gateway vérifie d'abord la personne ou l'application qui appelle, puis la décrit à ADMIN :

- `X-User-Id` : l'identifiant de la personne, ou le nom de l'application
- `X-User-Roles` : ses rôles
- `X-Association` : l'association pour laquelle elle agit

ADMIN vérifie ensuite que ce rôle a le droit d'utiliser la route. Un membre du bureau n'accède qu'à sa propre association, et seule l'équipe STUD'RP change son statut, son taux de commission et ses frais d'hébergement.

Le numéro de compte bancaire et la clé SumUp sont chiffrés dans la base de données. Seul MONEY les lit en entier. Pour les autres, ADMIN les masque (`FR14 **** **** **** **** **** 606`).

## 4. API d'ADMIN

Rôles : **STUD'RP** (l'équipe STUD'RP), **Bureau** (le bureau de l'association demandée), **Membre** (toute personne de l'association demandée), **Application** (toute application), **MONEY** (cette application seulement).

| Méthode | Chemin                                                       | Ce que fait la route                    | Qui peut l'appeler            |
| ------- | ------------------------------------------------------------ | --------------------------------------- | ----------------------------- |
| `GET`   | `/v1/associations`                                           | Liste les associations                  | STUD'RP                       |
| `POST`  | `/v1/associations`                                           | Crée une association                    | STUD'RP                       |
| `GET`   | `/v1/associations/{association}`                             | Donne une association et ses paramètres | Membre, Application, STUD'RP  |
| `PATCH` | `/v1/associations/{association}`                             | Modifie une association                 | Bureau, STUD'RP               |
| `GET`   | `/v1/associations/{association}/admin-accounts`              | Liste les membres du bureau             | Bureau, STUD'RP               |
| `POST`  | `/v1/associations/{association}/admin-accounts`              | Invite une personne au bureau           | STUD'RP                       |
| `GET`   | `/v1/associations/{association}/bank-settings`               | Donne les paramètres bancaires masqués  | STUD'RP                       |
| `PUT`   | `/v1/associations/{association}/bank-settings`               | Remplace les paramètres bancaires       | STUD'RP                       |
| `GET`   | `/v1/internal/associations/{association}/bank-settings`      | Donne les paramètres bancaires complets | MONEY                         |
| `GET`   | `/v1/associations/{association}/commissions?year={année}`    | Donne le récapitulatif des commissions  | Bureau, STUD'RP               |
| `GET`   | `/v1/associations/{association}/accounting-summary`          | Donne le récapitulatif des écritures    | Bureau, STUD'RP               |
| `GET`   | `/v1/associations/{association}/tickets`                     | Liste les tickets                       | Bureau, STUD'RP               |
| `POST`  | `/v1/associations/{association}/tickets`                     | Ouvre un ticket                         | Bureau                        |
| `GET`   | `/v1/associations/{association}/tickets/{ticketId}`          | Donne un ticket et ses messages         | Bureau, STUD'RP               |
| `PATCH` | `/v1/associations/{association}/tickets/{ticketId}`          | Change le statut d'un ticket            | STUD'RP                       |
| `POST`  | `/v1/associations/{association}/tickets/{ticketId}/messages` | Répond à un ticket                      | Bureau, STUD'RP               |
| `POST`  | `/v1/webhooks/events`                                        | Reçoit un événement                     | La gateway, avec sa signature |
| `GET`   | `/health`                                                    | Dit si l'application fonctionne         | Tous, sur le réseau interne   |

### Erreurs

Une erreur a toujours la même forme (`application/problem+json`) : `type`, `title`, `status`, `detail`, et `errors` pour les champs refusés.

| Statut | Signification                                                                      |
| ------ | ---------------------------------------------------------------------------------- |
| `400`  | Un paramètre de l'adresse est invalide                                             |
| `401`  | Le secret de la gateway ou la signature de l'événement est faux                    |
| `403`  | Le rôle n'a pas accès à cette route                                                |
| `404`  | L'association, le ticket ou la route n'existe pas                                  |
| `409`  | La demande contredit ce qui existe déjà (exemple : un nom d'association déjà pris) |
| `422`  | Une donnée du corps est invalide                                                   |
| `500`  | Erreur inattendue, sans aucun détail technique dans la réponse                     |

## 5. Événements

Tous les événements ont la même enveloppe : `id`, `type`, `version`, `source`, `association`, `occurredAt`, `correlationId` (facultatif) et `data`. Seul `data` change selon le type.

### Publiés par ADMIN

| Type                  | Quand                                                                   | Applications abonnées  |
| --------------------- | ----------------------------------------------------------------------- | ---------------------- |
| `association.created` | Une association est créée, et ses groupes le sont aussi                 | STUD, BACK, RMS, MONEY |
| `association.updated` | Son nom, son statut, son logo, sa couleur, un taux ou un montant change | STUD, BACK, RMS, MONEY |
| `ticket.updated`      | Un ticket reçoit une réponse ou change de statut                        | BACK                   |

### Reçus par ADMIN

| Type                              | Émetteur | Ce qu'ADMIN en fait                                                       |
| --------------------------------- | -------- | ------------------------------------------------------------------------- |
| `payment.succeeded`               | MONEY    | Compte la transaction et sa commission                                    |
| `payment.refunded`                | MONEY    | Ne compte plus la transaction ni sa commission                            |
| `accounting.entry.created`        | BACK     | Ajoute l'écriture au récapitulatif de son journal                         |
| `sale.recorded`, `sale.cancelled` | RMS      | Accuse réception, sans rien conserver de la vente                         |
| `student.anonymized`              | STUD     | Accuse réception. ADMIN ne conserve aucune donnée d'étudiant à anonymiser |

ADMIN prend le montant de la commission dans l'événement de MONEY (`split.platformAmountCents`), sans le recalculer.

### Fiabilité

- **Une panne de la gateway ne perd pas d'événement.** ADMIN enregistre l'événement en même temps que la modification qui le cause. Si la gateway ne répond pas, il réessaie pendant environ 7 jours, puis garde l'événement pour un renvoi manuel.
- **Rien ne compte deux fois.** La gateway peut livrer un événement plusieurs fois. ADMIN reconnaît son `id` et répond `"duplicate": true`.
- **L'ordre ne compte pas.** Un remboursement peut arriver avant son paiement. Le résultat est le même.
- **La réponse n'attend pas le traitement.** ADMIN accuse réception, puis traite l'événement en arrière-plan. Si le traitement échoue, il réessaie 10 fois. Ensuite, la gateway peut livrer l'événement à nouveau, sur demande.

## 6. Demandes à Keycloak

| Quand                      | Ce qu'ADMIN demande                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------ |
| Création d'une association | Les groupes de l'association, de son bureau et de ses étudiants                      |
| Invitation au bureau       | Un compte s'il n'existe pas, son ajout au groupe du bureau, et l'e-mail d'invitation |
| Retrait du bureau          | Le retrait du groupe du bureau                                                       |
| Connexion d'une personne   | Les jetons de la personne, qui donnent son identité, son rôle et ses associations    |

ADMIN ne connaît jamais les mots de passe.

## 7. Origine des exemples

Les exemples des deux fichiers viennent d'un scénario joué sur l'application, avec les associations CNAMUS et ADECAWEB. Une gateway et un Keycloak simulés recevaient les messages d'ADMIN, et le scénario jouait le rôle des autres applications. Les réponses de ces deux simulateurs ne figurent donc pas dans les fichiers.

Les personnes, les identifiants et les données bancaires sont fictifs. Les secrets et les jetons sont remplacés par une description entre `<` et `>`. Nous avons vérifié les événements, les demandes valides et leurs réponses avec les schémas du contrat de l'équipe 6.
