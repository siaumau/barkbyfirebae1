import pool from "../db.js";
import { sendToTokens } from "./firebase.js";

const MAX_TOKENS = 500;

function chunkArray(items, size) {
  const chunks = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function normalizeScheduledAt(value) {
  if (!value) return null;
  if (typeof value === "string" && value.includes("T")) {
    return value.replace("T", " ");
  }
  return value;
}

export async function createNotification({ title, body, imageUrl, scheduledAt }) {
  const normalized = normalizeScheduledAt(scheduledAt);
  const status = normalized ? "scheduled" : "draft";
  const [result] = await pool.query(
    "INSERT INTO notifications (title, body, image_url, scheduled_at, status) VALUES (:title, :body, :image_url, :scheduled_at, :status)",
    {
      title,
      body,
      image_url: imageUrl || null,
      scheduled_at: normalized,
      status,
    }
  );
  return result.insertId;
}

export async function listNotifications() {
  const [rows] = await pool.query(
    "SELECT id, title, status, scheduled_at, created_at, sent_at FROM notifications ORDER BY id DESC"
  );
  return rows;
}

export async function getNotification(id) {
  const [rows] = await pool.query(
    "SELECT * FROM notifications WHERE id = :id",
    { id }
  );
  return rows[0] || null;
}

export async function markNotificationSent(id) {
  await pool.query(
    "UPDATE notifications SET status = 'sent', sent_at = NOW() WHERE id = :id",
    { id }
  );
}

export async function markNotificationSending(id) {
  await pool.query(
    "UPDATE notifications SET status = 'sending' WHERE id = :id",
    { id }
  );
}

export async function sendNotificationToAll(id) {
  const notification = await getNotification(id);
  if (!notification) throw new Error("notification not found");

  const [subs] = await pool.query("SELECT id, token FROM subscriptions");
  const tokens = subs.map((row) => row.token);
  const subMap = new Map(subs.map((row) => [row.token, row.id]));
  const chunks = chunkArray(tokens, MAX_TOKENS);

  await markNotificationSending(id);

  for (const chunk of chunks) {
    const response = await sendToTokens({
      title: notification.title,
      body: notification.body,
      imageUrl: notification.image_url,
      tokens: chunk,
      data: { notificationId: String(id) },
    });

    const deliveries = [];
    response.responses.forEach((res, idx) => {
      const token = chunk[idx];
      const subId = subMap.get(token);
      if (!subId) return;
      deliveries.push([
        id,
        subId,
        res.success ? "sent" : "failed",
        res.success ? new Date() : null,
      ]);
    });

    if (deliveries.length > 0) {
      await pool.query(
        "INSERT INTO deliveries (notification_id, subscription_id, status, sent_at) VALUES ?",
        [deliveries]
      );
    }
  }

  await markNotificationSent(id);
}

export async function fetchDueNotifications() {
  const [rows] = await pool.query(
    "SELECT id FROM notifications WHERE status = 'scheduled' AND scheduled_at <= NOW()"
  );
  return rows;
}
