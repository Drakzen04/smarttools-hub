# Guide — Google Analytics 4

## Principe de ce projet

L'application mesure **uniquement des évènements anonymes d'usage** (quel outil a été ouvert, utilisé, a réussi, a produit un téléchargement). **Le contenu traité par les outils n'est jamais transmis** : ni textes, ni fichiers, ni adresses, ni citations.

De plus, GA4 n'est chargé que si :
1. `NEXT_PUBLIC_GA_MEASUREMENT_ID` est défini, **et**
2. le visiteur a accepté les cookies de mesure dans la bannière de consentement.

## 1. Créer la propriété

1. Sur [analytics.google.com](https://analytics.google.com) → **Admin → Créer → Propriété**.
2. Renseignez le fuseau horaire, la devise, puis créez un **flux Web** avec `https://votre-domaine.com`.
3. Copiez l'**ID de mesure** (format `G-XXXXXXXXXX`).

## 2. Activation dans le projet

Dans les variables d'environnement (Vercel → Settings → Environment Variables) :

```
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

Redéployez. C'est tout : le code d'initialisation (`src/lib/analytics/analytics.ts`) est déjà branché et respecte le consentement.

## 3. Évènements mesurés

| Évènement GA4 | Déclencheur | Paramètres |
| --- | --- | --- |
| `page_view` | Chargement d'une page (standard) | — |
| `tool_open` | Ouverture d'une page d'outil | `tool_id` |
| `tool_use` | Première interaction avec un outil | `tool_id` |
| `tool_success` | Traitement réussi | `tool_id` |
| `tool_error` | Erreur de traitement | `tool_id`, `error_type` |
| `file_download` | Téléchargement généré | `tool_id` |
| `language_change` | Changement de langue | `locale` |
| `theme_change` | Changement de thème | — |

## 4. Rapports utiles

- **Engagement → Évènements** : volume par évènement.
- **Exploration** : table `tool_id` × `tool_success` pour identifier les outils les plus utilisés.
- **Rétention / Utilisateurs actifs** : audience générale.

## 5. Conformité

- Aucun contenu saisi dans les outils n'est transmis (à vérifier au besoin dans l'onglet Réseau : les requêtes `collect` de GA4 ne contiennent que les paramètres listés ci-dessus).
- La bannière de consentement permet de refuser la mesure — le refus est aussi simple que l'acceptation (exigence Google et RGPD).
- IP anonymisée à l'activation (`anonymize_ip: true`).
- Les rapports « Temps réel » confirment en une minute que la mesure fonctionne après déploiement.
