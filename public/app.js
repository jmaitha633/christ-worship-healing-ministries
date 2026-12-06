const cfg = window.CHURCH_CONFIG || {};
const wa = (cfg.whatsappNumber || "").replace(/\D/g, "");
const waUrl = (msg) => wa ? `https://wa.me/${wa}?text=${encodeURIComponent(msg)}` : "#";
document.getElementById("year").textContent = new Date().getFullYear();
document.getElementById("contact-location").textContent = cfg.location || "Kenya";
document.getElementById("contact-details").textContent = [cfg.phone, cfg.email].filter(Boolean).join(" · ");
for (const id of ["ask-link","contact-whatsapp"]) document.getElementById(id).href = waUrl("Hello, Christ Worship And Healing Ministries.");
document.getElementById("ask-link").href = waUrl("Hello Pastor, I would like to ask a question / share a prayer request.");
async function loadContent(){
  try{
    const res = await fetch("/api/public");
    if(!res.ok) throw new Error("Could not load content");
    const data = await res.json();
    if(data.verse){document.getElementById("daily-verse").textContent = `“${data.verse.verse_text}”`;document.getElementById("verse-reference").textContent=data.verse.reference;}
    if(data.liveUrl){
      const url=data.liveUrl; const id=(url.match(/[?&]v=([^&]+)/)||url.match(/youtu\.be\/([^?]+)/)||[])[1];
      if(id){document.getElementById("live-player").classList.remove("empty");document.getElementById("live-player").innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}" title="Church live stream" allowfullscreen loading="lazy"></iframe>`;}
      const link=document.getElementById("live-link");link.href=url;link.hidden=false;
    }
    document.getElementById("events-list").innerHTML=(data.events||[]).map(e=>`<article class="event-card"><p class="eyebrow">${escapeHtml(new Date(e.event_date).toLocaleString())}</p><h3>${escapeHtml(e.title)}</h3><p>${escapeHtml(e.description||"")}</p><small>${escapeHtml(e.location||"")}</small></article>`).join("")||'<p class="muted">New events will be announced here.</p>';
    const photos=(data.media||[]).filter(m=>m.media_type==="image");
    const videos=(data.media||[]).filter(m=>m.media_type==="video");
    document.getElementById("gallery-list").innerHTML=photos.map(mediaCard).join("")||'<p class="muted">Photos will appear here.</p>';
    document.getElementById("sermons-list").innerHTML=videos.map(mediaCard).join("")||'<p class="muted">Sermons and videos will appear here.</p>';
  }catch(e){document.getElementById("events-list").innerHTML='<p class="muted">Content is not available yet. Please check again soon.</p>';}
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function mediaCard(m){const src=`/api/media/${encodeURIComponent(m.object_key)}`;const visual=m.media_type==="video"?`<video controls preload="metadata" src="${src}"></video>`:`<img loading="lazy" src="${src}" alt="${escapeHtml(m.title||m.filename)}">`;return `<article class="media-card">${visual}<h3>${escapeHtml(m.title||m.filename)}</h3><a href="${src}" download>Download</a></article>`;}
loadContent();
