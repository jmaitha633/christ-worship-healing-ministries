const $ = s => document.querySelector(s);
$("#year").textContent = new Date().getFullYear();
$("#menuBtn").addEventListener("click",()=>$("#nav").classList.toggle("open"));
document.querySelectorAll("nav a").forEach(a=>a.addEventListener("click",()=>$("#nav").classList.remove("open")));
async function api(path, options={}) {
  const response = await fetch(path,{...options,headers:{...(options.body instanceof FormData?{}:{"content-type":"application/json"}),...(options.headers||{})}});
  const data = await response.json().catch(()=>({error:"Unexpected server response"}));
  if(!response.ok) throw new Error(data.error||"Request failed");
  return data;
}
function el(tag, cls, text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
async function loadPublic(){
  try{
    const [events,news]=await Promise.all([api("/api/events"),api("/api/announcements")]);
    const eventBox=$("#eventList");eventBox.replaceChildren();
    if(!events.events.length)eventBox.append(el("p","empty","No upcoming events have been published yet."));
    events.events.forEach(e=>{const card=el("article","card event");card.append(el("h3","",e.title));if(e.event_date)card.append(el("p","event-date",e.event_date));if(e.event_time)card.append(el("p","",e.event_time));if(e.location)card.append(el("p","",e.location));card.append(el("p","",e.description));eventBox.append(card);});
    const mediaBox=$("#mediaList");
    mediaBox.replaceChildren(el("p","empty","Watch the ministry videos and services on our official YouTube channel."));
    const newsBox=$("#announcementList");newsBox.replaceChildren();
    if(!news.announcements.length)newsBox.append(el("p","empty","No new announcements."));
    news.announcements.forEach(a=>{const card=el("article","card");card.append(el("h3","",a.title),el("p","",a.body));newsBox.append(card);});
  }catch(e){console.error(e);["#eventList","#announcementList"].forEach(s=>$(s).replaceChildren(el("p","empty","Website content is temporarily unavailable. Please try again later.")));}
}
async function submitForm(form, endpoint, messageSelector){
  const message=$(messageSelector);message.textContent="Sending…";
  const data=Object.fromEntries(new FormData(form).entries());
  try{const result=await api(endpoint,{method:"POST",body:JSON.stringify(data)});message.textContent=result.message;form.reset();}
  catch(e){message.textContent=e.message;}
}
$("#memberForm").addEventListener("submit",e=>{e.preventDefault();submitForm(e.currentTarget,"/api/membership","#memberMessage");});
$("#prayerForm").addEventListener("submit",e=>{e.preventDefault();submitForm(e.currentTarget,"/api/prayer","#prayerMessage");});
loadPublic();
