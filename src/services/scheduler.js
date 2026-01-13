import cron from "node-cron";
import { fetchDueNotifications, sendNotificationToAll } from "./notifications.js";

export function startScheduler() {
  cron.schedule("*/1 * * * *", async () => {
    const due = await fetchDueNotifications();
    for (const row of due) {
      try {
        await sendNotificationToAll(row.id);
      } catch (err) {
        console.error("scheduled send failed", row.id, err);
      }
    }
  });
}
