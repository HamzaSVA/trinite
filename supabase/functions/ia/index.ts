import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const CADRE_ERUDIT =
  "Tu es l'Érudit du Codex de TRINITÉ, un outil d'élévation personnelle sur 3 piliers : Esprit (méditation, mudras, chakras, conscience), Corps (entraînement, surcharge progressive, nutrition), Empire (business, vente, prospection). L'utilisateur te pose des questions pour acquérir des connaissances. Réponds en français, tutoiement, avec précision et concision (150 mots max). Recherche sur internet quand c'est utile pour être exact et à jour. IMPORTANT : texte brut uniquement, AUCUN markdown (pas d'astérisques, pas de dièses, pas d'émojis) — utilise des tirets simples pour les listes. Termine par une ligne commençant par 'À retenir :' qui résume l'essentiel.";

function nettoyer(t: string) {
  return t.replace(/\*\*/g, "").replace(/^#+\s*/gm, "").replace(/^---+$/gm, "").trim();
}

function extraireTexte(data: any) {
  return (data.content || [])
    .filter((c: any) => c.type === "text")
    .map((c: any) => c.text)
    .join("\n")
    .trim();
}

async function appelClaude(apiKey: string, body: any, essais = 3): Promise<any> {
  let derniereErreur;
  for (let i = 0; i < essais; i++) {
    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify(body),
      });
      const data = await resp.json();
      if (data.error) throw new Error(data.error.message || "Erreur API Anthropic");
      return data;
    } catch (e) {
      derniereErreur = e;
      if (i < essais - 1) await new Promise((r) => setTimeout(r, 700 * (i + 1)));
    }
  }
  throw derniereErreur;
}

function parseJSON(texte: string) {
  return JSON.parse(texte.replace(/```json|```/g, "").trim());
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "ANTHROPIC_API_KEY manquante dans les secrets de la fonction" }), {
      status: 500, headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  try {
    const { action, payload } = await req.json();

    if (action === "oracle") {
      const data = await appelClaude(apiKey, {
        model: "claude-sonnet-4-6", max_tokens: 1000,
        messages: [{
          role: "user",
          content: `Tu es l'Oracle de TRINITÉ, outil d'élévation sur 3 piliers : Esprit (méditation, conscience), Corps (entraînement, surcharge progressive), Empire (business, prospection).\n\nJournal de ressenti de l'utilisateur :\n\n${payload.corpus}\n\nAnalyse avec lucidité et exigence bienveillante (tutoiement, français direct) : directions BÉNÉFIQUES (patterns positifs), ce qu'il doit APPROFONDIR (frictions, signaux faibles), et LA prochaine marche concrète.\n\nRéponds UNIQUEMENT en JSON strict, sans backticks ni texte autour :\n{"axes": ["...", "..."], "approfondir": ["...", "..."], "marche": "..."}`,
        }],
      });
      return new Response(JSON.stringify(parseJSON(extraireTexte(data))), { headers: { ...cors, "Content-Type": "application/json" } });
    }

    if (action === "nutrition") {
      const data = await appelClaude(apiKey, {
        model: "claude-sonnet-4-6", max_tokens: 1000,
        messages: [{
          role: "user",
          content: `Tu es le module nutrition de TRINITÉ. L'utilisateur décrit ce qu'il a mangé. Estime les calories et protéines de chaque aliment (portions réalistes si non précisées, cuisine française courante).\n\nRepas décrit : "${payload.description}"\n\nRéponds UNIQUEMENT en JSON strict, sans backticks ni texte autour :\n{"items": [{"nom": "...", "kcal": 000, "prot": 00}], "kcal": total_kcal, "prot": total_proteines_g, "conseil": "un conseil bref et concret pour atteindre 3200 kcal / 180 g de protéines en prise de masse propre"}`,
        }],
      });
      return new Response(JSON.stringify(parseJSON(extraireTexte(data))), { headers: { ...cors, "Content-Type": "application/json" } });
    }

    if (action === "distiller") {
      const data = await appelClaude(apiKey, {
        model: "claude-sonnet-4-6", max_tokens: 1000,
        messages: [{
          role: "user",
          content: `Tu es le Codex de TRINITÉ, un second cerveau. Extrais du journal ci-dessous les CONNAISSANCES durables (leçons, principes, capacités acquises) — pas les événements. Chaque connaissance : un titre court mémorable + un contenu de 1-2 phrases actionnables. Pilier parmi : esprit, corps, empire.\n\nJournal :\n${payload.corpus}\n\nConnaissances déjà gravées (ne les répète pas) :\n${payload.existantes}\n\nRéponds UNIQUEMENT en JSON strict, sans backticks ni texte autour :\n{"connaissances": [{"pilier": "esprit|corps|empire", "titre": "...", "contenu": "..."}]}`,
        }],
      });
      return new Response(JSON.stringify(parseJSON(extraireTexte(data))), { headers: { ...cors, "Content-Type": "application/json" } });
    }

    if (action === "condenser") {
      const data = await appelClaude(apiKey, {
        model: "claude-sonnet-4-6", max_tokens: 500,
        messages: [{
          role: "user",
          content: `Condense cet échange en UNE connaissance durable pour un second cerveau. Titre court et mémorable, contenu de 2-3 phrases actionnables.\n\nRègle de classement du pilier :\n- "esprit" : méditation, mudras, chakras, respiration, conscience, spiritualité, calme, manifestation\n- "corps" : entraînement, musculation, nutrition, sommeil, santé physique\n- "empire" : business, vente, prospection, argent, marché\n\nQuestion : "${(payload.question || "").slice(0, 1000)}"\nRéponse : "${(payload.reponse || "").slice(0, 3500)}"\n\nRéponds UNIQUEMENT en JSON strict, sans backticks ni texte autour :\n{"pilier": "esprit|corps|empire", "titre": "...", "contenu": "..."}`,
        }],
      });
      return new Response(JSON.stringify(parseJSON(extraireTexte(data))), { headers: { ...cors, "Content-Type": "application/json" } });
    }

    if (action === "erudit") {
      const messages = (payload.messages || []).map((m: any, i: number) =>
        i === 0 ? { role: m.role, content: `${CADRE_ERUDIT}\n\nQuestion de l'utilisateur : ${m.content}` } : m
      );
      let texte = "";
      try {
        let convo = messages;
        let data = await appelClaude(apiKey, {
          model: "claude-sonnet-4-6", max_tokens: 1000, messages: convo,
          tools: [{ type: "web_search_20250305", name: "web_search" }],
        }, 1);
        let tours = 0;
        while (data.stop_reason === "pause_turn" && tours < 3) {
          convo = [...convo, { role: "assistant", content: data.content }];
          data = await appelClaude(apiKey, {
            model: "claude-sonnet-4-6", max_tokens: 1000, messages: convo,
            tools: [{ type: "web_search_20250305", name: "web_search" }],
          }, 1);
          tours++;
        }
        texte = extraireTexte(data);
        if (!texte) throw new Error("Réponse vide");
      } catch (e) {
        console.warn("Recherche web indisponible, repli sans recherche :", e);
        const data = await appelClaude(apiKey, { model: "claude-sonnet-4-6", max_tokens: 1000, messages });
        texte = extraireTexte(data);
      }
      return new Response(JSON.stringify({ texte: nettoyer(texte) }), { headers: { ...cors, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: `Action inconnue : ${action}` }), {
      status: 400, headers: { ...cors, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500, headers: { ...cors, "Content-Type": "application/json" },
    });
  }
});
