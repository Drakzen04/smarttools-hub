# Rapport de conformité technique — SmartTools Hub v1.1

**Date : 19 décembre 2026 · Référentiel : cahier des charges SmartTools Hub (20 sections) + audit correctif v1.1 (remarques du vérificateur).**

> Convention d'honnêteté : chaque case cochée ci-dessous renvoie à un test réellement exécuté pendant la session du 19 décembre 2026 (commandes et preuves listées). Ce qui n'a pas été testé est explicitement listé en fin de rapport.

## 1. Corrections demandées par l'audit v1.0 → état v1.1

| # | Remarque de l'audit | Correction v1.1 | Vérification exécutée |
| --- | --- | --- | --- |
| 1 | `.env.example` contenait `http://localhost:3000` et `contact@example.com` | `.env.example` vidé des valeurs fictives ; **garde-fou de build** `scripts/verify-config.mjs` : `npm run build` **échoue** si l'URL ou l'e-mail est manquant/localhost/placeholder en production | `npm run build` sans variables → échec (exit 1) ; avec placeholders CI → avertissement ; avec vraies valeurs → OK |
| 2 | AdSenseScript existait mais n'était utilisé nulle part | `AdSenseScript` extrait dans son fichier, monté par `AdSenseGate` dans le layout `[locale]`, câblé sur : propriétaire (ADSENSE_ENABLED=true, côté serveur) **+ production + consentement publicitaire du visiteur** | test unitaire `ads-gating.test.ts` (10 tests) ; 0 script AdSense dans le HTML servi (désactivé) |
| 3 | Bug structurel découvert pendant la correction : `ADSENSE_ENABLED` (variable serveur) était lue dans des composants clients → le module n'aurait **jamais** pu s'activer | l'activation est évaluée **une fois côté serveur** (`adsActive()`) puis passée par props aux composants clients | revue de code + typage TypeScript (`typecheck` strict) |
| 4 | Canonical de la page d'accueil commun `/` aux deux langues | chaque version a son propre canonical (`/en` et `/fr`) ; hreflang en/fr/x-default | `curl` du HTML servi : `/en` → canonical `…/en`, `/fr` → canonical `…/fr` |
| 5 | Canonical anglais par défaut pour les pages françaises (`/fr/compteur-de-mots` → canonical `/en/word-counter`) | `alternatesFor(chemin, locale)` : le canonical est **dans la langue de la page**, avec le slug traduit | `curl` : `/fr/compteur-de-mots` → canonical `…/fr/compteur-de-mots` ; 11 tests unitaires `seo-alternates.test.ts` |
| 6 | Le PDF Splitter ne produisait qu'un seul PDF | chaque partie séparée par une virgule devient **son propre document** (ex. « 1-3, 5, 8-10 » → 3 PDF), téléchargeables individuellement ou en ZIP ; l'extraction simple reste disponible | navigateur : « 1-2, 3 » → 2 documents + ZIP (2 183 octets) capturés ; 12 tests `pdf-split-multidoc.test.ts` + 2 tests mis à jour |
| 7 | Compression PDF forte : conséquences non expliquées | avertissement explicite affiché **avant** traitement (texte non sélectionnable, liens perdus, graphiques aplatis, propriétés perdues), EN + FR | navigateur : sélection du niveau 150 DPI → l'encart d'avertissement s'affiche |
| 8 | Rapports Web Workers trop généraux | opérations pdf-lib déplacées dans un Web Worker dédié ; rapports et README réécrits sur la base des mesures réelles | worker réellement instancié en navigateur (chunk `turbopack-worker-*.js`) pendant une fusion |
| 9 | Affirmations de tests non reproductibles | **toutes** les commandes ont été réexécutées pendant cette session (section 2) ; rapports réécrits uniquement à partir de résultats reproduits | journal de la session (section 2) |
| 10 | Sitemap / hreflang à vérifier | 66 URLs localisées, alternates par URL, x-default vers l'anglais | `curl /sitemap.xml` : 66 `<loc>` localisés ; hreflang en/fr/x-default vérifiés dans le HTML servi |
| 11 | **Découverte de la session — défaut critique de rendu** : aucune vérification visuelle du build de production n'avait été faite ; le site v1.0 était servi **sans styles** (loader `@tailwindcss/turbopack` installé mais jamais enregistré dans `next.config.ts` → CSS de 3,6 Kio avec `@apply` non expansés, police Times New Roman, `.card`/`.btn-*` inopérants) | enregistrement du loader dans `next.config.ts` (`turbopack.rules`), correction du `@apply btn` (classe personnalisée non autorisée en Tailwind v4 → sélecteur groupé) | avant : `.card` radius 0 / après : radius 12 px + ombre, police système, 0 `@apply` résiduel dans le CSS servi (57 593 octets), build sans avertissement, scénarios d'outils re-testés après correctif |

