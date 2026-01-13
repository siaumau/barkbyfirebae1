import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const localConfigPath = path.resolve("config.local.json");

function loadLocalConfig() {
  if (!fs.existsSync(localConfigPath)) return {};
  try {
    const raw = fs.readFileSync(localConfigPath, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    return {};
  }
}

const localConfig = loadLocalConfig();

const config = {
  port: Number(process.env.PORT || localConfig.port || 3000),
  databaseUrl: process.env.DATABASE_URL || localConfig.databaseUrl,
  fcmServiceAccountPath:
    process.env.FCM_SERVICE_ACCOUNT_PATH || localConfig.fcmServiceAccountPath,
  apiKey: process.env.API_KEY || localConfig.apiKey,
  allowedIps: (process.env.ALLOWED_IPS || localConfig.allowedIps || "")
    .split(",")
    .map((ip) => ip.trim())
    .filter(Boolean),
  defaultLanguage:
    process.env.DEFAULT_LANGUAGE || localConfig.defaultLanguage || "en",
  baseUrl: process.env.BASE_URL || localConfig.baseUrl || "",
  localConfigPath,
};

config.isConfigured =
  Boolean(config.databaseUrl) &&
  Boolean(config.fcmServiceAccountPath) &&
  fs.existsSync(config.fcmServiceAccountPath);

export { localConfig };
export default config;
