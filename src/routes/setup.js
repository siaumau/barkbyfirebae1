import express from "express";
import fs from "fs";
import path from "path";
import mysql from "mysql2/promise";
import config from "../config.js";

const router = express.Router();

function loadLocalConfigFile() {
  if (!fs.existsSync(config.localConfigPath)) return {};
  try {
    const raw = fs.readFileSync(config.localConfigPath, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    return {};
  }
}

router.get("/", (req, res) => {
  const force = req.query.force === "1";
  const existing = loadLocalConfigFile();
  const configured = config.isConfigured;

  res.render("setup", {
    configured,
    force,
    values: {
      databaseUrl: existing.databaseUrl || config.databaseUrl || "",
      apiKey: existing.apiKey || config.apiKey || "",
      allowedIps: existing.allowedIps || config.allowedIps?.join(",") || "",
      defaultLanguage: existing.defaultLanguage || config.defaultLanguage,
      baseUrl: existing.baseUrl || config.baseUrl,
    },
    error: null,
    success: null,
  });
});

router.post("/", async (req, res) => {
  const { database_url, api_key, allowed_ips, default_language, base_url, service_account_json } = req.body || {};

  if (!database_url || !service_account_json) {
    return res.status(400).render("setup", {
      configured: config.isConfigured,
      force: true,
      values: {
        databaseUrl: database_url || "",
        apiKey: api_key || "",
        allowedIps: allowed_ips || "",
        defaultLanguage: default_language || config.defaultLanguage,
        baseUrl: base_url || config.baseUrl,
      },
      error: "Database URL and Firebase service account JSON are required.",
      success: null,
    });
  }

  let serviceAccount;
  try {
    serviceAccount = JSON.parse(service_account_json);
  } catch (err) {
    return res.status(400).render("setup", {
      configured: config.isConfigured,
      force: true,
      values: {
        databaseUrl: database_url || "",
        apiKey: api_key || "",
        allowedIps: allowed_ips || "",
        defaultLanguage: default_language || config.defaultLanguage,
        baseUrl: base_url || config.baseUrl,
      },
      error: "Invalid Firebase service account JSON.",
      success: null,
    });
  }

  const serviceAccountPath = path.resolve("service-account.json");
  fs.writeFileSync(serviceAccountPath, JSON.stringify(serviceAccount, null, 2));

  const nextConfig = {
    databaseUrl: database_url,
    apiKey: api_key || "",
    allowedIps: allowed_ips || "",
    defaultLanguage: default_language || "en",
    baseUrl: base_url || "",
    fcmServiceAccountPath: serviceAccountPath,
  };

  fs.writeFileSync(config.localConfigPath, JSON.stringify(nextConfig, null, 2));

  return res.render("setup", {
    configured: true,
    force: true,
    values: {
      databaseUrl: database_url,
      apiKey: api_key || "",
      allowedIps: allowed_ips || "",
      defaultLanguage: default_language || "en",
      baseUrl: base_url || "",
    },
    error: null,
    success: "Saved. Please restart the server to apply settings.",
  });
});

router.post("/init-db", async (req, res) => {
  const existing = loadLocalConfigFile();
  if (!existing.databaseUrl) {
    return res.status(400).json({ error: "Database URL not configured" });
  }

  const schemaPath = path.resolve("schema.sql");
  const raw = fs.readFileSync(schemaPath, "utf8");
  const sql = raw.replace(/^\uFEFF/, "");

  const connection = await mysql.createConnection({
    uri: existing.databaseUrl,
    multipleStatements: true,
  });

  try {
    await connection.query(sql);
  } finally {
    await connection.end();
  }

  return res.json({ ok: true });
});

export default router;
