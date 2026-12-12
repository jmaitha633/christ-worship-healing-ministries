export async function onRequestGet({params,env}){
 const key=String(params.key||"");
 if(!key.startsWith("media/"))return new Response("Not found",{status:404});
 const object=await env.MEDIA_BUCKET.get(key);
 if(!object)return new Response("Not found",{status:404});
 const headers=new Headers();
 object.writeHttpMetadata(headers);
 headers.set("etag",object.httpEtag);
 headers.set("cache-control","public, max-age=3600");
 headers.set("content-disposition","inline");
 return new Response(object.body,{headers});
}
