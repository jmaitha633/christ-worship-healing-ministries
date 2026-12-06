export async function onRequestGet({ env }) {
  try {
    const [verse, events, media, live] = await Promise.all([
      env.DB.prepare("SELECT verse_text, reference FROM verses WHERE active=1 ORDER BY id DESC LIMIT 1").first(),
      env.DB.prepare("SELECT id,title,event_date,description,location FROM events WHERE event_date >= datetime('now') ORDER BY event_date LIMIT 30").all(),
      env.DB.prepare("SELECT object_key,filename,content_type,media_type,title FROM media ORDER BY id DESC LIMIT 60").all(),
      env.DB.prepare("SELECT setting_value FROM settings WHERE setting_key='youtube_live_url'").first()
    ]);
    return Response.json({ verse, events: events.results || [], media: media.results || [], liveUrl: live?.setting_value || "" });
  } catch {
    return Response.json({ error: "Content service is not configured." }, { status: 503 });
  }
}
