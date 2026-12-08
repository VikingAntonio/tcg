import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

// Borra una imagen de Cloudinary con la API firmada (Upload API). El navegador
// nunca ve la clave ni el secreto: solo manda la URL y, si existe, el registro
// del que se está quitando. La función comprueba que ese registro sea del
// usuario que llama antes de destruir el asset.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const CLOUD_NAME = Deno.env.get("CLOUDINARY_CLOUD_NAME") || "de3n9pg8x";
const API_KEY = Deno.env.get("CLOUDINARY_API_KEY") || "";
const API_SECRET = Deno.env.get("CLOUDINARY_API_SECRET") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const ADMIN_ROLES = new Set(["admin", "superadmin", "admin_store", "tienda"]);

// Catálogos globales: solo un administrador puede borrar sus imágenes.
const ADMIN_TABLES = new Set(["accessories", "stickers", "slot_backgrounds"]);

// Tablas con dueño directo (columna que guarda el id del usuario).
const DIRECT_OWNER: Record<string, string> = {
  investment_cards: "user_id",
  investment_categories: "user_id",
  subastas: "user_id",
  claims: "user_id",
  events: "user_id",
  preorders: "user_id",
  sealed_products: "user_id",
  binders: "user_id",
  albums: "user_id",
  wishlist: "user_id",
  decks: "user_id",
  spirits: "user_id",
  build_assets: "user_id",
  product_packs: "user_id",
  usuarios: "id",
};

// Tablas hijas: el dueño se resuelve subiendo por la página o el deck.
const CHILD_OWNER: Record<string, { table: string; link: string; parent: string; parentLink: string; parentOwner: string }> = {
  binder_card_slots: {
    table: "binder_card_slots",
    link: "page_id",
    parent: "binder_pages",
    parentLink: "binder_id",
    parentOwner: "binders",
  },
  card_slots: {
    table: "card_slots",
    link: "page_id",
    parent: "pages",
    parentLink: "album_id",
    parentOwner: "albums",
  },
  deck_cards: {
    table: "deck_cards",
    link: "deck_id",
    parent: "decks",
    parentLink: "id",
    parentOwner: "decks",
  },
};

const REF_TABLES = [
  "investment_cards",
  "investment_categories",
  "subastas",
  "claims",
  "events",
  "preorders",
  "sealed_products",
  "binders",
  "albums",
  "wishlist",
  "decks",
  "spirits",
  "build_assets",
  "product_packs",
];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function parseCloudinaryUrl(raw: string) {
  if (!raw || typeof raw !== "string") return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.hostname !== "res.cloudinary.com") return null;
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] !== CLOUD_NAME) return null;
  const resourceType = parts[1];
  if (!["image", "video", "raw"].includes(resourceType)) return null;
  if (parts[2] !== "upload") return null;
  const rest = parts.slice(3);
  const versionIdx = rest.findIndex((p) => /^v\d+$/.test(p));
  if (versionIdx < 0) return null;
  const tail = rest.slice(versionIdx + 1);
  if (!tail.length) return null;
  let publicId = tail.join("/");
  const last = tail[tail.length - 1];
  const dot = last.lastIndexOf(".");
  if (dot > 0) publicId = publicId.slice(0, publicId.length - (last.length - dot));
  if (!publicId) return null;
  return { resourceType, publicId };
}

