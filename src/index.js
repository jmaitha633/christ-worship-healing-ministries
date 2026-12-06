const SESSION_SECONDS = 60 * 60 * 24 * 7;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}
function clean(value, max = 5000) {
  return String(value ?? "").trim().slice(0, max);
}
function cookieValue(request, name) {
  const raw = request.headers.get("Cookie") || "";
  const part = raw.split(";").map(x => x.trim()).find(x => x.startsWith(name + "="));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : "";
}
function cookieHeader(value, maxAge = SESSION_SECONDS) {
  return `church_session=${encodeURIComponent(value)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
}
async function sha256(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function passwordHash(password, saltHex) {
  const salt = saltHex ? Uint8Array.from(saltHex.match(/.{2}/g), x => parseInt(x, 16)) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 210000, hash: "SHA-256" }, key, 256);
  const hash = [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
  const saltString = [...salt].map(b => b.toString(16).padStart(2, "0")).join("");
  return `${saltString}:${hash}`;
}
async function verifyPassword(password, stored) {
  const [salt, expected] = String(stored).split(":");
  if (!salt || !expected) return false;
  const actual = await passwordHash(password, salt);
  return actual.split(":")[1] === expected;
}
async function ensureAdmin(env) {
  const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM admins").first();
  if (count.n > 0) return;
  const email = clean(env.ADMIN_EMAIL, 254).toLowerCase();
  const password = String(env.ADMIN_PASSWORD || "");
  if (!email || password.length < 12) throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in Worker secrets.");
  const hash = await passwordHash(password);
  await env.DB.prepare("INSERT OR IGNORE INTO admins(email,password_hash) VALUES(?,?)").bind(email, hash).run();
}
async function getAdmin(request, env) {
  const token = cookieValue(request, "church_session");
  if (!token) return null;
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(
    "SELECT admins.id, admins.email FROM sessions JOIN admins ON admins.id=sessions.admin_id WHERE sessions.token_hash=? AND sessions.expires_at>?"
  ).bind(tokenHash, Math.floor(Date.now() / 1000)).first();
  return row || null;
}
async function requireAdmin(request, env) {
  const admin = await getAdmin(request, env);
  return admin;
}
async function handleApi(request, env, url) {
  const path = url.pathname;
  const method = request.method;

  if (path === "/api/health" && method === "GET") return json({ ok: true, service: "church website API" });

  if (path === "/api/events" && method === "GET") {
    const rows = await env.DB.prepare("SELECT id,title,event_date,event_time,location,description FROM events WHERE is_published=1 ORDER BY event_date IS NULL,event_date ASC,id DESC").all();
    return json({ events: rows.results });
  }
  if (path === "/api/announcements" && method === "GET") {
    const rows = await env.DB.prepare("SELECT id,title,body,created_at FROM announcements WHERE is_published=1 ORDER BY id DESC LIMIT 30").all();
    return json({ announcements: rows.results });
  }
  if (path === "/api/membership" && method === "POST") {
    const body = await request.json();
    const name = clean(body.name, 120), phone = clean(body.phone, 40);
    if (!name || !phone) return json({ error: "Please provide your name and phone number." }, 400);
    await env.DB.prepare("INSERT INTO members(full_name,phone,email,location,message) VALUES(?,?,?,?,?)")
      .bind(name, phone, clean(body.email, 254), clean(body.location, 120), clean(body.message, 2000)).run();
    return json({ message: "Your membership request has been received. The church administrator will review it." }, 201);
  }
  if (path === "/api/prayer" && method === "POST") {
    const body = await request.json();
    const name = clean(body.name, 120), text = clean(body.request, 3000);
    if (!name || !text) return json({ error: "Please provide your name and prayer request." }, 400);
    await env.DB.prepare("INSERT INTO prayer_requests(full_name,contact,request_text) VALUES(?,?,?)")
      .bind(name, clean(body.contact, 100), text).run();
    return json({ message: "Your prayer request has been sent. Thank you for trusting us to pray with you." }, 201);
  }

  if (path === "/api/admin/login" && method === "POST") {
    try { await ensureAdmin(env); } catch (e) { return json({ error: e.message }, 503); }
    const body = await request.json();
    const email = clean(body.email, 254).toLowerCase();
    const row = await env.DB.prepare("SELECT id,email,password_hash FROM admins WHERE email=?").bind(email).first();
    if (!row || !(await verifyPassword(String(body.password || ""), row.password_hash))) {
      return json({ error: "Email or password is incorrect." }, 401);
    }
    const token = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, "0")).join("");
    const tokenHash = await sha256(token);
    const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
    await env.DB.prepare("INSERT INTO sessions(token_hash,admin_id,expires_at) VALUES(?,?,?)").bind(tokenHash, row.id, expires).run();
    return json({ message: "Signed in", email: row.email }, 200, { "set-cookie": cookieHeader(token) });
  }
  if (path === "/api/admin/logout" && method === "POST") {
    const token = cookieValue(request, "church_session");
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha256(token)).run();
    return json({ message: "Signed out" }, 200, { "set-cookie": cookieHeader("", 0) });
  }
  if (path === "/api/admin/me" && method === "GET") {
    const admin = await requireAdmin(request, env);
    return admin ? json({ admin }) : json({ error: "Not signed in" }, 401);
  }

  if (path.startsWith("/api/admin/")) {
    const admin = await requireAdmin(request, env);
    if (!admin) return json({ error: "Please sign in again." }, 401);

    if (path === "/api/admin/members" && method === "GET") {
      const rows = await env.DB.prepare("SELECT * FROM members ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END,id DESC").all();
      return json({ members: rows.results });
    }
    const memberMatch = path.match(/^\/api\/admin\/members\/(\d+)\/(approve|decline)$/);
    if (memberMatch && method === "POST") {
      const id = Number(memberMatch[1]), action = memberMatch[2];
      const member = await env.DB.prepare("SELECT id,member_number FROM members WHERE id=?").bind(id).first();
      if (!member) return json({ error: "Member request not found." }, 404);
      if (action === "decline") {
        await env.DB.prepare("UPDATE members SET status='declined',reviewed_at=datetime('now') WHERE id=?").bind(id).run();
      } else {
        let number = member.member_number;
        if (!number) {
          const next = await env.DB.prepare("SELECT COUNT(*) AS n FROM members WHERE member_number IS NOT NULL").first();
          number = `4N${String(next.n + 1).padStart(5, "0")}`;
        }
        await env.DB.prepare("UPDATE members SET status='approved',member_number=?,reviewed_at=datetime('now') WHERE id=?").bind(number, id).run();
      }
      return json({ message: "Membership updated." });
    }
    if (path === "/api/admin/events" && method === "GET") {
      const rows = await env.DB.prepare("SELECT * FROM events ORDER BY event_date IS NULL,event_date,id DESC").all();
      return json({ events: rows.results });
    }
    if (path === "/api/admin/events" && (method === "POST" || method === "PUT")) {
      const b = await request.json(), title = clean(b.title, 160), description = clean(b.description, 3000);
      if (!title || !description) return json({ error: "Event title and description are required." }, 400);
      const id = Number(b.id || 0);
      if (id) {
        await env.DB.prepare("UPDATE events SET title=?,event_date=?,event_time=?,location=?,description=?,is_published=?,updated_at=datetime('now') WHERE id=?")
          .bind(title, clean(b.event_date, 20), clean(b.event_time, 30), clean(b.location, 160), description, b.is_published === false ? 0 : 1, id).run();
      } else {
        await env.DB.prepare("INSERT INTO events(title,event_date,event_time,location,description,is_published) VALUES(?,?,?,?,?,?)")
          .bind(title, clean(b.event_date, 20), clean(b.event_time, 30), clean(b.location, 160), description, b.is_published === false ? 0 : 1).run();
      }
      return json({ message: "Event saved." });
    }
    const eventDelete = path.match(/^\/api\/admin\/events\/(\d+)$/);
    if (eventDelete && method === "DELETE") {
      await env.DB.prepare("DELETE FROM events WHERE id=?").bind(Number(eventDelete[1])).run();
      return json({ message: "Event deleted." });
    }
    if (path === "/api/admin/announcements" && method === "GET") {
      const rows = await env.DB.prepare("SELECT * FROM announcements ORDER BY id DESC").all();
      return json({ announcements: rows.results });
    }
    if (path === "/api/admin/announcements" && method === "POST") {
      const b = await request.json(), title = clean(b.title, 160), body = clean(b.body, 3000);
      if (!title || !body) return json({ error: "Title and announcement are required." }, 400);
      await env.DB.prepare("INSERT INTO announcements(title,body,is_published) VALUES(?,?,?)").bind(title, body, b.is_published === false ? 0 : 1).run();
      return json({ message: "Announcement published." });
    }
    const announcementDelete = path.match(/^\/api\/admin\/announcements\/(\d+)$/);
    if (announcementDelete && method === "DELETE") {
      await env.DB.prepare("DELETE FROM announcements WHERE id=?").bind(Number(announcementDelete[1])).run();
      return json({ message: "Announcement deleted." });
    }
    if (path === "/api/admin/prayers" && method === "GET") {
      const rows = await env.DB.prepare("SELECT * FROM prayer_requests ORDER BY id DESC").all();
      return json({ prayers: rows.results });
    }
    const prayerReply = path.match(/^\/api\/admin\/prayers\/(\d+)\/reply$/);
    if (prayerReply && method === "POST") {
      const b = await request.json(), reply = clean(b.reply, 3000);
      if (!reply) return json({ error: "Please write a reply." }, 400);
      await env.DB.prepare("UPDATE prayer_requests SET admin_reply=?,status='replied',replied_at=datetime('now') WHERE id=?").bind(reply, Number(prayerReply[1])).run();
      return json({ message: "Reply saved in the administrator dashboard." });
    }
    return json({ error: "Admin endpoint not found." }, 404);
  }
  return json({ error: "API endpoint not found." }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith("/api/")) return await handleApi(request, env, url);
      return env.ASSETS.fetch(request);
    } catch (error) {
      return json({ error: "The server could not complete that request. Check the Cloudflare bindings and database migration." }, 500);
    }
  }
};
