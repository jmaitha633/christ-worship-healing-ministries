function authorised(r,e){const email=r.headers.get("cf-access-authenticated-user-email")||"";return (e.ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).includes(email.toLowerCase())&&!!email;}
export async function onRequestPost({request,env}){
 if(!authorised(request,env))return Response.json({error:"Forbidden"},{status:403});
 const b=await request.json(), title=String(b.title||"").trim(), date=String(b.event_date||"").trim();
 if(!title||!date)return Response.json({error:"Title and date are required."},{status:400});
 await env.DB.prepare("INSERT INTO events(title,event_date,description,location) VALUES(?,?,?,?)").bind(title,date,String(b.description||""),String(b.location||"")).run();
 return Response.json({ok:true});
}
