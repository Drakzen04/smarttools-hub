# SmartTools Hub

Plateforme internationale de 20 outils en ligne gratuits — texte, PDF, images, études et productivité. **Aucun compte, aucun téléversement : tout le traitement s'exécute localement dans le navigateur de l'utilisateur.**

- **Langues** : anglais (défaut) et français, URL traduites (`/en/word-counter` ↔ `/fr/compteur-de-mots`)
- **Monétisation** : module Google AdSense **câblé** mais **désactivé par défaut** (`ADSENSE_ENABLED=false`) ; chargé uniquement en production, après activation du propriétaire **et** consentement publicitaire du visiteur
- **Analytics** : Google Analytics 4 préparé, chargé uniquement après consentement, jamais de contenu transmis

## Stack technique

| Rôle | Technologie |
| --- | --- |
| Framework | Next.js 16 (App Router, rendu statique SSG) |
| Typage | TypeScript (strict) |
| Interface | React 19, Tailwind CSS 4, icônes Lucide |
| Internationalisation | next-intl (slugs traduits + hreflang + canonical par langue) |
| Thèmes | next-themes (clair / sombre / système, mémorisé) |
| PDF | pdf-lib (manipulation, **dans un Web Worker dédié**) + pdf.js (analyse dans son propre worker ; rastérisation sur canvas avec progression par page) |
| Images | Canvas / OffscreenCanvas dans un Web Worker dédié |
| Divers | qrcode (PNG+SVG), jszip (archives), diff (comparaison) |
| Tests | Vitest (105 tests unitaires) |

## Les 20 outils

| # | Outil | URLs |
| --- | --- | --- |
| 1–7 | Texte : compteur de mots, compteur de caractères, convertisseur de casse, suppresseur de doublons, nettoyeur, comparateur, compteur de lignes | `/en/word-counter` · `/fr/compteur-de-mots` … |
| 8–12 | PDF : fusion, compression, conversion en images, découpage, rotation | `/en/merge-pdf` · `/fr/fusionner-pdf` … |
| 13–16 | Images : compression, conversion, redimensionnement, recadrage | `/en/image-compressor` · `/fr/compresser-image` … |
| 17–19 | Études : pourcentages (avec étapes), compteur de dissertation, générateur de citations APA/MLA | `/en/percentage-calculator` … |
| 20 | Productivité : générateur de QR code (PNG/SVG) | `/en/qr-code-generator` · `/fr/generateur-qr-code` |

Points notables :
- **Découpage PDF** : chaque plage séparée par une virgule devient **un PDF distinct** (« 1-3, 5, 8-10 » → 3 documents), téléchargeable individuellement ou en ZIP (maximum 50 documents par exécution).
- **Compression PDF** : le niveau sans perte conserve le texte ; les niveaux forts rastérisent les pages — un **avertissement explicite** (perte du texte sélectionnable, des liens et des vecteurs) s'affiche avant traitement, et l'outil signale honnêtement quand aucune réduction n'est possible.

Chaque page d'outil contient : l'outil réellement fonctionnel, un guide d'utilisation, une explication du fonctionnement, des exemples, des cas d'usage, les limites techniques, une FAQ (avec JSON-LD `FAQPage`), un fil d'Ariane (JSON-LD `BreadcrumbList`), les données structurées `WebApplication` et des outils complémentaires pertinents.

## Installation locale

```bash
# Prérequis : Node.js 20+ (développé et testé avec Node 24)
npm install          # installe les dépendances + copie le worker pdf.js vers public/pdfjs
npm run dev          # serveur de développement sur http://localhost:3000
```

En développement, aucune variable d'environnement n'est nécessaire (repli sur `http://localhost:3000`).

## Variables d'environnement

Copiez `.env.example` vers `.env.local` et complétez. **Aucune clé réelle ne doit être versionnée.**

**Garde-fou de production** : `npm run build` exécute `scripts/verify-config.mjs` et **échoue** si `NEXT_PUBLIC_SITE_URL` ou `NEXT_PUBLIC_CONTACT_EMAIL` est absent, en `localhost`, en http, ou avec un domaine/e-mail fictif (`example.com`, `your-domain.com`…). Un build de production ne peut donc jamais repartir en ligne avec des canonicals ou un sitemap pointant vers localhost, ni avec une adresse de contact non fonctionnelle.

