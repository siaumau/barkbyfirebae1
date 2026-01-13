import express from "express";
import cookieParser from "cookie-parser";
import path from "path";
import config from "./config.js";
import { initFirebase } from "./services/firebase.js";
import { startScheduler } from "./services/scheduler.js";
import { i18nMiddleware } from "./i18n.js";
import apiRoutes from "./routes/api.js";
import adminRoutes from "./routes/admin.js";
import setupRoutes from "./routes/setup.js";

const app = express();
app.set("trust proxy", 1);
app.set("view engine", "ejs");
app.set("views", path.resolve("views"));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(i18nMiddleware);
app.use(express.static(path.resolve("public")));

app.get("/health", (req, res) => res.json({ ok: true }));

app.use("/setup", setupRoutes);

app.use((req, res, next) => {
  if (!config.isConfigured && !req.path.startsWith("/setup")) {
    return res.redirect("/setup");
  }
  return next();
});

app.use("/api", apiRoutes);
app.use("/admin", adminRoutes);
app.get("/", (req, res) => res.redirect("/admin"));

if (config.isConfigured) {
  initFirebase();
  startScheduler();
}

app.listen(config.port, () => {
  console.log(`server listening on ${config.port}`);
});
