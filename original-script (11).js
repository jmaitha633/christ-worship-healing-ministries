const menuBtn=document.getElementById("menuBtn");
const nav=document.getElementById("nav");
menuBtn?.addEventListener("click",()=>nav.classList.toggle("open"));
document.querySelectorAll("nav a").forEach(a=>a.addEventListener("click",()=>nav.classList.remove("open")));
document.getElementById("year").textContent=new Date().getFullYear();

document.getElementById("memberForm").addEventListener("submit",function(e){
  e.preventDefault();
  const msg=document.getElementById("formMessage");
  msg.textContent="Thank you. Your membership request has been recorded on this demo page. The secure member database will be connected in Stage 2.";
  this.reset();
});
