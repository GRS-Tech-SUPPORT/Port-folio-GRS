// GRS Tech-SUPPORT — fonction du formulaire de contact.
// 1. Reçoit la demande du site et la vérifie.
// 2. L'enregistre dans la base (pour ne jamais la perdre).
// 3. Envoie l'e-mail vers Gmail via Resend.
// 4. Supprime la demande de la base dès que l'e-mail est parti.
//    Si l'envoi échoue, la demande reste et la tâche planifiée réessaie toutes les 30 min.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const ORIGINES = [
  "https://grs-tech-support.github.io",
  "http://localhost:8765",
];
const DESTINATAIRE = Deno.env.get("DESTINATAIRE_EMAIL") ?? "grstechsupport15@gmail.com";
const EXPEDITEUR = Deno.env.get("EXPEDITEUR_EMAIL") ?? "Site GRS Tech-SUPPORT <onboarding@resend.dev>";
const MAX_PAR_10_MIN = 5;
const MAX_TENTATIVES = 20;

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

function entetes(origine: string | null) {
  return {
    "Access-Control-Allow-Origin": origine && ORIGINES.includes(origine) ? origine : ORIGINES[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
}

function reponse(statut: number, corps: unknown, origine: string | null) {
  return new Response(JSON.stringify(corps), { status: statut, headers: entetes(origine) });
}

function texte(v: unknown, max: number) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function echapper(s: string) {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!)
  );
}