## 2. Commandes réellement exécutées pendant la session (résultats)

| Commande | Résultat |
| --- | --- |
| `npm ci` | installation propre depuis `package-lock.json` — OK |
| `npm run typecheck` | **0 erreur** (TypeScript strict) |
| `npm run lint` | **0 erreur, 0 avertissement** |
| `npm test` | **105 tests passés / 105** (9 fichiers, dont 33 nouveaux ou mis à jour pour l'audit) |
| `npm run build` (avec variables de validation) | **réussi, sans avertissement** — 66 pages SSG + sitemap.xml + robots.txt (les 12 avertissements CSS de v1.0 ont disparu avec la correction Tailwind) |
| `npm run build` **sans** variables de production | **échoue volontairement** (garde-fou de configuration) — comportement exigé |
| `npm run start` + `curl` | 40/40 pages d'outils EN+FR → HTTP 200 ; 18/18 pages légales et catégories → 200 ; page inconnue → 404 |
| Navigateur (agent-browser, build de production) | scénarios complets listés dans `performance-report.md` — tous réussis, 0 erreur console ; **vérification visuelle du rendu** (styles appliqués, responsive 390 px, thème sombre disponible) |

## 3. Checklist du cahier des charges (état vérifié)

### Application
- [x] Les 20 outils sont présents et **chacune des 40 pages d'outil répond HTTP 200** (20 EN + 20 FR, slugs traduits).
- [x] Scénarios complets navigateur exécutés sur : compteur de mots (FR), fusion PDF, découpage PDF (EN+FR), compression PDF (avertissement + rastérisation), rotation PDF, redimensionnement d'image, générateur QR (aperçu live + boutons PNG/SVG), erreur fichier corrompu.
- [x] Téléchargements capturés réellement (blobs) : PDF fusionné, 2 PDF découpés, ZIP (application/zip), PDF pivoté, PNG redimensionné.
- [x] Les deux langues fonctionnent : interfaces, messages d'erreur, pages légales, métadonnées — vérifiés en navigateur EN et FR.
- [x] Responsive : aucun défilement horizontal à 390 px (mesuré en viewport mobile).
- [x] Pages légales présentes (6 × 2 langues, slugs traduits, HTTP 200).

### SEO
- [x] Canonical **par langue et par page** (slug traduit) — vérifié dans le HTML servi (voir §1).
- [x] hreflang `en`, `fr`, `x-default` vérifiés dans le HTML servi de `/fr/compteur-de-mots`.
- [x] Sitemap : 66 URLs, toutes localisées, avec alternates.
- [x] `robots.txt` : rien de bloqué, sitemap référencé.
- [x] Données structurées (WebApplication, BreadcrumbList, FAQPage, WebSite) présentes dans le HTML servi.
- [x] Aucun `noindex` ; rendu 100 % statique.

### AdSense
- [x] `ADSENSE_ENABLED=false` par défaut — **0 occurrence de script AdSense dans les pages servies** (vérifié).
- [x] Câblage complet du script officiel : propriétaire + production + consentement visiteur (3 conditions cumulatives).
- [x] Emplacements loin des boutons d'action ; aucun emplacement factice ; erreurs silencieuses.

## 4. Non exécuté pendant cette session (honnêteté)

- Tests sur navigateurs multiples (un seul Chromium headless utilisé) et appareils réels.
- Scores Lighthouse / données terrain Core Web Vitals (post-déploiement).
- Soumission / validation Search Console, demande d'approbation AdSense (action du propriétaire, sur le domaine réel).
- Audit de dépendances `npm audit` complet (recommandé avant chaque mise en production ; aucun secret n'est présent dans le dépôt).
- Le site **n'est pas publié** et **aucune publicité n'est activée** — conformément aux instructions du propriétaire.
