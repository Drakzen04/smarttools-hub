# Guide de déploiement

SmartTools Hub est une application Next.js 16 entièrement statique côté pages publiques (SSG). Deux hébergeurs gratuits conviennent : **Vercel** (recommandé) ou **Cloudflare Pages**.

## 1. Prérequis

- Un dépôt GitHub contenant ce projet (voir « Mise en place GitHub » ci-dessous).
- Le domaine final (ex. `https://smarttoolshub.com`) — à configurer chez le registrar de votre choix.
- **Aucune variable payante n'est requise.**

## 2. Déploiement sur Vercel (recommandé)

1. Connectez-vous sur [vercel.com](https://vercel.com) avec le compte GitHub du projet.
2. **Add New → Project → Import** le dépôt `smarttools-hub`.
3. Framework preset : **Next.js** (détecté automatiquement).
4. Variables d'environnement (Production **et** Preview) :

   | Variable | Valeur pour la production |
   | --- | --- |
   | `NEXT_PUBLIC_SITE_URL` | `https://votre-domaine.com` (**obligatoire** — voir le garde-fou ci-dessous) |
   | `NEXT_PUBLIC_CONTACT_EMAIL` | votre adresse publique (**obligatoire**) |
   | `ADSENSE_ENABLED` | `false` (jusqu'à approbation AdSense) |
   | `NEXT_PUBLIC_GA_MEASUREMENT_ID` | vide (jusqu'à activation souhaitée) |

   > 🔒 **Garde-fou de configuration** (v1.1) : `npm run build` exécute d'abord `scripts/verify-config.mjs`, qui **fait échouer le build** si `NEXT_PUBLIC_SITE_URL` ou `NEXT_PUBLIC_CONTACT_EMAIL` est absent, en `localhost`/`127.0.0.1`, en `http://`, ou avec une valeur fictive (`example.com`, `your-domain.com`…). Impossible de déployer avec des canonicals ou une adresse de contact cassés. (En développement, aucun réglage n'est nécessaire.)

5. Cliquez **Deploy**. Le build exécute : installation → tests → build. Un échec bloque la mise en ligne.
6. Le site est servi sur `https://<projet>.vercel.app`. Vérifiez `/en`, `/fr`, `/sitemap.xml`, `/robots.txt`.

> ⚠️ **Important** : la version gratuite de Vercel (Hobby) suffit largement pour ce projet (traitement 100 % local, aucune fonction serveur). Aucune base de données n'est nécessaire.

## 3. Déploiement sur Cloudflare Pages (alternative)

1. Sur [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Connect to Git**.
2. Sélectionnez le dépôt.
3. Paramètres de build :
   - Build command : `npm run build`
   - Output directory : `.next` (avec l'adaptateur `@cloudflare/next-on-pages`) — suivez la documentation Cloudflare « Next.js » à jour, ou utilisez Vercel pour éviter cette complexité.
4. Ajoutez les mêmes variables d'environnement.

## 4. Connexion du domaine

### Vercel

1. **Settings → Domains → Add** → saisissez `votre-domaine.com` et `www.votre-domaine.com`.
2. Chez votre registrar, créez les enregistrements indiqués par Vercel :
   - `A` @ → `76.76.21.21`
   - `CNAME` www → `cname.vercel-dns.com`
3. Attendez la propagation DNS (quelques minutes à 48 h), Vercel émet le certificat HTTPS automatiquement.

### Vérifications après mise en ligne

- [ ] `https://votre-domaine.com` redirige ou sert la page d'accueil (HTTP 200).
- [ ] `/en/word-counter` et `/fr/compteur-de-mots` renvoient 200.
- [ ] `/sitemap.xml` liste 66 URL avec les hreflang.
- [ ] `/robots.txt` référence le sitemap.
- [ ] HTTPS actif (redirection http → https).

## 5. Mise en place GitHub

```bash
cd smarttools-hub
git init
git add .
git commit -m "SmartTools Hub v1.0 — 20 outils, EN/FR, SEO, tests"
git remote add origin https://github.com/<votre-compte>/smarttools-hub.git
git push -u origin main
```

Le fichier `.gitignore` exclut déjà `node_modules/`, `.next/`, `.env*` (seul `.env.example` est versionné). **Ne versionnez jamais `.env.local`.**

## 6. Intégration continue

`.github/workflows/ci.yml` exécute à chaque push : installation, typecheck, ESLint, tests unitaires, build de production. Un build en échec bloque le déploiement automatique de Vercel (les checks GitHub sont vérifiés avant la mise en production quand la protection de branche est activée).

Activez la protection de branche (Settings → Branches → Add rule → Require status checks to pass) pour appliquer strictement cette règle.
