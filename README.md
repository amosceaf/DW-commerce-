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

## État actuel
Première base front-end statique. Les formulaires de catalogue, clients et commandes fonctionnent en mode démonstration via le stockage local du navigateur. Les comptes ne sont pas sécurisés et les données ne sont pas synchronisées entre appareils.

## Étapes obligatoires avant production
1. Créer une API/backend sécurisé connecté au projet Neon existant.
2. Mettre en place une authentification robuste, sessions et rôles.
3. Appliquer l'isolation stricte des données par entreprise (tenant) côté serveur et en base.
4. Activer les politiques RLS / contrôles d'accès et valider chaque requête.
5. Connecter le paiement des abonnements SaaS séparément du paiement des commandes.
6. Finaliser les pages Stock, Rapports et Paramètres, puis les tests fonctionnels et déploiement.

Ne jamais exposer de chaîne de connexion Neon, mot de passe ou clé privée dans les fichiers front-end.