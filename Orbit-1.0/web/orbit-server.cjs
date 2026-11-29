// Orbit production entrypoint — wraps the Next.js standalone server.
// Stamps every request with the real TCP peer address (x-orbit-socket-ip, always overwritten so it cannot be spoofed).
// When ORBIT_TRUST_PROXY is not "true", client-supplied forwarding headers are removed so rate limits and
// audit logs cannot be evaded by forging X-Forwarded-For / CF-Connecting-IP.
const http = require("node:http");

const trustProxy = process.env.ORBIT_TRUST_PROXY === "true";
const originalEmit = http.Server.prototype.emit;

http.Server.prototype.emit = function patchedEmit(event, req, ...rest) {
  if (event === "request" && req && req.headers) {
    if (!trustProxy) {
      delete req.headers["x-forwarded-for"];
      delete req.headers["cf-connecting-ip"];
      delete req.headers["x-real-ip"];
    }
    req.headers["x-orbit-socket-ip"] = (req.socket && req.socket.remoteAddress) || "";
  }
  return originalEmit.call(this, event, req, ...rest);
};

require("./server.js");
