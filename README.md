# France Cleantech Industries

Préversion statique du site public de [France Cleantech Industries](https://www.france-cleantech-industries.com/), préparée pour Hostinger.

Le contenu éditorial se trouve dans `src/content/`. Aucun backend n'est introduit : les formulaires de contact et de newsletter préparent un message avec `mailto:`.

## Commandes

```bash
npm ci
npm run dev          # http://localhost:4321/
npm run lint
npm run typecheck
npm run build
npm run preview
npm run check:site   # routes, liens internes, absence de secrets
npm run verify       # lint + typecheck + build + check:site
npm run pack:hostinger  # bundle maintenance + site sous /site/
```

Prérequis : Node 20+.

## Éditer le contenu

| Zone | Fichiers |
| --- | --- |
| Textes de pages | `src/content/pages/*.md` |
| Fiches membres | `src/content/members/*.md` |
| Articles | `src/content/articles/*.md` |
| Documents | `src/content/documents/*.md` + PDF dans `public/documents/` |
| Coordonnées, bureau, LinkedIn | `src/content/site.json` |
| Médias | `public/images/` |

Les champs `listed: false` conservent une fiche (URL WordPress) hors de l'annuaire courant. C'est le cas de Sylfen.

## URLs conservées

- `/`, `/notre-histoire/`, `/membres/`, `/contact/`, `/actualites/`
- fiches membres à la racine (`/enertime/`, `/exora/`, …)
- articles à la racine (`/nouveau-site-fci/`, …)
- `/documents-france-cleantech-industries/`
- `/document/<slug>/`
- `/finance-cleantechs-industrielles-francaises/`

Redirections statiques : `/nos-membres/` → `/membres/`, `/home-page/` → `/`, `/document-library/` → documents, `/sitemaps/` → sitemap. Route réelle : `/document-search/`.

## Configuration des URL

Le domaine canonique par défaut est `https://france-cleantech-industries.com`.
La commande Hostinger construit la préversion complète sous `/site/` et adapte
le sitemap à cette adresse. Le build standard reste prévu pour une publication
ultérieure à la racine du domaine.

## Bundle Hostinger (hors déploiement)

`npm run pack:hostinger` construit le site avec `BASE_PATH=/site/` puis assemble un dossier `dist-hostinger/` :

- `/` : page maintenance publique (`maintenance-site/`, `noindex,nofollow`, assets locaux)
- `/site/` : site Astro complet, liens et assets préfixés `/site/`

Le bundle exclut `qa/`, captures d'écran, secrets et `.htpasswd`. Aucun mot de passe ni hash n'est versionné. La protection Basic Auth de `/site` se configure uniquement dans le panneau Hostinger, après un GO humain. Cette commande ne publie rien et ne touche pas au DNS.

Le build racine habituel (`npm run build` / `npm run verify`) reste inchangé.

## Import WordPress

Source vérifiée le 2026-08-28 via l'API publique :

- 32 pages, 4 articles, 299 médias
- import limité aux pages et médias nécessaires (accueil, histoire, membres, fiches, documents, étude, actualités, contact)

Aucun contenu n'a été inventé. Les emojis du thème WordPress ont été retirés à la normalisation. Le formulaire de contact Divi et l'inscription Mailchimp n'ont pas été reproduits.

## Hors périmètre

Pas de push, merge, déploiement, secret, ni modification DNS/MX/WordPress depuis ce worktree.
