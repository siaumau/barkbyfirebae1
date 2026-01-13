import config from "../config.js";

function normalizeIp(ip) {
  if (!ip) return "";
  return ip.replace("::ffff:", "");
}

export function requireApiKeyOrIp(req, res, next) {
  const apiKey = req.header("x-api-key");
  if (apiKey && apiKey === config.apiKey) {
    return next();
  }

  const allowed = config.allowedIps || [];
  if (allowed.length > 0) {
    const ip = normalizeIp(req.ip);
    if (allowed.includes(ip)) {
      return next();
    }
  }

  return res.status(401).json({ error: "unauthorized" });
}
