// Maps use the local radar and public WMS layers when no browser credential is available.
export function onRequestGet() {
  return Response.json({ configured: false }, {
    headers: { "Cache-Control": "no-store" }
  });
}
