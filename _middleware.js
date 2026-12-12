export async function onRequest(context) {
  const url = new URL(context.request.url);
  // Public API and public assets are accessible without a church admin session.
  // Admin API authorization is enforced again in the endpoint handlers.
  return context.next();
}
