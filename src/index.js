import { createCloudinaryUploadSignature } from "./cloudinary.js";

// IMPORTANT: This endpoint deliberately fails closed until you connect your
// existing administrator-session check. Do not remove this guard or expose
// Cloudinary signing to anonymous visitors.
async function isAuthorizedChurchAdmin(request, env) {
  // Integrate the authentication/session validation already used by your
  // church admin portal here. No existing auth files were supplied, so this
  // secure default denies access rather than creating an unauthenticated signer.
  return false;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/admin/cloudinary-signature" && request.method === "POST") {
      if (!(await isAuthorizedChurchAdmin(request, env))) {
        return json({ error: "Unauthorized. Connect the existing admin-session check first." }, 401);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "Invalid JSON body" }, 400);
      }

      const folder = "church-ministry";
      const timestamp = Math.floor(Date.now() / 1000);
      const params = { folder, timestamp };

      try {
        const signed = await createCloudinaryUploadSignature(env, params);
        return json({
          cloudName: signed.cloudName,
          apiKey: signed.apiKey,
          timestamp,
          folder,
          signature: signed.signature
        });
      } catch (error) {
        return json({ error: error.message || "Cloudinary configuration error" }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  }
};
