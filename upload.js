function authorised(r,e){const email=r.headers.get("cf-access-authenticated-user-email")||"";return (e.ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).includes(email.toLowerCase())&&!!email;}
export async function onRequestPost({request,env}){
 if(!authorised(request,env))return Response.json({error:"Forbidden"},{status:403});
 const form=await request.formData(), file=form.get("file"), title=String(form.get("title")||"");
 if(!file||typeof file==="string")return Response.json({error:"Choose a file."},{status:400});
 if(file.size>25*1024*1024)return Response.json({error:"File exceeds the 25 MB starter limit."},{status:413});
 if(!file.type.startsWith("image/")&&!file.type.startsWith("video/"))return Response.json({error:"Only image and video files are accepted."},{status:415});
 const ext=(file.name.split(".").pop()||"bin").replace(/[^a-zA-Z0-9]/g,"").slice(0,10);
 const key=`media/${crypto.randomUUID()}.${ext}`;
 await env.MEDIA_BUCKET.put(key,file.stream(),{httpMetadata:{contentType:file.type}});
 await env.DB.prepare("INSERT INTO media(object_key,filename,content_type,media_type,title) VALUES(?,?,?,?,?)")
  .bind(key,file.name,file.type,file.type.startsWith("image/")?"image":"video",title).run();
 return Response.json({ok:true});
}
