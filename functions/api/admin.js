function authorised(request, env) {
  const email = request.headers.get("cf-access-authenticated-user-email") || "";
  const allowed = (env.ADMIN_EMAILS || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  return email && allowed.includes(email.toLowerCase());
}
export async function onRequestGet({ request, env }) {
  if (!authorised(request, env)) return Response.json({ error: "Forbidden" }, { status: 403 });
  const [events, media] = await Promise.all([
    env.DB.prepare("SELECT id,title,event_date FROM events ORDER BY event_date DESC LIMIT 100").all(),
    env.DB.prepare("SELECT filename,media_type,title FROM media ORDER BY id DESC LIMIT 100").all()
  ]);
  return Response.json({ ok: true, events: events.results || [], media: media.results || [] });
}
export async function onRequestPost({ request, env }) {
  if (!authorised(request, env)) return Response.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json();
  const text = String(body.verse_text || "").trim(), reference = String(body.reference || "").trim();
  if (!text || !reference) return Response.json({ error: "Verse text and reference are required." }, { status: 400 });
  await env.DB.prepare("UPDATE verses SET active=0").run();
  await env.DB.prepare("INSERT INTO verses (verse_text,reference,active) VALUES (?,?,1)").bind(text,reference).run();
  return Response.json({ ok: true });
}
