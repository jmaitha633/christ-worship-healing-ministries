const enc = new TextEncoder();
function hex(bytes) { return [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, '0')).join(''); }
export function cloudinaryCredentials(env) {
  const raw = env.CLOUDINARY_URL || '';
  const m = raw.match(/^cloudinary:\/\/([^:]+):([^@]+)@([a-zA-Z0-9_-]+)$/);
  if (!m) throw new Error('CLOUDINARY_URL is missing or invalid');
  return { apiKey: m[1], apiSecret: m[2], cloudName: m[3] };
}
export async function sha1Signature(params, secret) {
  const canonical = Object.keys(params).filter(k => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort().map(k => `${k}=${params[k]}`).join('&') + secret;
  return hex(await crypto.subtle.digest('SHA-1', enc.encode(canonical)));
}
export async function signUpload(env, params) {
  const c = cloudinaryCredentials(env);
  return { ...c, signature: await sha1Signature(params, c.apiSecret) };
}
export async function deleteCloudinaryAsset(env, publicId, resourceType) {
  const c = cloudinaryCredentials(env), timestamp = Math.floor(Date.now() / 1000);
  const params = { public_id: publicId, timestamp };
  const signature = await sha1Signature(params, c.apiSecret);
  const body = new URLSearchParams({ ...params, api_key: c.apiKey, signature });
  const response = await fetch(`https://api.cloudinary.com/v1_1/${c.cloudName}/${resourceType || 'image'}/destroy`, { method: 'POST', body });
  const result = await response.json();
  if (!response.ok || result.result !== 'ok' && result.result !== 'not found') throw new Error('Cloudinary could not delete this asset');
  return result;
}

export async function getCloudinaryAsset(env, publicId, resourceType) {
  const c = cloudinaryCredentials(env);
  const auth = btoa(`${c.apiKey}:${c.apiSecret}`);
  const url = `https://api.cloudinary.com/v1_1/${c.cloudName}/resources/${resourceType || 'image'}/upload/${encodeURIComponent(publicId)}`;
  const response = await fetch(url, { headers: { authorization: `Basic ${auth}` } });
  if (!response.ok) throw new Error('Cloudinary could not verify the uploaded asset');
  return response.json();
}
