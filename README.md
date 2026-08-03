# Orbital Hatchery

Un idle game web inspiré de la boucle économique des jeux de ferme incrémentaux : éclosion manuelle, production automatique, habitats, flotte de transport, recherches, progression hors ligne, paliers de produit, prestige, monnaie permanente, missions, ordres limités, boosts et drones.

Le projet utilise une identité, des noms, des textes et des visuels originaux. Aucun asset ni code propriétaire d'un autre jeu n'est inclus.

## Lancer en local

```bash
npm install
npm run dev
```

Ouvre ensuite `http://localhost:3000`.

## Déployer sur Vercel

1. Crée un nouveau dépôt GitHub.
2. Téléverse tout le contenu de ce dossier à la racine du dépôt.
3. Dans Vercel, choisis **Add New → Project** puis importe le dépôt.
4. Vercel détecte automatiquement Next.js : aucun réglage supplémentaire n'est nécessaire.
5. Clique sur **Deploy**.

## Sauvegarde

La progression est stockée dans `localStorage` sous la clé `orbital-hatchery-save-v1`. Elle reste donc liée au navigateur et à l'appareil. Pour une synchronisation multi-appareils, ajoute ensuite une base de données et un système de compte.

## Structure

- `app/page.tsx` : point d'entrée.
- `components/IdleFarmGame.tsx` : interface et actions du jeu.
- `lib/game.ts` : données d'équilibrage, calculs économiques et sauvegarde.
- `app/globals.css` : direction artistique, animations et responsive.

## Personnalisation rapide

Les principales valeurs d'équilibrage sont centralisées dans `lib/game.ts` :

- `EGG_TIERS`
- `HABITATS`
- `VEHICLES`
- `RESEARCH`
- `EPIC_RESEARCH`
- `MISSIONS`
- `CONTRACTS`

## Commandes

```bash
npm run dev
npm run typecheck
npm run build
npm start
```

## Compatibilité Vercel / TypeScript

Le projet verrouille TypeScript sur la version `6.0.3`. Ne remplacez pas cette version par TypeScript 7 tant que la version de Next.js utilisée ne prend pas en charge sa nouvelle API de compilateur.

Si Vercel a mis en cache une ancienne installation :

1. poussez le nouveau `package.json` sur GitHub ;
2. dans Vercel, ouvrez **Deployments** ;
3. relancez le déploiement avec **Redeploy** puis décochez **Use existing Build Cache**.
