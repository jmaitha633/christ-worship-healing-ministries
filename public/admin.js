const statusBox=document.getElementById("admin-status"), toolsBox=document.getElementById("admin-tools");
async function api(path,options={}){const r=await fetch(path,{...options,headers:{...(options.headers||{})}});const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||`Request failed (${r.status})`);return data;}
function formData(form){return Object.fromEntries(new FormData(form).entries());}
async function init(){
 try{await api("/api/admin");toolsBox.hidden=false;statusBox.textContent="Administrator access verified.";statusBox.classList.remove("error");await refresh();}
 catch(e){statusBox.textContent="Access denied or setup incomplete. Sign in with an authorised Cloudflare Access account, then check the deployment settings.";statusBox.classList.add("error");}
}
async function refresh(){
 const d=await api("/api/admin");
 document.getElementById("admin-events").innerHTML=(d.events||[]).map(x=>`<p>${esc(x.title)} — ${esc(x.event_date)}</p>`).join("")||"No events yet.";
 document.getElementById("admin-media").innerHTML=(d.media||[]).map(x=>`<p>${esc(x.title||x.filename)} (${esc(x.media_type)})</p>`).join("")||"No media yet.";
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
document.getElementById("verse-form").addEventListener("submit",async e=>{e.preventDefault();try{await api("/api/admin/verse",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(formData(e.target))});e.target.reset();alert("Verse published.");}catch(x){alert(x.message)}});
document.getElementById("event-form").addEventListener("submit",async e=>{e.preventDefault();try{await api("/api/admin/event",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(formData(e.target))});e.target.reset();await refresh();alert("Event added.");}catch(x){alert(x.message)}});
document.getElementById("live-form").addEventListener("submit",async e=>{e.preventDefault();try{await api("/api/admin/live",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(formData(e.target))});alert("Live stream link saved.");}catch(x){alert(x.message)}});
document.getElementById("upload-form").addEventListener("submit",async e=>{e.preventDefault();const fd=new FormData(e.target);const f=fd.get("file");if(!f)return;const body=new FormData();body.append("file",f);body.append("title",fd.get("title"));try{await api("/api/admin/upload",{method:"POST",body});e.target.reset();await refresh();alert("Upload complete.");}catch(x){alert(x.message)}});
init();
