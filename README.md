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

## Étapes obligatoires avant production
1. Créer une API/backend sécurisé connecté au projet Neon existant.
2. Mettre en place une authentification robuste, sessions et rôles.
3. Appliquer l'isolation stricte des données par entreprise (tenant) côté serveur et en base.
4. Activer les politiques RLS / contrôles d'accès et valider chaque requête.
5. Connecter le paiement des abonnements SaaS séparément du paiement des commandes.
6. Finaliser les pages Stock, Rapports et Paramètres, puis les tests fonctionnels et déploiement.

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