function normalizeUrl(value: string) {
  return String(value || "").trim().replace(/^["']|["']$/g, "");
}

function collectUrls(value: unknown, out: Set<string>) {
  if (!value) return;
  if (Array.isArray(value)) {
    value.forEach((v) => collectUrls(v, out));
    return;
  }
  if (typeof value === "object") {
    Object.values(value as Record<string, unknown>).forEach((v) => collectUrls(v, out));
    return;
  }
  if (typeof value !== "string" || !value.includes("res.cloudinary.com")) return;
  for (const part of value.split(/[;\s,"']+/)) {
    const clean = normalizeUrl(part);
    if (clean.includes("res.cloudinary.com")) out.add(clean);
  }
}

async function userRole(userId: string) {
  const { data } = await admin.from("usuarios").select("role").eq("id", userId).maybeSingle();
  return String((data as any)?.role || "").toLowerCase();
}

async function ownsChildRow(table: string, id: string, userId: string) {
  const config = CHILD_OWNER[table];
  if (!config) return false;
  const { data: row } = await admin.from(config.table).select(config.link).eq("id", id).maybeSingle();
  if (!row) return false;
  const linkValue = (row as any)[config.link];
  if (!linkValue) return false;
  const { data: parent } = await admin.from(config.parent).select("*").eq("id", linkValue).maybeSingle();
  if (!parent) return false;
  const parentId = (parent as any)[config.parentLink];
  if (!parentId) return false;
  const { data: owner } = await admin.from(config.parentOwner).select("user_id").eq("id", parentId).maybeSingle();
  return !!owner && (owner as any).user_id === userId;
}

async function ownsRow(table: string, id: string, userId: string) {
  if (CHILD_OWNER[table]) return ownsChildRow(table, id, userId);
  const ownerColumn = DIRECT_OWNER[table];
  if (!ownerColumn) return false;
  const { data } = await admin.from(table).select(ownerColumn).eq("id", id).maybeSingle();
  return !!data && (data as any)[ownerColumn] === userId;
}

async function referencedUrls(userId: string) {
  const urls = new Set<string>();
  for (const table of REF_TABLES) {
    const ownerColumn = DIRECT_OWNER[table];
    if (!ownerColumn) continue;
    const { data, error } = await admin.from(table).select("*").eq(ownerColumn, userId).limit(3000);
    if (error || !data) continue;
    for (const row of data) collectUrls(row, urls);
  }
  const { data: profile } = await admin.from("usuarios").select("store_logo").eq("id", userId).maybeSingle();
  if (profile?.store_logo) urls.add(normalizeUrl(profile.store_logo));
  return urls;
}

async function destroy(asset: { resourceType: string; publicId: string }) {
  const authorization = `Basic ${btoa(`${API_KEY}:${API_SECRET}`)}`;
  const body = new URLSearchParams({ public_id: asset.publicId, invalidate: "true" });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${asset.resourceType}/destroy`, {
    method: "POST",
    headers: {
      Authorization: authorization,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
  });
  let payload: any = {};
  try {
    payload = await res.json();
  } catch (_) { /* respuesta sin JSON */ }
  const ok = res.ok && (payload.result === "ok" || payload.result === "not found");
  return { ok, result: payload.result || null, status: res.status, error: payload?.error?.message || null };
}

function normalizeItems(body: any) {
  const raw = Array.isArray(body?.items) ? body.items : Array.isArray(body?.urls) ? body.urls : body?.url ? [body] : [];
  const out: { url: string; table: string | null; id: string | null }[] = [];
  for (const item of raw.slice(0, 30)) {
    const table = typeof item === "object" && item?.table ? String(item.table) : null;
    const id = typeof item === "object" && item?.id != null ? String(item.id) : null;
    const value = typeof item === "string" ? item : String(item?.url || "");
    // Un campo puede traer varias URLs o un JSON (caras de moneda): se separa.
    for (const part of value.split(/[;\s,"']+/)) {
      const clean = normalizeUrl(part);
      if (clean.includes("res.cloudinary.com")) out.push({ url: clean, table, id });
    }
  }
  return out;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!API_KEY || !API_SECRET) return json({ error: "cloudinary_not_configured" }, 503);

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "unauthorized" }, 401);
  const { data: authData, error: authError } = await admin.auth.getUser(token);
  const user = authData?.user;
  if (authError || !user) return json({ error: "unauthorized" }, 401);

  let body: any = {};
  try {
    body = await req.json();
  } catch (_) { /* body vacío */ }
  const items = normalizeItems(body);
  if (!items.length) return json({ ok: true, results: [] });

  const role = await userRole(user.id);
  const isAdmin = ADMIN_ROLES.has(role);
  let references: Set<string> | null = null;
  const results = [];

  for (const item of items) {
    const asset = parseCloudinaryUrl(item.url);
    if (!asset) {
      results.push({ url: item.url, deleted: false, reason: "invalid_url" });
      continue;
    }

    let allowed = isAdmin;
    if (!allowed && item.table && item.id) {
      allowed = !ADMIN_TABLES.has(item.table) && await ownsRow(item.table, item.id, user.id);
    }
    if (!allowed) {
      if (!references) references = await referencedUrls(user.id);
      allowed = references.has(normalizeUrl(item.url));
    }
    if (!allowed) {
      results.push({ url: item.url, deleted: false, reason: "forbidden" });
      continue;
    }

    const outcome = await destroy(asset);
    results.push({
      url: item.url,
      deleted: outcome.ok,
      result: outcome.result,
      reason: outcome.ok ? undefined : outcome.error || `http_${outcome.status}`,
    });
  }

  return json({ ok: true, results });
});
