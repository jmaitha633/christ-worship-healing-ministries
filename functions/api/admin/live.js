function authorised(r,e){const email=r.headers.get("cf-access-authenticated-user-email")||"";return (e.ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).includes(email.toLowerCase())&&!!email;}
export async function onRequestPost({request,env}){
 if(!authorised(request,env))return Response.json({error:"Forbidden"},{status:403});
 const b=await request.json(), url=String(b.url||"").trim();
 if(!/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(url))return Response.json({error:"Enter a valid YouTube URL."},{status:400});
 await env.DB.prepare("INSERT INTO settings(setting_key,setting_value) VALUES('youtube_live_url',?) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value").bind(url).run();
 return Response.json({ok:true});
}
