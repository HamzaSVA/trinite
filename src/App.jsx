import { useState, useEffect, useMemo } from "react";
import { supabase } from "./lib/supabase";

// ─────────────────────────────────────────────
// TRINITÉ — Esprit · Corps · Empire
// Données : Supabase (quetes, ressentis, profil, repas, notes, messages_erudit)
// IA : Edge Function `oracle` (modes: oracle / nutrition / distillation / erudit / graver)
// ─────────────────────────────────────────────

const PILIERS = {
  esprit: { label: "Esprit", color: "#9B7BFF", soft: "rgba(155,123,255,0.12)", desc: "Méditation · Chakras · Conscience" },
  corps: { label: "Corps", color: "#FF6B4A", soft: "rgba(255,107,74,0.12)", desc: "Surcharge progressive · Masse · Discipline" },
  empire: { label: "Empire", color: "#E8B84B", soft: "rgba(232,184,75,0.12)", desc: "Business · Prospection · Cashflow" },
};

const SEUIL_AUTOMATISME = 66;
const NIVEAUX = ["Initié", "Disciple", "Adepte", "Maître", "Souverain"];
const OBJECTIFS = { kcal: 3200, prot: 180 };

function niveau(xp) {
  const idx = Math.min(Math.floor(xp / 200), NIVEAUX.length - 1);
  return { nom: NIVEAUX[idx], pct: idx === NIVEAUX.length - 1 ? 100 : ((xp - idx * 200) / 200) * 100 };
}

async function appelOracle(mode, payload) {
  const { data, error } = await supabase.functions.invoke("oracle", { body: { mode, ...payload } });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}

function TriangleVolonte({ progres }) {
  const cx = 150, top = 26, bl = [38, 214], br = [262, 214];
  const apex = [cx, top];
  const centre = [cx, (top + 214 + 214) / 3];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const pE = lerp(centre, apex, Math.max(progres.esprit, 0.06));
  const pC = lerp(centre, bl, Math.max(progres.corps, 0.06));
  const pB = lerp(centre, br, Math.max(progres.empire, 0.06));
  const poly = (pts) => pts.map((p) => p.join(",")).join(" ");
  return (
    <svg viewBox="0 0 300 240" style={{ width: "100%", maxWidth: 300, display: "block", margin: "0 auto" }}>
      <defs>
        <linearGradient id="fillTri" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#FF6B4A" stopOpacity="0.55" />
          <stop offset="50%" stopColor="#E8B84B" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#9B7BFF" stopOpacity="0.65" />
        </linearGradient>
      </defs>
      <polygon points={poly([apex, bl, br])} fill="none" stroke="rgba(237,232,220,0.22)" strokeWidth="1.5" />
      {[apex, bl, br].map((p, i) => (
        <line key={i} x1={centre[0]} y1={centre[1]} x2={p[0]} y2={p[1]} stroke="rgba(237,232,220,0.08)" strokeWidth="1" />
      ))}
      <polygon points={poly([pE, pC, pB])} fill="url(#fillTri)" stroke="rgba(237,232,220,0.5)" strokeWidth="1" />
      <circle cx={apex[0]} cy={apex[1]} r="4.5" fill="#9B7BFF" />
      <circle cx={bl[0]} cy={bl[1]} r="4.5" fill="#FF6B4A" />
      <circle cx={br[0]} cy={br[1]} r="4.5" fill="#E8B84B" />
      <text x={apex[0]} y={apex[1] - 10} textAnchor="middle" fill="#9B7BFF" fontSize="11" letterSpacing="2" fontFamily="Jost, sans-serif">ESPRIT</text>
      <text x={bl[0]} y={bl[1] + 18} textAnchor="middle" fill="#FF6B4A" fontSize="11" letterSpacing="2" fontFamily="Jost, sans-serif">CORPS</text>
      <text x={br[0]} y={br[1] + 18} textAnchor="middle" fill="#E8B84B" fontSize="11" letterSpacing="2" fontFamily="Jost, sans-serif">EMPIRE</text>
    </svg>
  );
}

function BarreAutomatisme({ n, color }) {
  const pct = Math.min((n / SEUIL_AUTOMATISME) * 100, 100);
  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, letterSpacing: "0.15em", opacity: 0.55, marginBottom: 4 }}>
        <span>AUTOMATISME</span>
        <span>{n} / {SEUIL_AUTOMATISME} répétitions</span>
      </div>
      <div style={{ height: 4, borderRadius: 2, background: "rgba(237,232,220,0.1)" }}>
        <div style={{ height: "100%", width: `${pct}%`, borderRadius: 2, background: color, transition: "width 0.4s ease" }} />
      </div>
    </div>
  );
}

function Jauge({ label, valeur, objectif, unite, color }) {
  const pct = Math.min((valeur / objectif) * 100, 100);
  return (
    <div style={{ flex: 1 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 6 }}>
        <span style={{ letterSpacing: "0.15em", opacity: 0.55 }}>{label}</span>
        <span style={{ fontWeight: 600 }}>{Math.round(valeur)} <span style={{ opacity: 0.5, fontWeight: 300 }}>/ {objectif} {unite}</span></span>
      </div>
      <div style={{ height: 8, borderRadius: 4, background: "rgba(237,232,220,0.1)" }}>
        <div style={{ height: "100%", width: `${pct}%`, borderRadius: 4, background: color, transition: "width 0.5s ease" }} />
      </div>
    </div>
  );
}