async function empreinte(ip: string) {
  const data = new TextEncoder().encode("grs-sel-" + ip);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

type Demande = {
  id: string; cree_le: string; nom: string; email: string | null; telephone: string | null;
  service: string; message: string; page: string | null; tentatives: number;
};

async function envoyerEmail(d: Demande): Promise<string | null> {
  const cle = Deno.env.get("RESEND_API_KEY");
  if (!cle) return "RESEND_API_KEY manquante";

  const date = new Date(d.cree_le).toLocaleString("fr-FR", { timeZone: "America/Port-au-Prince" });
  const lignes: [string, string][] = [
    ["Nom", d.nom],
    ["Service", d.service],
    ["Téléphone", d.telephone || "—"],
    ["E-mail", d.email || "—"],
    ["Reçu le", date + " (heure d'Haïti)"],
  ];
  const tableau = lignes.map(([k, v]) =>
    `<tr><td style="padding:6px 12px;color:#6E7F9E;font-weight:600">${k}</td><td style="padding:6px 12px">${echapper(v)}</td></tr>`
  ).join("");
  const tel = (d.telephone || "").replace(/\D/g, "");
  const wa = tel ? `https://wa.me/${tel.length === 8 ? "509" + tel : tel}` : "";

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#0B1226">
    <div style="background:#060914;color:#fff;padding:20px 24px;border-radius:12px 12px 0 0">
      <b style="font-size:18px">Nouvelle demande — ${echapper(d.service)}</b><br>
      <span style="color:#FFB547;font-size:13px">Formulaire du site GRS Tech-SUPPORT</span>
    </div>
    <div style="border:1px solid #E5E9F2;border-top:none;padding:20px 12px;border-radius:0 0 12px 12px">
      <table style="border-collapse:collapse;font-size:14px">${tableau}</table>
      <div style="margin:16px 12px 0;padding:16px;background:#FFF7EE;border-radius:10px;white-space:pre-wrap;font-size:15px;line-height:1.5">${echapper(d.message)}</div>
      <p style="margin:18px 12px 0;font-size:13px;color:#6E7F9E">
        ${d.email ? "Répondez directement à cet e-mail pour écrire au client." : "Le client n'a pas laissé d'e-mail."}
        ${wa ? `<br><a href="${wa}" style="color:#16A34A;font-weight:bold">Répondre sur WhatsApp</a>` : ""}
      </p>
    </div>
  </div>`;

  const corps: Record<string, unknown> = {
    from: EXPEDITEUR,
    to: [DESTINATAIRE],
    subject: `Nouvelle demande — ${d.service} — ${d.nom}`,
    html,
    text: lignes.map(([k, v]) => `${k} : ${v}`).join("\n") + "\n\n" + d.message,
  };
  if (d.email) corps.reply_to = d.email;

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": `Bearer ${cle}`, "Content-Type": "application/json" },
      body: JSON.stringify(corps),
    });
    if (r.ok) return null;
    return `Resend ${r.status}: ${(await r.text()).slice(0, 300)}`;
  } catch (e) {
    return "Resend injoignable: " + String(e).slice(0, 200);
  }
}

// Envoie une demande puis la supprime ; en cas d'échec, note l'erreur pour réessayer plus tard.
async function traiter(d: Demande): Promise<boolean> {
  const erreur = await envoyerEmail(d);
  if (!erreur) {
    await db.from("demandes").delete().eq("id", d.id);
    return true;
  }
  await db.from("demandes")
    .update({ tentatives: d.tentatives + 1, derniere_erreur: erreur })
    .eq("id", d.id);
  console.error("Envoi échoué", d.id, erreur);
  return false;
}

async function relancer() {
  const { data } = await db.from("demandes")
    .select("*")
    .lt("tentatives", MAX_TENTATIVES)
    .order("cree_le", { ascending: true })
    .limit(10);
  let envoyes = 0;
  for (const d of (data ?? []) as Demande[]) if (await traiter(d)) envoyes++;
  return { en_attente: (data ?? []).length - envoyes, envoyes };
}

Deno.serve(async (req) => {
  const origine = req.headers.get("origin");
  const url = new URL(req.url);

  if (req.method === "OPTIONS") return new Response("ok", { headers: entetes(origine) });

  // Appel de la tâche planifiée (toutes les 30 min) : relance + garde le projet actif.
  if (url.searchParams.get("action") === "relance") {
    return reponse(200, await relancer(), origine);
  }

  if (req.method !== "POST") return reponse(405, { ok: false, erreur: "methode" }, origine);

  let entree: Record<string, unknown>;
  try {
    entree = await req.json();
  } catch {
    return reponse(400, { ok: false, erreur: "format" }, origine);
  }

  // Piège anti-robot : un humain ne remplit jamais ce champ.
  if (texte(entree._honey, 200)) return reponse(200, { ok: true }, origine);

  const nom = texte(entree.nom, 100);
  const email = texte(entree.email, 160);
  const telephone = texte(entree.telephone, 30);
  const service = texte(entree.service, 60);
  const message = texte(entree.message, 3000);
  const page = texte(entree.page, 300);

  const erreurs: string[] = [];
  if (nom.length < 2) erreurs.push("nom");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) erreurs.push("email");
  if (!email && telephone.replace(/\D/g, "").length < 8) erreurs.push("contact");
  if (!service) erreurs.push("service");
  if (message.length < 10) erreurs.push("message");
  if (erreurs.length) return reponse(422, { ok: false, erreur: "validation", champs: erreurs }, origine);

  // Anti-spam : 5 demandes max par 10 minutes et par appareil.
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "inconnue";
  const cle = await empreinte(ip);
  const depuis = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { count } = await db.from("limites_envoi")
    .select("id", { count: "exact", head: true })
    .eq("empreinte", cle)
    .gte("cree_le", depuis);
  if ((count ?? 0) >= MAX_PAR_10_MIN) {
    return reponse(429, { ok: false, erreur: "trop_de_demandes" }, origine);
  }
  await db.from("limites_envoi").insert({ empreinte: cle });

  const { data, error } = await db.from("demandes")
    .insert({ nom, email: email || null, telephone: telephone || null, service, message, page: page || null })
    .select("*")
    .single();
  if (error || !data) {
    console.error("Insertion impossible", error);
    return reponse(500, { ok: false, erreur: "serveur" }, origine);
  }

  const envoye = await traiter(data as Demande);
  // La demande est enregistrée dans tous les cas : le client reçoit une confirmation.
  return reponse(200, { ok: true, statut: envoye ? "envoye" : "en_attente" }, origine);
});
