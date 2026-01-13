import fs from "fs";
import admin from "firebase-admin";
import config from "../config.js";

let appInitialized = false;

export function initFirebase() {
  if (appInitialized) return;
  if (!config.fcmServiceAccountPath) {
    throw new Error("FCM_SERVICE_ACCOUNT_PATH is required");
  }
  const raw = fs.readFileSync(config.fcmServiceAccountPath, "utf8");
  const serviceAccount = JSON.parse(raw);

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  appInitialized = true;
}

export async function sendToTokens({ title, body, imageUrl, tokens, data = {} }) {
  if (tokens.length === 0) return { successCount: 0, failureCount: 0, responses: [] };

  const message = {
    tokens,
    notification: {
      title,
      body,
      imageUrl: imageUrl || undefined,
    },
    data,
  };

  return admin.messaging().sendEachForMulticast(message);
}