export default function App() {
  const [vue, setVue] = useState("sanctuaire");
  const [quetes, setQuetes] = useState([]);
  const [ressentis, setRessentis] = useState([]);
  const [profil, setProfil] = useState({ xp_total: 0, intention: null });
  const [repas, setRepas] = useState([]);
  const [objectifs, setObjectifs] = useState([]);
  const [objSaisies, setObjSaisies] = useState({});
  const [notes, setNotes] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState(null);

  const [onglet, setOnglet] = useState("esprit");
  const [ouverte, setOuverte] = useState(null);
  const [brouillons, setBrouillons] = useState({});
  const [nouvelleQuete, setNouvelleQuete] = useState("");
  const [intentionSaisie, setIntentionSaisie] = useState("");

  // Oracle
  const [oracle, setOracle] = useState(null);
  const [oracleEtat, setOracleEtat] = useState("repos");

  // Nutrition
  const [repasSaisie, setRepasSaisie] = useState("");
  const [nutriEtat, setNutriEtat] = useState("repos");

  // Codex
  const [pilierCodex, setPilierCodex] = useState("empire");
  const [noteTitre, setNoteTitre] = useState("");
  const [noteContenu, setNoteContenu] = useState("");
  const [propositions, setPropositions] = useState([]);
  const [distilleEtat, setDistilleEtat] = useState("repos");

  // Érudit
  const [chatMessages, setChatMessages] = useState([]);
  const [chatSaisie, setChatSaisie] = useState("");
  const [chatEtat, setChatEtat] = useState("repos");
  const [chatErreur, setChatErreur] = useState("");
  const [gravureEnCours, setGravureEnCours] = useState(null);

  const charger = async () => {
    try {
      const [q, r, p, rep, n, o] = await Promise.all([
        supabase.from("quetes").select("*").order("created_at"),
        supabase.from("ressentis").select("*").order("created_at"),
        supabase.from("profil").select("*").eq("id", 1).single(),
        supabase.from("repas").select("*").order("created_at"),
        supabase.from("notes").select("*").order("created_at"),
        supabase.from("objectifs").select("*").order("created_at"),
      ]);
      if (q.error || r.error || p.error || rep.error || n.error || o.error) throw q.error || r.error || p.error || rep.error || n.error || o.error;
      setQuetes(q.data);
      setRessentis(r.data);
      setProfil(p.data);
      setRepas(rep.data);
      setNotes(n.data);
      setObjectifs(o.data);
      setErreur(null);
    } catch (e) {
      console.error(e);
      setErreur("Connexion à la base impossible. Recharge la page.");
    } finally {
      setChargement(false);
    }
  };

  useEffect(() => { charger(); }, []);

  const journalDe = (queteId) => ressentis.filter((r) => r.quete_id === queteId);

  const progres = useMemo(() => {
    const calc = (pil) => {
      const q = quetes.filter((x) => x.pilier === pil);
      if (!q.length) return 0;
      return q.filter((x) => x.fait).reduce((s, x) => s + x.xp, 0) / q.reduce((s, x) => s + x.xp, 0);
    };
    return { esprit: calc("esprit"), corps: calc("corps"), empire: calc("empire") };
  }, [quetes]);

  const volonte = Math.round(((progres.esprit + progres.corps + progres.empire) / 3) * 100) || 0;
  const niv = niveau(profil.xp_total);
  const totalEntrees = ressentis.length;
  const totauxJour = repas.reduce((s, r) => ({ kcal: s.kcal + Number(r.kcal), prot: s.prot + Number(r.proteines) }), { kcal: 0, prot: 0 });

  const basculer = async (q) => {
    const fait = !q.fait;
    const delta = fait ? q.xp : -q.xp;
    setQuetes((prev) => prev.map((x) => (x.id === q.id ? { ...x, fait } : x)));
    setProfil((prev) => ({ ...prev, xp_total: prev.xp_total + delta }));
    const [a, b] = await Promise.all([
      supabase.from("quetes").update({ fait }).eq("id", q.id),
      supabase.from("profil").update({ xp_total: profil.xp_total + delta, updated_at: new Date().toISOString() }).eq("id", 1),
    ]);
    if (a.error || b.error) charger();
  };

  const majBrouillon = (id, champ, val) =>
    setBrouillons((b) => ({ ...b, [id]: { texte: "", intensite: 3, ...b[id], [champ]: val } }));

  const enregistrerRessenti = async (queteId) => {
    const b = brouillons[queteId];
    if (!b || !b.texte?.trim()) return;
    const { data, error } = await supabase
      .from("ressentis")
      .insert({ quete_id: queteId, intensite: b.intensite ?? 3, texte: b.texte.trim() })
      .select()
      .single();
    if (error) { setErreur("Ressenti non enregistré. Réessaie."); return; }
    setRessentis((prev) => [...prev, data]);
    setBrouillons((prev) => ({ ...prev, [queteId]: { texte: "", intensite: 3 } }));
  };

  const ajouter = async () => {
    const t = nouvelleQuete.trim();
    if (!t) return;
    const { data, error } = await supabase.from("quetes").insert({ pilier: onglet, titre: t, xp: 15 }).select().single();
    if (error) { setErreur("Quête non créée. Réessaie."); return; }
    setQuetes((prev) => [...prev, data]);
    setNouvelleQuete("");
  };

  const fixerIntention = async () => {
    const t = intentionSaisie.trim();
    if (!t) return;
    setProfil((prev) => ({ ...prev, intention: t }));
    await supabase.from("profil").update({ intention: t, updated_at: new Date().toISOString() }).eq("id", 1);
  };

  const majObjectif = async (obj) => {
    const brut = (objSaisies[obj.id] ?? "").toString().replace(",", ".").trim();
    const val = parseFloat(brut);
    if (isNaN(val)) return;
    setObjectifs((prev) => prev.map((o) => (o.id === obj.id ? { ...o, actuel: val } : o)));
    setObjSaisies((prev) => ({ ...prev, [obj.id]: "" }));
    const { error } = await supabase.from("objectifs").update({ actuel: val }).eq("id", obj.id);
    if (error) charger();
  };

  // ── ORACLE
  const consulterOracle = async () => {
    setOracleEtat("reflexion");
    setOracle(null);
    const corpus = quetes
      .map((q) => ({ q, j: journalDe(q.id) }))
      .filter(({ j }) => j.length)
      .map(({ q, j }) => `[${PILIERS[q.pilier].label}] ${q.titre} :\n` + j.map((e) => `- ${new Date(e.created_at).toLocaleDateString("fr-FR")} · intensité ${e.intensite}/5 · "${e.texte}"`).join("\n"))
      .join("\n\n");
    try {
      const r = await appelOracle("oracle", { corpus });
      setOracle(r);
      setOracleEtat("repos");
    } catch (e) {
      console.error(e);
      setOracleEtat("erreur");
    }
  };

  // ── NUTRITION
  const analyserRepas = async () => {
    const t = repasSaisie.trim();
    if (!t) return;
    setNutriEtat("reflexion");
    try {
      const r = await appelOracle("nutrition", { description: t });
      const { data, error } = await supabase.from("repas").insert({
        description: t,
        items: r.items || [],
        kcal: r.kcal || 0,
        proteines: r.prot || 0,
        conseil: r.conseil || "",
      }).select().single();
      if (error) throw error;
      setRepas((prev) => [...prev, data]);
      setRepasSaisie("");
      setNutriEtat("repos");
    } catch (e) {
      console.error(e);
      setNutriEtat("erreur");
    }
  };

  // ── CODEX : distiller
  const distiller = async () => {
    setDistilleEtat("reflexion");
    setPropositions([]);
    const corpus = quetes
      .map((q) => ({ q, j: journalDe(q.id) }))
      .filter(({ j }) => j.length)
      .map(({ q, j }) => `[${q.pilier}] ${q.titre} :\n` + j.map((e) => `- "${e.texte}"`).join("\n"))
      .join("\n\n");
    const existantes = notes.map((n) => `- [${n.pilier}] ${n.titre}`).join("\n");
    try {
      const r = await appelOracle("distillation", { corpus, existantes });
      setPropositions(r.connaissances || []);
      setDistilleEtat("repos");
    } catch (e) {
      console.error(e);
      setDistilleEtat("erreur");
    }
  };

  const graver = async (prop) => {
    const { data, error } = await supabase.from("notes").insert({
      pilier: prop.pilier, titre: prop.titre, contenu: prop.contenu, source: "distille",
    }).select().single();
    if (error) { setErreur("Connaissance non gravée. Réessaie."); return; }
    setNotes((prev) => [...prev, data]);
    setPropositions((prev) => prev.filter((p) => p !== prop));
  };

  const graverManuel = async () => {
    if (!noteTitre.trim() || !noteContenu.trim()) return;
    const { data, error } = await supabase.from("notes").insert({
      pilier: pilierCodex, titre: noteTitre.trim(), contenu: noteContenu.trim(), source: "manuel",
    }).select().single();
    if (error) { setErreur("Connaissance non gravée. Réessaie."); return; }
    setNotes((prev) => [...prev, data]);
    setNoteTitre("");
    setNoteContenu("");
  };

  // ── ÉRUDIT
  const devinerPilier = (txt) => {
    const t = txt.toLowerCase();
    if (/(mudra|chakra|m[ée]dit|conscience|spirit|respiration|astral|manifest|intention|calme|ancrage|[ée]nergie)/.test(t)) return "esprit";
    if (/(muscle|s[ée]ance|entra[iî]n|kcal|prot[ée]ine|masse|sport|hypertroph|surcharge|sommeil)/.test(t)) return "corps";
    if (/(vente|client|prospect|business|cold call|closing|setter|argent|cash|march[ée]|offre)/.test(t)) return "empire";
    return pilierCodex;
  };

  const envoyerErudit = async () => {
    const t = chatSaisie.trim();
    if (!t || chatEtat === "reflexion") return;
    const historique = [...chatMessages, { role: "user", content: t }];
    setChatMessages(historique);
    setChatSaisie("");
    setChatEtat("reflexion");
    try {
      const r = await appelOracle("erudit", { messages: historique.map(({ role, content }) => ({ role, content })) });
      setChatMessages((prev) => [...prev, { role: "assistant", content: r.reponse || "Je n'ai pas pu formuler de réponse. Reformule ta question." }]);
      setChatEtat("repos");
    } catch (e) {
      console.error(e);
      setChatMessages((prev) => prev.slice(0, -1));
      setChatSaisie(t);
      setChatErreur(String(e?.message || e));
      setChatEtat("erreur");
    }
  };

  const graverReponse = async (idx) => {
    const rep = chatMessages[idx];
    const question = chatMessages[idx - 1]?.content || "";
    if (!rep || gravureEnCours !== null) return;
    setGravureEnCours(idx);
    let note;
    try {
      note = await appelOracle("graver", { question, reponse: rep.content });
      if (!note?.titre || !note?.contenu) throw new Error("note incomplète");
    } catch (e) {
      console.warn("Condensation IA échouée, gravure de secours :", e);
      const retenir = rep.content.split(/À retenir\s*:/i)[1];
      note = {
        pilier: devinerPilier(question + " " + rep.content),
        titre: question.slice(0, 60) || "Connaissance de l'Érudit",
        contenu: (retenir || rep.content).trim().slice(0, 400),
      };
    }
    const pilierFinal = ["esprit", "corps", "empire"].includes(note.pilier) ? note.pilier : devinerPilier(question + " " + rep.content);
    const { data, error } = await supabase.from("notes").insert({
      pilier: pilierFinal, titre: note.titre, contenu: note.contenu, source: "erudit",
    }).select().single();
    if (!error) {
      setNotes((prev) => [...prev, data]);
      setChatMessages((prev) => prev.map((m, i) => (i === idx ? { ...m, gravee: true } : m)));
      setPilierCodex(pilierFinal);
    }
    setGravureEnCours(null);
  };

  const p = PILIERS[onglet];
  const listeActive = quetes.filter((q) => q.pilier === onglet);
  const pc = PILIERS[pilierCodex];
  const notesActives = notes.filter((n) => n.pilier === pilierCodex);

  const inputStyle = {
    width: "100%", padding: "10px 12px", borderRadius: 10, fontSize: 13,
    border: "1px solid rgba(237,232,220,0.18)", background: "rgba(14,11,26,0.6)",
    color: "#EDE8DC", fontFamily: "inherit", resize: "vertical",
  };

  if (chargement) {
    return (
      <div style={{ minHeight: "100vh", background: "#0E0B1A", color: "#EDE8DC", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Cinzel, serif", letterSpacing: "0.3em" }}>
        TRINITÉ
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#0E0B1A", color: "#EDE8DC", fontFamily: "Jost, 'Avenir Next', system-ui, sans-serif", padding: "24px 18px 60px" }}>
      <div style={{ maxWidth: 460, margin: "0 auto" }}>
        <header style={{ textAlign: "center", marginBottom: 16 }}>
          <h1 style={{ fontFamily: "Cinzel, serif", fontWeight: 700, fontSize: 28, letterSpacing: "0.28em", margin: 0 }}>TRINITÉ</h1>
          <p style={{ margin: "5px 0 0", fontSize: 11, letterSpacing: "0.3em", opacity: 0.55, fontWeight: 300 }}>ESPRIT · CORPS · EMPIRE</p>
        </header>

        {erreur && (
          <div style={{ marginBottom: 14, padding: "10px 14px", borderRadius: 12, border: "1px solid #FF6B4A", color: "#FF6B4A", fontSize: 13 }}>
            {erreur}
          </div>
        )}

        <nav style={{ display: "flex", gap: 6, marginBottom: 22, padding: 4, borderRadius: 14, border: "1px solid rgba(237,232,220,0.12)" }}>
          {[["sanctuaire", "SANCTUAIRE"], ["nutrition", "NUTRITION"], ["codex", "CODEX"]].map(([clé, label]) => (
            <button key={clé} onClick={() => setVue(clé)} style={{
              flex: 1, padding: "9px 0", borderRadius: 10, fontFamily: "Cinzel, serif",
              fontSize: 12, letterSpacing: "0.12em",
              color: vue === clé ? "#0E0B1A" : "rgba(237,232,220,0.65)",
              background: vue === clé ? "#EDE8DC" : "transparent",
              border: "none", fontWeight: 700,
            }}>{label}</button>
          ))}
        </nav>

        {/* ════════ SANCTUAIRE ════════ */}
        {vue === "sanctuaire" && (
          <>
            <TriangleVolonte progres={progres} />

            {/* Objectifs de fin d'année */}
            {objectifs.length > 0 && (
              <div style={{ margin: "14px 0 10px", padding: "14px 16px", border: "1px solid rgba(232,184,75,0.35)", borderRadius: 14, background: "rgba(232,184,75,0.04)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
                  <div style={{ fontFamily: "Cinzel, serif", fontSize: 15, letterSpacing: "0.15em" }}>DÉCEMBRE 2026</div>
                  <div style={{ fontSize: 11, opacity: 0.55 }}>
                    J-{Math.max(0, Math.ceil((new Date("2026-12-31") - new Date()) / 86400000))}
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {objectifs.map((o) => {
                    const denom = Number(o.cible) - Number(o.depart);
                    const pct = denom === 0 ? 100 : Math.max(0, Math.min(100, ((Number(o.actuel) - Number(o.depart)) / denom) * 100));
                    const couleur = PILIERS[o.pilier]?.color || "#EDE8DC";
                    return (
                      <div key={o.id}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 5 }}>
                          <span style={{ fontWeight: 300 }}>
                            <span style={{ color: couleur, letterSpacing: "0.1em", fontSize: 10 }}>{(PILIERS[o.pilier]?.label || "").toUpperCase()}</span>
                            {"  "}{o.titre}
                          </span>
                          <span style={{ fontWeight: 600 }}>{Number(o.actuel)} <span style={{ opacity: 0.5, fontWeight: 300 }}>/ {Number(o.cible)} {o.unite}</span></span>
                        </div>
                        <div style={{ height: 6, borderRadius: 3, background: "rgba(237,232,220,0.1)", marginBottom: 6 }}>
                          <div style={{ height: "100%", width: `${pct}%`, borderRadius: 3, background: couleur, transition: "width 0.5s ease" }} />
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          <input
                            value={objSaisies[o.id] ?? ""}
                            onChange={(e) => setObjSaisies((prev) => ({ ...prev, [o.id]: e.target.value }))}
                            onKeyDown={(e) => e.key === "Enter" && majObjectif(o)}
                            placeholder={`Nouvelle valeur (${o.unite})`}
                            inputMode="decimal"
                            style={{
                              flex: 1, padding: "7px 10px", borderRadius: 8, fontSize: 12,
                              border: "1px solid rgba(237,232,220,0.15)", background: "rgba(14,11,26,0.6)",
                              color: "#EDE8DC", fontFamily: "inherit",
                            }}
                          />
                          <button onClick={() => majObjectif(o)} style={{
                            padding: "0 14px", borderRadius: 8, fontSize: 12, fontFamily: "inherit",
                            border: `1px solid ${couleur}`, background: "transparent", color: couleur,
                          }}>MAJ</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "14px 0 10px", padding: "14px 16px", border: "1px solid rgba(237,232,220,0.14)", borderRadius: 14, background: "rgba(237,232,220,0.03)" }}>
              <div>
                <div style={{ fontSize: 11, letterSpacing: "0.2em", opacity: 0.55 }}>VOLONTÉ DU JOUR</div>
                <div style={{ fontFamily: "Cinzel, serif", fontSize: 26, fontWeight: 700 }}>{volonte}%</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 11, letterSpacing: "0.2em", opacity: 0.55 }}>RESSENTIS</div>
                <div style={{ fontSize: 20, fontWeight: 600 }}>{totalEntrees}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 11, letterSpacing: "0.2em", opacity: 0.55 }}>CODEX</div>
                <div style={{ fontSize: 20, fontWeight: 600 }}>{notes.length}</div>
              </div>
            </div>

            <div style={{ margin: "0 0 18px", padding: "12px 16px", border: "1px solid rgba(237,232,220,0.14)", borderRadius: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 8 }}>
                <span style={{ letterSpacing: "0.15em" }}>RANG — <strong style={{ fontFamily: "Cinzel, serif" }}>{niv.nom.toUpperCase()}</strong></span>
                <span style={{ opacity: 0.6 }}>{profil.xp_total} XP</span>
              </div>
              <div style={{ height: 6, borderRadius: 3, background: "rgba(237,232,220,0.1)" }}>
                <div style={{ height: "100%", width: `${niv.pct}%`, borderRadius: 3, background: "linear-gradient(90deg,#FF6B4A,#E8B84B,#9B7BFF)" }} />
              </div>
            </div>

            {/* Boussole intérieure */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 11, letterSpacing: "0.2em", opacity: 0.55, marginBottom: 8 }}>BOUSSOLE INTÉRIEURE</div>
              {profil.intention ? (
                <div onClick={() => { setIntentionSaisie(profil.intention); setProfil((prev) => ({ ...prev, intention: null })); }}
                  style={{ padding: "12px 16px", borderRadius: 14, fontStyle: "italic", fontWeight: 300, border: "1px solid rgba(155,123,255,0.35)", background: "rgba(155,123,255,0.07)" }}>
                  « {profil.intention} »
                </div>
              ) : (
                <div style={{ display: "flex", gap: 8 }}>
                  <input value={intentionSaisie} onChange={(e) => setIntentionSaisie(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && fixerIntention()}
                    placeholder="Fixe ton intention du jour…" style={{ ...inputStyle, flex: 1, width: "auto" }} />
                  <button onClick={fixerIntention} style={{ padding: "0 16px", borderRadius: 12, border: "1px solid rgba(237,232,220,0.25)", background: "rgba(237,232,220,0.06)", color: "#EDE8DC", fontFamily: "inherit", fontSize: 13 }}>Fixer</button>
                </div>
              )}
            </div>

            {/* Oracle */}
            <div style={{ marginBottom: 20, padding: 16, borderRadius: 14, border: "1px solid rgba(155,123,255,0.35)", background: "rgba(155,123,255,0.05)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: oracle || oracleEtat !== "repos" ? 12 : 0 }}>
                <div>
                  <div style={{ fontFamily: "Cinzel, serif", fontSize: 15, letterSpacing: "0.15em" }}>L'ORACLE</div>
                  <div style={{ fontSize: 11, opacity: 0.55, fontWeight: 300 }}>Analyse ton journal · révèle tes directions</div>
                </div>
                <button onClick={consulterOracle} disabled={oracleEtat === "reflexion" || totalEntrees === 0} style={{
                  padding: "9px 16px", borderRadius: 12, fontFamily: "inherit", fontSize: 12,
                  letterSpacing: "0.1em", border: "1px solid #9B7BFF", background: "rgba(155,123,255,0.15)",
                  color: "#9B7BFF", opacity: oracleEtat === "reflexion" || totalEntrees === 0 ? 0.5 : 1,
                }}>{oracleEtat === "reflexion" ? "…" : "CONSULTER"}</button>
              </div>
              {oracleEtat === "reflexion" && <div style={{ fontSize: 13, fontStyle: "italic", opacity: 0.7 }}>L'Oracle lit tes ressentis…</div>}
              {oracleEtat === "erreur" && <div style={{ fontSize: 13, color: "#FF6B4A" }}>L'Oracle est inaccessible. Réessaie.</div>}
              {oracle && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13, fontWeight: 300 }}>
                  <div>
                    <div style={{ fontSize: 10, letterSpacing: "0.2em", color: "#E8B84B", marginBottom: 6 }}>DIRECTIONS BÉNÉFIQUES</div>
                    {oracle.axes?.map((a, i) => <div key={i} style={{ marginBottom: 4 }}>◈ {a}</div>)}
                  </div>
                  <div>
                    <div style={{ fontSize: 10, letterSpacing: "0.2em", color: "#FF6B4A", marginBottom: 6 }}>À APPROFONDIR</div>
                    {oracle.approfondir?.map((a, i) => <div key={i} style={{ marginBottom: 4 }}>◈ {a}</div>)}
                  </div>
                  <div style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid rgba(155,123,255,0.35)", fontStyle: "italic" }}>
                    <span style={{ fontSize: 10, letterSpacing: "0.2em", color: "#9B7BFF", display: "block", marginBottom: 4, fontStyle: "normal" }}>LA PROCHAINE MARCHE</span>
                    {oracle.marche}
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              {Object.entries(PILIERS).map(([clé, pil]) => {
                const actif = onglet === clé;
                return (
                  <button key={clé} onClick={() => setOnglet(clé)} style={{
                    flex: 1, padding: "10px 0", borderRadius: 12, fontFamily: "inherit",
                    fontSize: 13, letterSpacing: "0.12em", fontWeight: actif ? 600 : 400,
                    color: actif ? pil.color : "rgba(237,232,220,0.6)",
                    background: actif ? pil.soft : "transparent",
                    border: `1px solid ${actif ? pil.color : "rgba(237,232,220,0.14)"}`,
                  }}>{pil.label.toUpperCase()}</button>
                );
              })}
            </div>
            <div style={{ fontSize: 12, opacity: 0.5, marginBottom: 12, fontWeight: 300 }}>{p.desc}</div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {listeActive.map((q) => {
                const dépliée = ouverte === q.id;
                const journal = journalDe(q.id);
                const b = brouillons[q.id] || { texte: "", intensite: 3 };
                return (
                  <div key={q.id} style={{ borderRadius: 14, border: `1px solid ${q.fait ? p.color : "rgba(237,232,220,0.12)"}`, background: q.fait ? p.soft : "rgba(237,232,220,0.03)", overflow: "hidden" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "13px 14px" }}>
                      <button onClick={() => basculer(q)} aria-label="Valider" style={{
                        width: 22, height: 22, borderRadius: "50%", flexShrink: 0, padding: 0,
                        border: `2px solid ${q.fait ? p.color : "rgba(237,232,220,0.35)"}`,
                        background: q.fait ? p.color : "transparent", color: "#0E0B1A", fontSize: 12, fontWeight: 700,
                      }}>{q.fait ? "✓" : ""}</button>
                      <button onClick={() => setOuverte(dépliée ? null : q.id)} style={{
                        flex: 1, textAlign: "left", background: "none", border: "none",
                        color: "#EDE8DC", fontFamily: "inherit", fontSize: 14, fontWeight: 300, padding: 0,
                        textDecoration: q.fait ? "line-through" : "none",
                      }}>
                        {q.titre}
                        <span style={{ display: "block", fontSize: 11, opacity: 0.5, marginTop: 2 }}>
                          {journal.length ? `${journal.length} ressenti${journal.length > 1 ? "s" : ""} · ` : ""}journal {dépliée ? "▴" : "▾"}
                        </span>
                      </button>
                      <span style={{ fontSize: 12, color: p.color, fontWeight: 600 }}>+{q.xp}</span>
                    </div>
                    {dépliée && (
                      <div style={{ padding: "0 14px 14px", borderTop: "1px solid rgba(237,232,220,0.08)" }}>
                        <BarreAutomatisme n={journal.length} color={p.color} />
                        {journal.length > 0 && (
                          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                            {[...journal].reverse().map((e) => (
                              <div key={e.id} style={{ padding: "10px 12px", borderRadius: 10, background: "rgba(14,11,26,0.5)", fontSize: 13, fontWeight: 300 }}>
                                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 4 }}>
                                  <span>{new Date(e.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }).toUpperCase()}</span>
                                  <span style={{ color: p.color }}>{"◆".repeat(e.intensite)}{"◇".repeat(5 - e.intensite)}</span>
                                </div>
                                {e.texte}
                              </div>
                            ))}
                          </div>
                        )}
                        <div style={{ marginTop: 12 }}>
                          <textarea rows={2} value={b.texte} onChange={(e) => majBrouillon(q.id, "texte", e.target.value)}
                            placeholder="Ton ressenti — qu'est-ce qui a bougé en toi ?" style={inputStyle} />
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
                            <div style={{ display: "flex", gap: 4 }}>
                              {[1, 2, 3, 4, 5].map((n) => (
                                <button key={n} onClick={() => majBrouillon(q.id, "intensite", n)} aria-label={`Intensité ${n}`} style={{
                                  background: "none", border: "none", padding: 2, fontSize: 16,
                                  color: n <= (b.intensite ?? 3) ? p.color : "rgba(237,232,220,0.25)",
                                }}>◆</button>
                              ))}
                            </div>
                            <button onClick={() => enregistrerRessenti(q.id)} style={{
                              padding: "8px 16px", borderRadius: 10, fontFamily: "inherit", fontSize: 12,
                              letterSpacing: "0.1em", border: `1px solid ${p.color}`, background: p.soft, color: p.color,
                            }}>ANCRER</button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <input value={nouvelleQuete} onChange={(e) => setNouvelleQuete(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && ajouter()}
                placeholder={`Nouvelle quête — ${p.label}`} style={{ ...inputStyle, flex: 1, width: "auto" }} />
              <button onClick={ajouter} style={{ padding: "0 18px", borderRadius: 12, fontSize: 20, lineHeight: 1, border: `1px solid ${p.color}`, background: p.soft, color: p.color, fontFamily: "inherit" }}>+</button>
            </div>
          </>
        )}

        {/* ════════ NUTRITION ════════ */}
        {vue === "nutrition" && (
          <>
            <div style={{ padding: "16px", borderRadius: 14, border: "1px solid rgba(255,107,74,0.35)", background: "rgba(255,107,74,0.05)", marginBottom: 18 }}>
              <div style={{ fontFamily: "Cinzel, serif", fontSize: 15, letterSpacing: "0.15em", marginBottom: 12 }}>LE JOUR</div>
              <div style={{ display: "flex", gap: 16 }}>
                <Jauge label="CALORIES" valeur={totauxJour.kcal} objectif={OBJECTIFS.kcal} unite="kcal" color="#FF6B4A" />
                <Jauge label="PROTÉINES" valeur={totauxJour.prot} objectif={OBJECTIFS.prot} unite="g" color="#E8B84B" />
              </div>
            </div>

            <div style={{ marginBottom: 18 }}>
              <div style={{ fontSize: 11, letterSpacing: "0.2em", opacity: 0.55, marginBottom: 8 }}>DÉCRIS TON REPAS — L'IA CALCULE</div>
              <textarea rows={3} value={repasSaisie} onChange={(e) => setRepasSaisie(e.target.value)}
                placeholder="Ex : 200g de riz basmati, 2 cuisses de poulet rôties, une poignée d'amandes et un skyr…" style={inputStyle} />
              <button onClick={analyserRepas} disabled={nutriEtat === "reflexion" || !repasSaisie.trim()} style={{
                marginTop: 8, width: "100%", padding: "12px 0", borderRadius: 12, fontFamily: "Cinzel, serif",
                fontSize: 13, letterSpacing: "0.15em", fontWeight: 700,
                border: "1px solid #FF6B4A", background: "rgba(255,107,74,0.15)", color: "#FF6B4A",
                opacity: nutriEtat === "reflexion" || !repasSaisie.trim() ? 0.5 : 1,
              }}>{nutriEtat === "reflexion" ? "ANALYSE EN COURS…" : "ANALYSER"}</button>
              {nutriEtat === "erreur" && <div style={{ marginTop: 8, fontSize: 13, color: "#FF6B4A" }}>Analyse impossible. Réessaie.</div>}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[...repas].reverse().map((r) => (
                <div key={r.id} style={{ padding: "14px", borderRadius: 14, border: "1px solid rgba(237,232,220,0.14)", background: "rgba(237,232,220,0.03)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, letterSpacing: "0.1em", opacity: 0.55, marginBottom: 8 }}>
                    <span>{new Date(r.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</span>
                    <span style={{ color: "#FF6B4A" }}>{Math.round(r.kcal)} kcal · {Math.round(r.proteines)} g prot</span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 300, marginBottom: 8, fontStyle: "italic", opacity: 0.8 }}>« {r.description} »</div>
                  {(r.items || []).map((it, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 300, padding: "4px 0", borderTop: i === 0 ? "1px solid rgba(237,232,220,0.08)" : "none" }}>
                      <span>{it.nom}</span>
                      <span style={{ opacity: 0.6 }}>{it.kcal} kcal · {it.prot} g</span>
                    </div>
                  ))}
                  {r.conseil && (
                    <div style={{ marginTop: 8, padding: "8px 10px", borderRadius: 8, background: "rgba(232,184,75,0.08)", border: "1px solid rgba(232,184,75,0.25)", fontSize: 12, fontWeight: 300 }}>
                      <span style={{ color: "#E8B84B", letterSpacing: "0.15em", fontSize: 10, display: "block", marginBottom: 2 }}>CONSEIL</span>
                      {r.conseil}
                    </div>
                  )}
                </div>
              ))}
              {!repas.length && (
                <div style={{ textAlign: "center", padding: "24px 0", fontSize: 13, opacity: 0.45, fontWeight: 300 }}>
                  Aucun repas enregistré. Décris ton premier repas ci-dessus.
                </div>
              )}
            </div>
          </>
        )}

        {/* ════════ CODEX ════════ */}
        {vue === "codex" && (
          <>
            <div style={{ fontSize: 12, opacity: 0.55, fontWeight: 300, marginBottom: 14, textAlign: "center" }}>
              Ton second cerveau. Chaque connaissance acquise, gravée par pilier — pour ne jamais la perdre de vue.
            </div>

            {/* Érudit */}
            <div style={{ marginBottom: 18, padding: 16, borderRadius: 14, border: "1px solid rgba(155,123,255,0.35)", background: "rgba(155,123,255,0.05)" }}>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontFamily: "Cinzel, serif", fontSize: 15, letterSpacing: "0.15em" }}>L'ÉRUDIT</div>
                <div style={{ fontSize: 11, opacity: 0.55, fontWeight: 300 }}>Pose ta question · il cherche sur internet · grave sa réponse</div>
              </div>

              {chatMessages.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 12, maxHeight: 340, overflowY: "auto" }}>
                  {chatMessages.map((m, idx) => (
                    <div key={idx} style={{
                      alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "88%",
                      padding: "10px 12px", borderRadius: 12,
                      background: m.role === "user" ? "rgba(237,232,220,0.08)" : "rgba(14,11,26,0.6)",
                      border: `1px solid ${m.role === "user" ? "rgba(237,232,220,0.18)" : "rgba(155,123,255,0.3)"}`,
                      fontSize: 13, fontWeight: 300, lineHeight: 1.5, whiteSpace: "pre-wrap",
                    }}>
                      {m.content}
                      {m.role === "assistant" && (
                        <div style={{ marginTop: 8, textAlign: "right" }}>
                          {m.gravee ? (
                            <span style={{ fontSize: 10, letterSpacing: "0.15em", color: "#E8B84B" }}>◈ GRAVÉE AU CODEX</span>
                          ) : (
                            <button onClick={() => graverReponse(idx)} disabled={gravureEnCours !== null} style={{
                              padding: "5px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: 11,
                              letterSpacing: "0.1em", border: "1px solid #E8B84B", background: "rgba(232,184,75,0.12)", color: "#E8B84B",
                              opacity: gravureEnCours !== null ? 0.5 : 1,
                            }}>{gravureEnCours === idx ? "GRAVURE…" : "GRAVER"}</button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                  {chatEtat === "reflexion" && <div style={{ alignSelf: "flex-start", fontSize: 13, fontStyle: "italic", opacity: 0.7, padding: "6px 2px" }}>L'Érudit cherche…</div>}
                </div>
              )}
              {chatEtat === "erreur" && (
                <div style={{ fontSize: 12, color: "#FF6B4A", marginBottom: 10, wordBreak: "break-word" }}>
                  L'Érudit est inaccessible. Réessaie.
                  {chatErreur && <div style={{ marginTop: 4, opacity: 0.7, fontSize: 11 }}>Détail : {chatErreur}</div>}
                </div>
              )}

              <div style={{ display: "flex", gap: 8 }}>
                <textarea rows={1} value={chatSaisie} onChange={(e) => setChatSaisie(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); envoyerErudit(); } }}
                  placeholder="Ex : renseigne-moi sur les mudras et leurs effets…" style={{ ...inputStyle, flex: 1, width: "auto" }} />
                <button onClick={envoyerErudit} disabled={chatEtat === "reflexion" || !chatSaisie.trim()} style={{
                  padding: "0 16px", borderRadius: 12, fontFamily: "Cinzel, serif", fontSize: 12,
                  letterSpacing: "0.1em", fontWeight: 700, border: "1px solid #9B7BFF",
                  background: "rgba(155,123,255,0.15)", color: "#9B7BFF",
                  opacity: chatEtat === "reflexion" || !chatSaisie.trim() ? 0.5 : 1,
                }}>➤</button>
              </div>
            </div>

            {/* Distillation */}
            <div style={{ marginBottom: 18, padding: 16, borderRadius: 14, border: "1px solid rgba(232,184,75,0.35)", background: "rgba(232,184,75,0.05)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: propositions.length || distilleEtat !== "repos" ? 12 : 0 }}>
                <div>
                  <div style={{ fontFamily: "Cinzel, serif", fontSize: 15, letterSpacing: "0.15em" }}>DISTILLATION</div>
                  <div style={{ fontSize: 11, opacity: 0.55, fontWeight: 300 }}>L'IA extrait les leçons de ton journal</div>
                </div>
                <button onClick={distiller} disabled={distilleEtat === "reflexion" || totalEntrees === 0} style={{
                  padding: "9px 16px", borderRadius: 12, fontFamily: "inherit", fontSize: 12,
                  letterSpacing: "0.1em", border: "1px solid #E8B84B", background: "rgba(232,184,75,0.15)",
                  color: "#E8B84B", opacity: distilleEtat === "reflexion" || totalEntrees === 0 ? 0.5 : 1,
                }}>{distilleEtat === "reflexion" ? "…" : "DISTILLER"}</button>
              </div>
              {distilleEtat === "reflexion" && <div style={{ fontSize: 13, fontStyle: "italic", opacity: 0.7 }}>Distillation des connaissances…</div>}
              {distilleEtat === "erreur" && <div style={{ fontSize: 13, color: "#FF6B4A" }}>Distillation impossible. Réessaie.</div>}
              {propositions.map((prop, i) => (
                <div key={i} style={{ padding: "12px", borderRadius: 10, background: "rgba(14,11,26,0.5)", marginBottom: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <span style={{ fontSize: 10, letterSpacing: "0.2em", color: PILIERS[prop.pilier]?.color || "#EDE8DC" }}>
                      {(PILIERS[prop.pilier]?.label || prop.pilier).toUpperCase()}
                    </span>
                    <button onClick={() => graver(prop)} style={{
                      padding: "5px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: 11,
                      letterSpacing: "0.1em", border: "1px solid #E8B84B", background: "rgba(232,184,75,0.12)", color: "#E8B84B",
                    }}>GRAVER</button>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 3 }}>{prop.titre}</div>
                  <div style={{ fontSize: 13, fontWeight: 300, opacity: 0.8 }}>{prop.contenu}</div>
                </div>
              ))}
            </div>

            {/* Sélecteur pilier */}
            <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
              {Object.entries(PILIERS).map(([clé, pil]) => {
                const actif = pilierCodex === clé;
                const n = notes.filter((x) => x.pilier === clé).length;
                return (
                  <button key={clé} onClick={() => setPilierCodex(clé)} style={{
                    flex: 1, padding: "10px 0", borderRadius: 12, fontFamily: "inherit",
                    fontSize: 13, letterSpacing: "0.1em", fontWeight: actif ? 600 : 400,
                    color: actif ? pil.color : "rgba(237,232,220,0.6)",
                    background: actif ? pil.soft : "transparent",
                    border: `1px solid ${actif ? pil.color : "rgba(237,232,220,0.14)"}`,
                  }}>{pil.label.toUpperCase()} <span style={{ opacity: 0.6 }}>({n})</span></button>
                );
              })}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 18 }}>
              {[...notesActives].reverse().map((n) => (
                <div key={n.id} style={{ padding: "14px", borderRadius: 14, border: `1px solid ${pc.color}33`, background: "rgba(237,232,220,0.03)", borderLeft: `3px solid ${pc.color}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, letterSpacing: "0.15em", opacity: 0.5, marginBottom: 6 }}>
                    <span>{new Date(n.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long" }).toUpperCase()}</span>
                    <span>{n.source === "distille" ? "◈ DISTILLÉ" : n.source === "erudit" ? "❖ ÉRUDIT" : "✎ MANUEL"}</span>
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 4, fontFamily: "Cinzel, serif", letterSpacing: "0.03em" }}>{n.titre}</div>
                  <div style={{ fontSize: 13, fontWeight: 300, opacity: 0.85, lineHeight: 1.5 }}>{n.contenu}</div>
                </div>
              ))}
              {!notesActives.length && (
                <div style={{ textAlign: "center", padding: "20px 0", fontSize: 13, opacity: 0.45, fontWeight: 300 }}>
                  Aucune connaissance gravée pour {pc.label}. Distille ton journal, discute avec l'Érudit, ou écris-en une ci-dessous.
                </div>
              )}
            </div>

            <div style={{ padding: 14, borderRadius: 14, border: "1px solid rgba(237,232,220,0.14)" }}>
              <div style={{ fontSize: 11, letterSpacing: "0.2em", opacity: 0.55, marginBottom: 8 }}>GRAVER UNE CONNAISSANCE — {pc.label.toUpperCase()}</div>
              <input value={noteTitre} onChange={(e) => setNoteTitre(e.target.value)} placeholder="Titre court et mémorable" style={{ ...inputStyle, marginBottom: 8 }} />
              <textarea rows={2} value={noteContenu} onChange={(e) => setNoteContenu(e.target.value)} placeholder="La leçon, le principe, la capacité acquise…" style={inputStyle} />
              <button onClick={graverManuel} style={{
                marginTop: 8, width: "100%", padding: "11px 0", borderRadius: 12, fontFamily: "Cinzel, serif",
                fontSize: 13, letterSpacing: "0.15em", fontWeight: 700,
                border: `1px solid ${pc.color}`, background: pc.soft, color: pc.color,
              }}>GRAVER</button>
            </div>
          </>
        )}

        <footer style={{ textAlign: "center", marginTop: 36, fontSize: 11, letterSpacing: "0.25em", opacity: 0.35, fontWeight: 300 }}>
          CE QUI S'ÉLÈVE EN TOI T'ÉLÈVE
        </footer>
      </div>
    </div>
  );
}
