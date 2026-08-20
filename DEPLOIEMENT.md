# TRINITÉ — Étapes de déploiement restantes

## ✅ Déjà fait
- Projet Supabase `trinite` créé (ref `dnelignyrfjoftcwmncq`, région Paris, gratuit)
- Schéma complet en base : `quetes`, `ressentis`, `profil`, `repas`, `notes`, `messages_erudit`
- App React (`src/App.jsx`) branchée sur Supabase, build vérifié (`npm run build` passe)
- Code de l'Edge Function prêt : `supabase/functions/ia/index.ts`

## ❌ Bloqué côté outils (popups d'approbation non reçus)
Ces 3 actions n'ont pas pu passer automatiquement — à faire toi-même,
ça prend 10 minutes :

### 1. Récupérer l'URL et la clé Supabase
Dashboard Supabase → projet `trinite` → Settings → API
- Copie "Project URL" → colle dans `.env` (`VITE_SUPABASE_URL`)
- Copie la clé "anon public" ou "publishable" → colle dans `.env` (`VITE_SUPABASE_KEY`)

### 2. Déployer l'Edge Function `ia`
Le fichier est prêt dans `supabase/functions/ia/index.ts`. Deux façons :
- **Via le CLI Supabase** (si installé) :
  ```bash
  supabase functions deploy ia --project-ref dnelignyrfjoftcwmncq --no-verify-jwt
  ```
- **Via le Dashboard** : Edge Functions → Create a new function → nom `ia` →
  colle le contenu de `supabase/functions/ia/index.ts` → Deploy

### 3. Ajouter le secret ANTHROPIC_API_KEY
Dashboard Supabase → Edge Functions → `ia` → Secrets
→ ajoute `ANTHROPIC_API_KEY` avec ta clé de console.anthropic.com

## Ensuite : GitHub + Vercel
1. Dézippe ce repo, `git init`, `git add .`, `git commit -m "v1"`,
   crée un dépôt vide sur github.com et `git push`
2. Sur vercel.com → New Project → importe le dépôt GitHub
3. Dans les Environment Variables de Vercel, ajoute :
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_KEY`
   (les mêmes valeurs que ton `.env`)
4. Deploy — tu obtiens une URL publique type `trinite.vercel.app`

## ⚠️ Avant de partager le lien à qui que ce soit
RLS est actuellement ouvert à tous (accès anon complet) — n'importe qui
avec l'URL peut lire/écrire tes données. Ajouter Supabase Auth +
policies liées à `auth.uid()` avant tout partage.
