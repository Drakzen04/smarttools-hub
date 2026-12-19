# Guide — Préparation et demande Google AdSense

> ⚠️ Ce guide prépare la demande ; **aucune action ne garantit l'approbation**. Ne modifiez pas le code avant l'approbation du compte.

## État actuel du module publicitaire

Le module (`src/config/ads.ts` + `src/components/advertisements/`) est **prêt, entièrement câblé et désactivé** :

- `ADSENSE_ENABLED=false` par défaut → **aucun script AdSense n'est chargé** (vérifié : 0 occurrence dans le HTML servi).
- Aucune fausse publicité, aucun emplacement décoratif : les composants ne rendent rien quand la publicité est désactivée.
- Les emplacements prévus (`toolPage`, `afterContent`) sont **séparés des commandes des outils** et ne se superposent jamais aux boutons Télécharger / Générer / Convertir / Copier (exigence §9.2 du cahier des charges).
- Le script officiel n'est chargé que si **trois conditions sont cumulées** :
  1. le propriétaire active (`ADSENSE_ENABLED=true`) et configure un ID éditeur — évalué **côté serveur** ;
  2. l'environnement est la production (`NODE_ENV=production`) ;
  3. le visiteur a **explicitement accepté les cookies publicitaires** (bannière de consentement).
- Architecture (correction v1.1) : `ADSENSE_ENABLED` est une variable serveur ; elle est évaluée une fois dans le layout (`adsActive()`) puis transmise aux composants clients (`AdSenseGate` pour le script, `AdSlot` pour les emplacements) via une prop `enabled`. Le gating est couvert par des tests unitaires (`tests/unit/ads-gating.test.ts`).

## 1. Conditions préalables exigées par Google

Avant de demander AdSense, le site doit :

- [x] Être en ligne sur un domaine réel (pas localhost ni vercel.app — un domaine personnalisé est recommandé).
- [x] Contenir du contenu original et utile — **acquis** : 20 outils fonctionnels + contenu éditorial original EN/FR.
- [x] Avoir une navigation claire — **acquis**.
- [x] Avoir des pages légales complètes — **acquis** : À propos, Contact, Confidentialité, CGU, Cookies, Avertissement.
- [x] Ne pas nécessiter de compte pour utiliser le service — **acquis**.
- [ ] Recevoir du trafic réel et disposer d'un historique de contenu (plusieurs semaines après mise en ligne).
- [ ] Respecter les règles du programme AdSense (lisez-les intégralement avant la demande).

## 2. Demande d'approbation

1. [adsense.google.com](https://adsense.google.com) → **S'inscrire** avec le compte Google du propriétaire.
2. Ajoutez le site `https://votre-domaine.com`.
3. Google demande la vérification de propriété : **Search Console est déjà configuré** (voir `search-console.md`) — la vérification peut être réutilisée. Sinon, placez le fichier proposé dans `public/`.
4. Renseignez les informations de paiement (aucun prélèvement ; c'est pour les versements).
5. Soumettez la demande et **attendez le verdict par e-mail** (quelques jours à quelques semaines).

## 3. Après approbation — activation technique

1. Créez des **blocs d'annonces display responsives** dans l'interface AdSense et notez leurs IDs d'emplacement (`data-ad-slot`).
2. Récupérez l'ID éditeur (`ca-pub-…`).
3. Dans les variables d'environnement de production :

```
ADSENSE_ENABLED=true
NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX
NEXT_PUBLIC_ADSENSE_SLOT_TOOL_PAGE=<id>
NEXT_PUBLIC_ADSENSE_SLOT_AFTER_CONTENT=<id>
```

4. Redéployez. Le script officiel se charge alors (et seulement) si le visiteur accepte les cookies publicitaires. La CSP s'étend automatiquement aux domaines Google (voir `next.config.ts`).
5. Vérifiez en production : la balise `<ins class="adsbygoogle">` n'apparaît qu'après consentement, et le script `pagead2.googlesyndication.com` n'est chargé qu'après acceptation.
6. **Ajoutez un fichier `ads.txt`** à la racine (`public/ads.txt`) avec la ligne fournie par Google :

```
google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
```

## 4. Règles à respecter en permanence

- Ne cliquez jamais sur vos propres publicités ; n'incitez jamais au clic.
- Ne placez jamais d'annonce à côté des boutons d'action des outils (le composant actuel l'empêche par conception).
- Ne masquez pas les annonces sous d'autres éléments ; pas de pop-up.
- Toute modification du code officiel AdSense est interdite.
- La publicité doit rester clairement identifiable et séparée du contenu fonctionnel.

## 5. Conception des emplacements (déjà implémentée)

| Emplacement | Position | Component |
| --- | --- | --- |
| `afterContent` | Après le contenu éditorial / FAQ des pages d'outils | `<AdSlot placement="afterContent" enabled={adsActive()} />` (page `[slug]`) |
| `toolPage` | Zone secondaire de certaines pages d'outils (réservé) | `<AdSlot placement="toolPage" enabled={adsActive()} />` |

Le script officiel est monté une seule fois dans le layout `[locale]` via `<AdSenseGate enabled={adsActive()} />`, qui ajoute la condition de consentement visiteur.

Aucun emplacement n'interrompt un outil, ne recouvre l'interface ni n'apparaît en pop-up. Les erreurs de chargement publicitaire sont silencieuses : l'outil continue de fonctionner normalement.
