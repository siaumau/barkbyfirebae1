import express from "express";
import pool from "../db.js";
import { createNotification, sendNotificationToAll } from "../services/notifications.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT n.id, n.title, n.status, n.scheduled_at, n.created_at, n.sent_at, " +
        "SUM(a.event = 'received') AS received_count, " +
        "SUM(a.event = 'opened') AS opened_count " +
        "FROM notifications n " +
        "LEFT JOIN analytics a ON a.notification_id = n.id " +
        "GROUP BY n.id " +
        "ORDER BY n.id DESC"
    );
    return res.render("dashboard", { notifications: rows, notice: null });
  } catch (err) {
    if (err?.code === "ER_NO_SUCH_TABLE") {
      return res.render("dashboard", {
        notifications: [],
        notice: "Tables not initialized. Please run setup -> Initialize Database.",
      });
    }
    throw err;
  }
});

router.post("/notifications", async (req, res) => {
  const { title, body, image_url, scheduled_at } = req.body || {};
  if (!title || !body) {
    return res.status(400).send("title and body required");
  }

  await createNotification({
    title,
    body,
    imageUrl: image_url,
    scheduledAt: scheduled_at || null,
  });

  return res.redirect("/admin");
});

router.post("/notifications/:id/send", async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).send("invalid id");

  await sendNotificationToAll(id);
  return res.redirect("/admin");
});

export default router;
