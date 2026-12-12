// Browser-side example. Call this only from an authenticated admin page.
// The server endpoint must be connected to your existing admin-session check
// before enabling uploads.
export async function uploadChurchMedia(file) {
  const signedResponse = await fetch("/api/admin/cloudinary-signature", {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({})
  });

  if (!signedResponse.ok) {
    throw new Error("Upload signing failed. Check administrator authentication.");
  }

  const signed = await signedResponse.json();
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signed.apiKey);
  form.append("timestamp", String(signed.timestamp));
  form.append("folder", signed.folder);
  form.append("signature", signed.signature);

  const resourceType = file.type.startsWith("video/") ? "video" : "image";
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${signed.cloudName}/${resourceType}/upload`,
    { method: "POST", body: form }
  );
  const result = await response.json();
  if (!response.ok) throw new Error(result.error?.message || "Cloudinary upload failed");
  return {
    publicId: result.public_id,
    secureUrl: result.secure_url,
    resourceType: result.resource_type,
    format: result.format,
    bytes: result.bytes
  };
}
