import { createClient } from "@supabase/supabase-js";

// Valeurs publiques par conception (clé "publishable", protégée par les policies RLS
// côté base de données) — pas besoin de variables d'environnement pour ces deux-là.
const url = "https://dnelignyrfjoftcwmncq.supabase.co";
const key = "sb_publishable_ovTzode-OyUsMemEp4Oz-Q_h9lJy_6c";

export const supabase = createClient(url, key);