| Variable | Effet |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | URL publique du site (canonical, hreflang, sitemap). **Requise pour le build de production.** En local : repli automatique sur `http://localhost:3000` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Adresse affichée sur la page contact. **Requise pour le build de production** (boîte réelle surveillée) |
| `ADSENSE_ENABLED` | `true` = autorise le script AdSense officiel (uniquement en production + consentement visiteur). **Laisser `false` jusqu'à approbation du compte** |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | Identifiant éditeur `ca-pub-…` (uniquement si activé) |
| `NEXT_PUBLIC_ADSENSE_SLOT_TOOL_PAGE` / `…_AFTER_CONTENT` | IDs d'emplacements |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | ID GA4 (`G-…`). Vide = analytics totalement désactivés |

## Commandes

```bash
npm run dev         # développement (hot reload)
npm run build       # build de production (garde-fou config + copie des assets pdf.js + compilation)
npm run start       # sert le build de production
npm run lint        # ESLint (0 erreur, 0 avertissement attendus)
npm run typecheck   # vérification TypeScript
npm test            # 105 tests unitaires Vitest
npm run test:watch  # tests en mode watch
npm run verify-config  # vérifie la configuration de production sans compiler
```

## Structure du projet

```
src/
  app/
    [locale]/            # toutes les pages (en/fr)
      page.tsx            # accueil
      tools/             # catalogue + [category]
      [slug]/            # les 20 pages d'outils
      about|contact|privacy-policy|terms|cookie-policy|disclaimer/
    sitemap.ts robots.ts global-not-found.tsx
  components/
    layout/ navigation/ footer/ tools/ shared/ consent/ advertisements/ seo/
  features/              # un composant interactif par outil (chargé à la demande)
    text/ pdf/ images/ study/ productivity/
  lib/
    pdf/                 # opérations pdf-lib pures + worker + client worker
    image/ text/ study/        # logique métier pure (testée)
    analytics/ validation/ seo/
  i18n/
    routing.ts request.ts            # slugs traduits + chargement des messages
    messages/{en,fr}/…               # 9 fichiers par langue
  config/
    site.ts tools.ts ads.ts limits.ts
tests/unit/               # 9 fichiers de tests Vitest
docs/                     # guides + rapports
.github/workflows/ci.yml  # intégration continue
```

## Confidentialité — par conception

- **Traitement 100 % local** : textes, PDF et images sont traités dans le navigateur (Web Workers pour les opérations pdf-lib et le traitement image) ; aucun fichier n'est téléversé.
- **Cookies** : par défaut, uniquement du stockage local fonctionnel (langue, thème, favoris, consentement). Aucun cookie publicitaire ou statistique n'est déposé sans accord explicite (bannière avec refus équitable et personnalisation).
- **Limites documentées** : 50 Mo/PDF, 25 Mo/image, 200 pages, 50 documents par découpage, 2 M caractères — contrôlées avec messages explicites.

## Tests et qualité

- 105 tests unitaires (logique texte Unicode, opérations pdf-lib, découpage multi-documents, canonicals EN/FR, gating AdSense, pourcentages, citations, plages de pages, doublons, nettoyage, diff).
- Vérifications navigateur réel exécutées sur le build de production pendant la session v1.1 : fusion, découpage multi-documents (EN+FR), compression (avertissement + rastérisation), rotation, compteur de mots, redimensionnement, QR, erreur fichier corrompu, responsive 390 px — détaillées dans `docs/reports/`.
- CI GitHub Actions : installation → typecheck → lint → tests → build → test du serveur de production. **Un build en échec bloque le déploiement.**

## Guides

- [`docs/deployment.md`](docs/deployment.md) — déploiement Vercel / Cloudflare Pages, connexion du domaine
- [`docs/search-console.md`](docs/search-console.md) — Google Search Console
- [`docs/analytics.md`](docs/analytics.md) — Google Analytics 4
- [`docs/adsense.md`](docs/adsense.md) — préparation et demande AdSense
- [`docs/security.md`](docs/security.md) — sécurité, en-têtes HTTP, CSP et voie d'amélioration
- [`docs/reports/`](docs/reports/) — rapports de sécurité, performance et conformité (mesures réellement exécutées)

## Licence et contenu

Contenu éditorial original (EN/FR), écrit pour ce projet. Aucun contenu copié de concurrents, aucune page artificielle.
