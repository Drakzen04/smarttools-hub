# Rapport de performance — SmartTools Hub v1.1

**Date : 19 décembre 2026 · Méthode : mesures réellement exécutées pendant la session de correction v1.1 (build de production `next build` + `next start`, Chromium headless via agent-browser, Node 24, Next.js 16.5.3).**

> Convention d'honnêteté : ce rapport ne mentionne que des mesures effectivement relevées pendant la session listée. Aucun score Lighthouse/CWV n'est revendiqué (non exécuté) ; la validation terrain reste à faire sur le domaine réel après déploiement (voir « Non exécuté »).

## Mesures relevées (build de production servi par `next start`)

| Indicateur | Mesure | Comment elle a été obtenue |
| --- | --- | --- |
| Temps de réponse moyen d'une page d'outil | **3,4 ms** (moyenne sur 10 requêtes `curl` sur `/en/word-counter`, boucle locale) | `curl -w "%{time_total}"` × 10 |
| Poids HTML d'une page d'outil | **83–88 Kio** (word-counter 88,2 · split-pdf 83,1) | fichiers `.next/server/app/en/*.html` |
| JavaScript initial (page d'outil) | **12 chunks, 664 Kio bruts / 207 Kio gzip** | somme des tailles des `<script src>` du HTML servi, compression gzip réelle |
| CSS global (Tailwind purgé) | **56,2 Kio bruts / 10,3 Kio gzip** | fichier CSS servi, compression gzip réelle — **correction critique v1.1** : en v1.0 le loader Tailwind n'était pas enregistré dans `next.config.ts` et le CSS servi (3,6 Kio) contenait des `@apply` non expansés → **site non stylisé en production** (détection + correctif + preuve visuelle ci-dessous) |
| Pages pré-générées (SSG) | **66 pages HTML** (33 EN + 33 FR) + `sitemap.xml` + `robots.txt` (le compteur Next affiche 71 routes générées, pages système incluses) | comptage des fichiers `.html` du build |
| Code-splitting par outil | **identique pour un outil texte et un outil PDF** (mêmes 12 chunks initiaux) — pdf-lib, pdf.js, jszip et le worker PDF sont **absents** du chargement initial et ne se chargent qu'à l'exécution de l'outil | comparaison des listes de chunks `/en/word-counter` vs `/en/split-pdf` |

## Web Workers — état réel (corrigé en v1.1)

La v1.0 revendiquait un passage systématique des traitements PDF aux Web Workers ; c'était inexact pour pdf-lib. La v1.1 corrige l'architecture **et** la documentation :

| Traitement | Fil d'exécution réel (v1.1) | Preuve |
| --- | --- | --- |
| Fusion, découpage, rotation, compression sans perte (pdf-lib) | **Web Worker dédié** (`src/lib/pdf/pdf-worker.ts`, chargé à la demande) | instrumented en navigateur : le constructeur `Worker` est appelé avec le chunk `/_next/static/chunks/turbopack-worker-*.js` pendant une fusion |
| Rendu / analyse PDF (pdf.js) — conversion PDF→image, compression forte | **Analyse dans le worker pdf.js** ; la rastérisation sur canvas s'exécute sur le fil principal (avec indicateur de progression par page) | inspection du code (`src/lib/pdf/pdfjs.ts`, worker servi depuis `/pdfjs/`) |
| Traitement image (compression, conversion, redimensionnement, recadrage) | **Web Worker dédié + OffscreenCanvas**, repli main-thread documenté | `src/lib/image/image-worker.ts` ; redimensionnement testé en navigateur (PNG 400 px généré) |
| Repli en cas d'échec du worker | Les mêmes fonctions pures s'exécutent sur le fil principal (résultats identiques, `usedWorker:false` signalé honnêtement) | `src/lib/pdf/pdfClient.ts` |

## Vérifications navigateur réellement exécutées (build de production)

- **Correction critique (rendu visuel)** : la vérification visuelle du build de production a révélé que le site était servi **sans styles** en v1.0 (police Times New Roman par défaut, nav non flexible, classes `.card`/`.btn-*` inopérantes) : le loader `@tailwindcss/turbopack` n'était pas enregistré dans `next.config.ts`. Après correctif, preuves relevées en navigateur : police système appliquée, `.card` = radius 12 px + ombre réelle, grilles CSS actives, 2 527 couleurs distinctes dans la capture d'écran (contre 248 non stylisé), 0 directive `@apply` résiduelle dans le CSS servi (57 593 octets).
- Découpage PDF multi-plages : « 1-2, 3 » sur un PDF de 3 pages → **2 documents distincts** (split-pages-1-2.pdf 2 pages · split-page-3.pdf 1 page), téléchargement individuel capturé (blob `application/pdf` de 863 octets) **et** archive ZIP capturée (blob `application/zip` de 2 183 octets = somme des deux PDF + structure ZIP). Re-testé après la correction Tailwind avec « 1, 3 » → 2 documents.
- Rotation 90° → PDF final de 1 294 octets téléchargé ; fusion de 2 PDF (3+2 pages) → résultat 1,7 Kio téléchargé automatiquement.
- Compression forte (150 DPI) : la rastérisation aboutit ; sur le PDF de test minuscule (1,3 Kio), l'outil signale honnêtement « aucune réduction possible » et conserve l'original.
- Aucun défilement horizontal à 390 px (iPhone) sur la page d'accueil (mesure `scrollWidth` vs `clientWidth` en viewport 390×844).
- Aucune erreur console/pendant les scénarios de test (`agent-browser errors` vide).

## Non exécuté pendant cette session (à faire sur le domaine réel)

- Lighthouse / PageSpeed Insights (scores LCP, CLS, INP chiffrés) — à lancer après déploiement.
- Mesures sur réseau lent (3G simulé) et sur appareils mobiles réels.
- Données terrain de la Search Console (Core Web Vitals).

## Optimisations implémentées

1. Génération statique intégrale (SSG) — 66 pages, aucune fonction serveur dynamique.
2. Découpage par outil : bibliothèques lourdes (pdf-lib, pdf.js, jszip) et worker chargés uniquement à l'usage.
3. Web Workers pour les opérations pdf-lib et le traitement image (voir tableau ci-dessus).
4. Messages i18n filtrés : seul l'espace de noms utile à l'outil est envoyé au navigateur.
5. Polices auto-hébergées (`next/font`, `display: swap`).
6. Aucun script tiers par défaut (0 requête externe tant que publicité et analytics sont désactivés) — vérifié dans le HTML servi.
7. Build de production **sans avertissement** (les 12 avertissements CSS « Unknown at rule: @apply » de v1.0 étaient le symptôme du défaut Tailwind — disparus après correctif).
