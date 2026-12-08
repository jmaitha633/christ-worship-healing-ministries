const json = (data, status=200) => new Response(JSON.stringify(data), {
  status, headers: { "content-type": "application/json; charset=utf-8" }
});
const corsHeaders = { "cache-control": "no-store" };
const enc = new TextEncoder();

async function digest(value) {
  const hash = await crypto.subtle.digest("SHA-256", enc.encode(value));
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2,"0")).join("");
}
async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2", salt:enc.encode(salt), iterations:210000, hash:"SHA-256"}, key, 256);
  return [...new Uint8Array(bits)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
function cookieValue(request, name) {
  const cookie = request.headers.get("Cookie") || "";
  const match = cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : "";
}
async function adminId(request, env) {
  const token = cookieValue(request, "church_session");
  if (!token) return null;
  const tokenHash = await digest(token);
  const row = await env.DB.prepare("SELECT admin_id FROM sessions WHERE token_hash=? AND expires_at > datetime('now')").bind(tokenHash).first();
  return row?.admin_id || null;
}
async function requireAdmin(request, env) {
  const id = await adminId(request, env);
  return id ? id : null;
}
async function ensureAdmin(env) {
  const email = env.ADMIN_EMAIL, password = env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) return;
  const found = await env.DB.prepare("SELECT id FROM admins WHERE email=?").bind(email.toLowerCase()).first();
  if (!found) {
    const salt = crypto.randomUUID();
    const hash = await passwordHash(password, salt);
    await env.DB.prepare("INSERT INTO admins(email,password_hash,password_salt) VALUES(?,?,?)").bind(email.toLowerCase(),hash,salt).run();
  }
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        if (url.pathname === "/api/health") return json({ok:true, service:"church-ministry-api"});
        if (url.pathname === "/api/events" && request.method === "GET") {
          const {results=[]} = await env.DB.prepare("SELECT id,title,event_date,event_time,location,description FROM events WHERE published=1 ORDER BY event_date ASC").all();
          return json(results);
        }
        if (url.pathname === "/api/announcements" && request.method === "GET") {
          const {results=[]} = await env.DB.prepare("SELECT id,title,body,created_at FROM announcements WHERE published=1 ORDER BY id DESC").all();
          return json(results);
        }
        if (url.pathname === "/api/media" && request.method === "GET") {
          const {results=[]} = await env.DB.prepare("SELECT id,title,media_type,object_key,allow_download FROM media WHERE published=1 ORDER BY id DESC").all();
          return json(results.map(x=>({...x,url:"/media/"+encodeURIComponent(x.object_key)})));
        }
        if (url.pathname === "/api/prayer" && request.method === "POST") {
          const b=await request.json();
          if (!b.message || String(b.message).trim().length < 5) return json({error:"Please enter your prayer request."},400);
          await env.DB.prepare("INSERT INTO prayer_requests(name,contact,message) VALUES(?,?,?)").bind(String(b.name||"").slice(0,100),String(b.contact||"").slice(0,100),String(b.message).slice(0,3000)).run();
          return json({ok:true});
        }
        if (url.pathname === "/api/membership" && request.method === "POST") {
          const b=await request.json();
          if (!b.full_name) return json({error:"Name is required."},400);
          await env.DB.prepare("INSERT INTO members(full_name,phone,email) VALUES(?,?,?)").bind(String(b.full_name).slice(0,150),String(b.phone||"").slice(0,50),String(b.email||"").slice(0,150)).run();
          return json({ok:true});
        }
        if (url.pathname === "/api/admin/login" && request.method === "POST") {
          await ensureAdmin(env);
          const b=await request.json();
          const row=await env.DB.prepare("SELECT * FROM admins WHERE email=?").bind(String(b.email||"").toLowerCase()).first();
          if (!row || await passwordHash(String(b.password||""),row.password_salt) !== row.password_hash) return json({error:"Invalid email or password."},401);
          const token=crypto.randomUUID()+crypto.randomUUID();
          const tokenHash=await digest(token);
          await env.DB.prepare("INSERT INTO sessions(token_hash,admin_id,expires_at) VALUES(?,?,datetime('now','+12 hours'))").bind(tokenHash,row.id).run();
          return new Response(JSON.stringify({ok:true}),{headers:{"content-type":"application/json","set-cookie":`church_session=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200`}});
        }
        if (url.pathname === "/api/admin/logout" && request.method === "POST") {
          const token=cookieValue(request,"church_session");
          if(token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();
          return new Response(JSON.stringify({ok:true}),{headers:{"content-type":"application/json","set-cookie":"church_session=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"}});
        }
        if (url.pathname.startsWith("/api/admin/")) {
          const aid=await requireAdmin(request,env);
          if(!aid) return json({error:"Please sign in."},401);
          if(url.pathname==="/api/admin/me") return json({ok:true});
          if(url.pathname==="/api/admin/events" && request.method==="POST") {
            const b=await request.json();
            if(!b.title||!b.event_date) return json({error:"Event title and date are required."},400);
            await env.DB.prepare("INSERT INTO events(title,event_date,event_time,location,description,published) VALUES(?,?,?,?,?,?)").bind(b.title,b.event_date,b.event_time||"",b.location||"",b.description||"",b.published===false?0:1).run();
            return json({ok:true});
          }
          if(url.pathname==="/api/admin/announcements" && request.method==="POST") {
            const b=await request.json();
            if(!b.title||!b.body) return json({error:"Title and message are required."},400);
            await env.DB.prepare("INSERT INTO announcements(title,body,published) VALUES(?,?,?)").bind(b.title,b.body,b.published===false?0:1).run();
            return json({ok:true});
          }
          if(url.pathname==="/api/admin/media" && request.method==="POST") {
            const form=await request.formData(), file=form.get("file"), title=String(form.get("title")||file?.name||"Media");
            if(!file || typeof file==="string") return json({error:"Choose a file."},400);
            if(file.size>100*1024*1024) return json({error:"Maximum upload size is 100 MB."},413);
            const key=crypto.randomUUID()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
            await env.MEDIA.put(key,file.stream(),{httpMetadata:{contentType:file.type||"application/octet-stream"}});
            const type=(file.type||"").startsWith("video/")?"video":"photo";
            await env.DB.prepare("INSERT INTO media(object_key,title,media_type,content_type,allow_download,published) VALUES(?,?,?,?,1,1)").bind(key,title,type,file.type||"application/octet-stream").run();
            return json({ok:true});
          }
          if(url.pathname==="/api/admin/prayers" && request.method==="GET") {
            const {results=[]}=await env.DB.prepare("SELECT id,name,contact,message,created_at FROM prayer_requests ORDER BY id DESC LIMIT 100").all();
            return json(results);
          }
          if(url.pathname==="/api/admin/members" && request.method==="GET") {
            const {results=[]}=await env.DB.prepare("SELECT id,full_name,phone,email,status,created_at FROM members ORDER BY id DESC LIMIT 100").all();
            return json(results);
          }
          return json({error:"Admin endpoint not found."},404);
        }
        if(url.pathname.startsWith("/media/") && request.method==="GET") {
          const key=decodeURIComponent(url.pathname.slice(7));
          const obj=await env.MEDIA.get(key);
          if(!obj) return new Response("Not found",{status:404});
          const meta=await env.DB.prepare("SELECT allow_download FROM media WHERE object_key=? AND published=1").bind(key).first();
          if(!meta) return new Response("Not found",{status:404});
          const headers=new Headers();
          obj.writeHttpMetadata(headers);
          headers.set("etag",obj.httpEtag);
          headers.set("cache-control","public, max-age=3600");
          return new Response(obj.body,{headers});
        }
        return json({error:"API route not found."},404);
      } catch(e) { return json({error:"Server error. Check Cloudflare bindings and database migrations."},500); }
    }
    return env.ASSETS.fetch(request);
  }
};
