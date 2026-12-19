# Rapport de sécurité — SmartTools Hub v1.1

**Date : 19 décembre 2026 · Périmètre : code livré dans le dépôt, build de production vérifié pendant la session.**

## Synthèse

| Domaine | Statut | Détail |
| --- | --- | --- |
| Aucune donnée utilisateur transmise à un serveur | ✅ Conforme | 100 % du traitement est local (navigateur + Web Workers) ; aucune requête sortante pendant l'usage des outils |
| En-têtes de sécurité HTTP | ✅ Vérifiés en v1.1 | CSP, HSTS, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy — tous constatés dans la réponse du serveur de production (`curl -I`) |
| Validation des fichiers par octets magiques | ✅ Conforme | PDF/JPEG/PNG/WebP vérifiés avant tout traitement (`src/lib/validation/file.ts`) |
| Gestion des erreurs | ✅ Revérifiée en v1.1 | PDF corrompu → message traduit clair (« The file appears to be corrupted or is not a valid PDF file. »), constaté en navigateur pendant la session |
| Secrets | ✅ Conforme | Aucun secret dans le dépôt ; `.env.example` sans valeur réelle ; `.env*` ignoré par Git |
| Configuration de production | ✅ Nouveauté v1.1 | `scripts/verify-config.mjs` bloque le build si `NEXT_PUBLIC_SITE_URL` ou `NEXT_PUBLIC_CONTACT_EMAIL` est manquant, en localhost, http, ou placeholder |
| Publicité | ✅ Conforme | Désactivée par défaut ; script officiel chargé uniquement si activation propriétaire + production + consentement visiteur (0 occurrence constatée dans les pages servies) |
| CSP sans nonce | ⚠️ Compromis documenté | `unsafe-inline` requis par la stratégie SSG ; voie d'amélioration décrite dans `docs/security.md` |
| Audit dépendances | ⚠️ À exécuter en continu | `npm audit` à lancer avant chaque mise en production ; Dependabot recommandé |

## Vérifications exécutées pendant la session v1.1

- `curl -I` sur le serveur de production : CSP, HSTS (`max-age=63072000; includeSubDomains; preload`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (caméra, micro, géolocalisation, paiement, USB désactivés) — tous présents.
- PDF corrompu soumis à l'outil de rotation en navigateur : rejet propre avec message traduit, aucune erreur console.
- Recherche `adsbygoogle|googlesyndication` dans le HTML servi : **0 occurrence** (publicité désactivée).
- `npm ci` depuis le lockfile uniquement (aucune dépendance flottante), 0 vulnérabilité signalée par npm pendant l'installation (l'audit complet reste recommandé).
- Le garde-fou de configuration a été testé dans ses 5 modes : dev (ignoré), production sans variables (échec), production localhost/example (échec), production valeurs valides (OK), repli CI documenté (avertissement).

## Recommandations post-mise en production

1. Exécuter `npm audit --production` avant chaque déploiement et activer Dependabot.
2. Vérifier après déploiement que l'hébergeur sert bien les en-têtes (Vercel : automatique).
3. Si AdSense est activé plus tard : la CSP s'étend automatiquement aux domaines Google (code existant) ; re-tester alors le chargement des annonces sur le domaine réel.
4. Surveiller la Search Console pour détecter d'éventuelles tentatives d'abus.
