# Documentation — Sécurité

## Modèle de menace et posture

L'application n'expose **aucune donnée utilisateur à un serveur** : tous les traitements (texte, PDF, images, QR) s'exécutent dans le navigateur. Le serveur ne fait que servir des pages statiques. La surface d'attaque serveur est donc minimale.

## En-têtes de sécurité (implémentés dans `next.config.ts`)

| En-tête | Valeur | Rôle |
| --- | --- | --- |
| `Content-Security-Policy` | Voir ci-dessous | Limite les sources de scripts/styles/connexions |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` | Force HTTPS |
| `X-Content-Type-Options` | `nosniff` | Anti-sniffing MIME |
| `X-Frame-Options` | `SAMEORIGIN` | Anti-clickjacking |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Limite les fuites de référent |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()` | Aucune API matérielle ; refuse FLoC |

## Content Security Policy

CSP actuelle (production, publicité désactivée) :

```
default-src 'self';
script-src 'self' 'unsafe-inline';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
font-src 'self' data:;
connect-src 'self' blob: data:;
worker-src 'self' blob:';
child-src 'self' blob:;
media-src 'self' blob:;
object-src 'none';
frame-src 'self';
base-uri 'self';
form-action 'self';
frame-ancestors 'self';
manifest-src 'self';
upgrade-insecure-requests
```

### Justification de `unsafe-inline` pour les scripts

Next.js injecte des scripts d'amorçage inline pour l'hydratation. Une CSP avec nonce obligerait chaque page à être rendue dynamiquement (requête par requête), ce qui contredit la stratégie de génération statique requise pour la performance et le SEO. C'est le compromis documenté par l'écosystème Next.js.

### Voie d'amélioration (après l'approbation AdSense)

1. Migrer vers une CSP **nonce-based** en passant les pages d'outils en rendu dynamique si la performance le permet, ou
2. Adopter les **strict-dynamic** avec hashes des scripts inline de Next.js.
3. À l'activation d'AdSense/GA4, les domaines Google sont ajoutés automatiquement par la configuration (voir `next.config.ts`, variables `adsEnabled` / `analyticsEnabled`).

## Validation des fichiers

`src/lib/validation/file.ts` — **l'extension d'un fichier n'est jamais crue** :

1. Lecture des octets magiques : `%PDF` (PDF), `FFD8FF` (JPEG), `89504E47` (PNG), `RIFF…WEBP` (WebP).
2. Taille maximale (50 Mo PDF / 25 Mo images) refusée avant tout traitement.
3. Les fichiers sont ensuite manipulés comme **données non fiables** : parsing dans des bibliothèques isolées (pdf.js dans un Web Worker), jamais exécutés.

## XSS et contenu

- React échappe par défaut tout contenu dynamique ; aucune `dangerouslySetInnerHTML` n'existe dans le projet **hormis le composant JSON-LD**, qui sérialise des données construites exclusivement par le code applicatif (jamais d'entrée utilisateur) et échappe `<` en `\u003c`.

## Secrets

- Aucune clé secrète n'est nécessaire au fonctionnement (tout est local).
- `.env.local` est ignoré par Git ; seul `.env.example` (avec valeurs fictives) est versionné.

## Dépendances

- Dépendances directes réduites (Next, React, next-intl, next-themes, lucide, pdf-lib, pdfjs-dist, qrcode, jszip, diff) — toutes maintenues et standards.
- `npm audit` : exécutez-le avant chaque mise en production ; les versions sont épinglées dans `package-lock.json`.
- Piste d'amélioration : activer Dependabot sur le dépôt GitHub.

## Limites assumées

- Le rendu de PDF malveillants s'exécute dans le navigateur du visiteur (pas sur le serveur) ; pdf.js est conçu et sandboxé pour cet usage.
- La limitation du nombre de requêtes (rate limiting) relève de l'hébergeur (Vercel/Cloudflare intègrent des protections DDoS de base) ; aucune API serveur n'expose de surface abusable.
