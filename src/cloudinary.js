// Cloudinary helpers for a Cloudflare Worker.
// Keep CLOUDINARY_URL in Worker Production secrets; never expose it to browser code.
export function getCloudinaryCredentials(env) {
  const raw = env.CLOUDINARY_URL;
  if (!raw || !raw.startsWith("cloudinary://")) {
    throw new Error("CLOUDINARY_URL is not configured");
  }
  const value = raw.slice("cloudinary://".length);
  const at = value.lastIndexOf("@");
  const colon = value.indexOf(":");
  if (at < 0 || colon < 0 || colon > at) {
    throw new Error("CLOUDINARY_URL has an invalid format");
  }
  return {
    apiKey: value.slice(0, colon),
    apiSecret: value.slice(colon + 1, at),
    cloudName: value.slice(at + 1)
  };
}

export async function createCloudinaryUploadSignature(env, params) {
  const { apiKey, apiSecret, cloudName } = getCloudinaryCredentials(env);
  const canonical = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== "")
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(apiSecret),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );
  const signatureBytes = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(canonical))
  );
  const signature = [...signatureBytes].map((b) => b.toString(16).padStart(2, "0")).join("");

  return { apiKey, cloudName, signature, params };
}
