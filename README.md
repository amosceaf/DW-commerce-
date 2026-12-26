# DW Commerce

Plateforme SaaS de gestion commerciale et de boutiques en ligne.

## Identité visuelle
- Blanc : base principale de l'interface.
- Vert : actions principales, ventes et états positifs.
- Violet : accents, navigation secondaire et graphiques.

## Structure
- `index.html` : site de présentation.
- `login.html`, `register.html` : écrans d'accès commerçant (prototype local).
- `dashboard.html` : tableau de bord.
- `products.html`, `orders.html`, `customers.html` : gestion catalogue, commandes et clients.
- `store.html` : aperçu de la boutique publique.
- `admin/index.html` : point d'entrée distinct de l'administration SaaS.
- `assets/css/style.css` : styles responsive.
- `assets/js/` : logique front-end.
- `database/schema.sql` : schéma initial PostgreSQL pour le projet Neon DW Commerce.

## Backend et abonnement
- API Cloudflare Worker : `https://dw-commerce-api.amosceaf.workers.dev`.
- Base Neon principale : projet `sweet-cherry-11433976`, base `dw_commerce`, schéma `commerce`.
- Authentification serveur : inscription, connexion, sessions JWT et mots de passe hachés PBKDF2.
- Abonnements : 1 mois 6 000 FCFA ; 3 mois 18 000 FCFA ; 6 mois 33 000 FCFA ; 12 mois 66 000 FCFA.
- Paiement : Digital World / SaaS Pay via la fonction Supabase `payer` partagée avec DW Finance ; confirmation côté serveur avant activation.
- Pages d'accès : `register.html`, `login.html`, `subscription.html`.

## État actuel
L'inscription, la connexion et le parcours d'abonnement sont raccordés au backend. Les modules métier (produits, clients, commandes, stocks et rapports) restent encore en stockage local de démonstration et doivent être synchronisés avec Neon avant une ouverture commerciale complète.

## Isolation multi-entreprise — déploiement du 26 décembre 2026
- La table `commerce.workspace_data` conserve les jeux de données de l'interface sous une clé composée `(company_id, data_key)`.
- Le Worker `dw-commerce-api` vérifie le JWT puis revalide à chaque requête l'existence de l'utilisateur actif, de son adhésion à l'entreprise et de l'état actif de l'entreprise.
- Les routes `/api/workspace` et `/api/workspace/:key` ne prennent jamais `company_id` depuis le navigateur : elles utilisent exclusivement l'identifiant signé dans le JWT et confirmé par la base.
- Les écritures exigent un abonnement `active` ou `trialing`; les lectures restent disponibles pour préserver l'accès aux données d'un espace en attente/expiré.
- Chaque jeu de données possède un numéro de version : une écriture provenant d'un autre appareil avec une version périmée est refusée au lieu d'écraser silencieusement les modifications plus récentes.
- `workspace_data` est une couche de compatibilité JSONB qui permet de conserver l'interface actuelle ; les tables métier relationnelles déjà présentes dans `commerce` restent disponibles pour une migration progressive ultérieure.
- Le front-end attend la synchronisation initiale avant d'afficher les modules métier et migre les anciennes données locales vers le serveur lorsqu'aucune version serveur n'existe encore pour ce tenant.
- Les données d'un tenant restent mises en cache dans le navigateur sous une clé incluant son identifiant d'entreprise ; ce cache n'est pas une frontière de sécurité.

## Vérifications restantes avant ouverture commerciale
1. Effectuer des tests réels avec deux comptes de deux entreprises différentes pour vérifier l'absence totale de lecture/écriture croisée.
2. Vérifier le flux complet de création de commande et les mises à jour de stock après synchronisation.
3. Vérifier l'import de données locales d'anciens comptes et les sauvegardes/restaurations tenant-scopées.
4. Prévoir ensuite la migration progressive des données JSONB vers les tables métier relationnelles existantes si des rapports SQL avancés ou de forts volumes le nécessitent.

Ne jamais exposer de chaîne de connexion Neon, mot de passe ou clé privée dans les fichiers front-end.

## Parcours d'inscription et d'abonnement retenu
1. Inscription obligatoire : nom de l'entreprise, nom du responsable, e-mail, téléphone et mot de passe.
2. Création du compte utilisateur et de l'entreprise dans Neon.
3. Choix de l'offre : 1 mois (6 000 FCFA), 3 mois (18 000 FCFA), 6 mois (33 000 FCFA) ou 12 mois (66 000 FCFA).
4. Redirection vers Digital World / SaaS Pay pour le paiement, comme DW Finance. Aucun paiement autonome dans DW Commerce.
5. Activation uniquement après confirmation serveur vérifiée du paiement.
6. Connexion au tableau de bord ; à expiration, l'accès aux fonctions payantes est suspendu sans supprimer les données.

## Préparation base de données (branche Neon dw-commerce-dev)
- Schéma métier existant sous `commerce`.
- Tables `commerce.subscriptions` et `commerce.subscription_payments` préparées pour les offres SaaS Pay.
- Table `commerce.user_accounts` préparée pour les comptes commerçants (hash du mot de passe uniquement, jamais le mot de passe en clair).
- Ces tables ont été ajoutées à la branche de développement `dw-commerce-dev`, pas encore à la branche principale.

## Sécurité et intégration encore nécessaires
- API serveur pour l'inscription, la connexion, les sessions et la récupération de mot de passe.
- Hachage du mot de passe côté serveur, limitation des tentatives et validation des entrées.
- Création atomique du compte, de l'entreprise et de l'adhésion propriétaire.
- Connexion au flux SaaS Pay de Digital World avec vérification serveur des retours et idempotence.
- Isolation des données de chaque entreprise côté serveur avant toute mise en production.


## Worker Cloudflare
- Le bundle `worker/dist/index.js` est une copie de référence du script `dw-commerce-api` actuellement déployé, avec les routes multi-tenant et les contrôles d'adhésion.
- C'est un artefact compilé (dépendances Hono incluses), pas le code source modulaire à éditer directement.
- Les secrets `DATABASE_URL` et `JWT_SECRET` restent exclusivement dans les bindings Cloudflare et ne sont pas stockés dans Git.
