# TRINITÉ — Esprit · Corps · Empire

SaaS d'élévation personnelle : quêtes par pilier, journal de ressenti, analyse IA (Oracle).

## Stack
- React + Vite
- Supabase (projet `trinite`, région eu-west-3) — tables `quetes`, `ressentis`, `profil`
- Edge Function `oracle` (Claude via API Anthropic, clé côté serveur)
- Hébergement : Vercel

## Lancer en local
```bash
npm install
npm run dev
```

## Variables d'environnement (.env)
```
VITE_SUPABASE_URL=https://dnelignyrfjoftcwmncq.supabase.co
VITE_SUPABASE_KEY=<clé publishable du projet>
```

## Oracle
La fonction Edge `oracle` lit le secret `ANTHROPIC_API_KEY`
(Dashboard Supabase → Edge Functions → oracle → Secrets).

## ⚠️ Prototype mono-utilisateur
RLS ouvert à l'anon : quiconque a l'URL peut lire/écrire.
Prochaine étape : Supabase Auth + policies liées à auth.uid().
