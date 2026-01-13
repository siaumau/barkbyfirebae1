import express from "express";
import pool from "../db.js";
import { requireApiKeyOrIp } from "../middleware/auth.js";
import {
  createNotification,
  listNotifications,
  sendNotificationToAll,
} from "../services/notifications.js";

const router = express.Router();

router.post("/subscriptions", async (req, res) => {
  const { token, subscriber_id, locale } = req.body || {};
  if (!token || !subscriber_id) {
    return res.status(400).json({ error: "token and subscriber_id required" });
  }

  await pool.query(
    "INSERT INTO subscriptions (token, subscriber_id, locale) VALUES (:token, :subscriber_id, :locale) ON DUPLICATE KEY UPDATE subscriber_id = VALUES(subscriber_id), locale = VALUES(locale)",
    { token, subscriber_id, locale: locale || null }
  );

  return res.json({ ok: true });
});

router.post("/analytics/received", async (req, res) => {
  const { notification_id, token, subscription_id } = req.body || {};
  if (!notification_id || (!token && !subscription_id)) {
    return res.status(400).json({ error: "notification_id and token or subscription_id required" });
  }

  let subId = subscription_id;
  if (!subId && token) {
    const [rows] = await pool.query(
      "SELECT id FROM subscriptions WHERE token = :token",
      { token }
    );
    subId = rows[0]?.id;
  }

  if (!subId) return res.status(404).json({ error: "subscription not found" });

  await pool.query(
    "INSERT IGNORE INTO analytics (notification_id, subscription_id, event) VALUES (:notification_id, :subscription_id, 'received')",
    { notification_id, subscription_id: subId }
  );

  return res.json({ ok: true });
});

router.post("/analytics/opened", async (req, res) => {
  const { notification_id, token, subscription_id } = req.body || {};
  if (!notification_id || (!token && !subscription_id)) {
    return res.status(400).json({ error: "notification_id and token or subscription_id required" });
  }

  let subId = subscription_id;
  if (!subId && token) {
    const [rows] = await pool.query(
      "SELECT id FROM subscriptions WHERE token = :token",
      { token }
    );
    subId = rows[0]?.id;
  }

  if (!subId) return res.status(404).json({ error: "subscription not found" });

  await pool.query(
    "INSERT IGNORE INTO analytics (notification_id, subscription_id, event) VALUES (:notification_id, :subscription_id, 'opened')",
    { notification_id, subscription_id: subId }
  );

  return res.json({ ok: true });
});

router.get("/notifications", requireApiKeyOrIp, async (req, res) => {
  const rows = await listNotifications();
  return res.json({ items: rows });
});

router.post("/notifications", requireApiKeyOrIp, async (req, res) => {
  const { title, body, image_url, scheduled_at } = req.body || {};
  if (!title || !body) {
    return res.status(400).json({ error: "title and body required" });
  }

  const id = await createNotification({
    title,
    body,
    imageUrl: image_url,
    scheduledAt: scheduled_at,
  });

  return res.json({ id });
});

router.post("/notifications/:id/send", requireApiKeyOrIp, async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: "invalid id" });

  await sendNotificationToAll(id);
  return res.json({ ok: true });
});

export default router;
