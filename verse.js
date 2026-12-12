function authorised(request, env) {
  const email = request.headers.get("cf-access-authenticated-user-email") || "";
  const allowed = (env.ADMIN_EMAILS || "")
    .split(",")
    .map(value => value.trim().toLowerCase())
    .filter(Boolean);

  return Boolean(email) && allowed.includes(email.toLowerCase());
}

export async function onRequestPost({ request, env }) {
  if (!authorised(request, env)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "A valid JSON request body is required." }, { status: 400 });
  }

  const verseText = String(body.verse_text || "").trim();
  const reference = String(body.reference || "").trim();

  if (!verseText || !reference) {
    return Response.json(
      { error: "Verse text and reference are required." },
      { status: 400 }
    );
  }

  try {
    await env.DB.prepare("UPDATE verses SET active = 0 WHERE active = 1").run();
    await env.DB
      .prepare("INSERT INTO verses (verse_text, reference, active) VALUES (?, ?, 1)")
      .bind(verseText, reference)
      .run();

    return Response.json({ ok: true, message: "Daily Bible verse published." });
  } catch {
    return Response.json(
      { error: "Could not save the Bible verse. Check that the D1 database and migration are configured." },
      { status: 500 }
    );
  }
}
