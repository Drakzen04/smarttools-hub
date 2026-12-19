# Guide — Google Search Console

## 1. Vérification de propriété

1. Allez sur [search.google.com/search-console](https://search.google.com/search-console) et connectez-vous avec le compte Google du propriétaire.
2. **Ajouter une propriété → Préfixe d'URL** → `https://votre-domaine.com` (recommandé : ajoutez aussi la propriété `Domaine` si possible).
3. Méthode de vérification la plus simple : **fichier HTML**.
   - Téléchargez le fichier `googleXXXXXXXXXXXX.html` proposé.
   - Placez-le dans `public/` du projet, puis déployez (ou utilisez la méthode **Enregistrement DNS** chez votre registrar, sans redéploiement).
4. Cliquez sur **Vérifier**.

## 2. Soumission du sitemap

1. Dans Search Console : **Sitemaps** (menu de gauche).
2. Champ « Ajouter un nouveau sitemap » : saisissez `https://votre-domaine.com/sitemap.xml`.
3. Cliquez **Envoyer**. L'état doit passer à « Réussite » avec le nombre d'URL découvertes (66 : 33 pages × 2 langues).

## 3. Inspection des URL

- Outil **Inspection d'URL** : collez par exemple `https://votre-domaine.com/en/word-counter` et cliquez **Tester l'URL en direct**.
- Vérifiez que la page est « indexable », que le titre et la description détectés sont corrects, et que les liens canoniques et hreflang sont présents.
- Utilisez **Demander l'indexation** pour les pages principales après la première mise en ligne.

## 4. Suivi recommandé

| Rapport GSC | À quoi surveiller |
| --- | --- |
| **Performances** | Impressions, clics, requêtes par page et par langue |
| **Couverture de l'index** | Pages découvertes / explorées / indexées ; erreurs éventuelles |
| **Expérience d'utilisation** | Core Web Vitals (LCP, INP, CLS) mesurés en conditions réelles |
| **Améliorations** | Données structurées (WebApplication, FAQPage, BreadcrumbList) |

## 5. Rappels honnêtes

- La présence dans le sitemap **ne garantit pas** l'indexation : Google décide selon la qualité perçue.
- Aucun classement précis ne peut être garanti ; les gains viennent de la qualité réelle du contenu et de l'expérience utilisateur.
- Les premières impressions peuvent prendre plusieurs semaines après la mise en ligne.

## 6. Contrôles techniques déjà en place dans le projet

- ✅ URLs descriptives uniques par page et par langue
- ✅ Balises `<title>` et meta descriptions uniques (EN/FR)
- ✅ Un seul `<h1>` par page, hiérarchie H1/H2/H3 cohérente
- ✅ Canonical + hreflang (en, fr, x-default) sur toutes les pages
- ✅ Sitemap dynamique avec alternates ; robots.txt propre
- ✅ JSON-LD : WebSite, WebApplication, BreadcrumbList, FAQPage — correspondant strictement au contenu visible
- ✅ Redirections automatiques des slugs de mauvaise langue (307) → une seule URL canonique par contenu
- ✅ Rendu statique complet : contenu indexable sans exécution JavaScript
