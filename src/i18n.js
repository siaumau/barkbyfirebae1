import fs from "fs";
import path from "path";
import config from "./config.js";

const localesDir = path.resolve("locales");

function loadLocale(locale) {
  const filePath = path.join(localesDir, `${locale}.json`);
  const raw = fs.readFileSync(filePath, "utf8");
  const sanitized = raw.replace(/^\uFEFF/, "");
  return JSON.parse(sanitized);
}

export function i18nMiddleware(req, res, next) {
  const queryLang = typeof req.query.lang === "string" ? req.query.lang : null;
  const cookieLang = req.cookies?.lang || null;
  const locale = queryLang || cookieLang || config.defaultLanguage;

  if (queryLang && queryLang !== cookieLang) {
    res.cookie("lang", queryLang, { httpOnly: false, sameSite: "lax" });
  }

  let messages = {};
  let fallback = {};
  try {
    messages = loadLocale(locale);
  } catch (err) {
    messages = {};
  }
  try {
    fallback = loadLocale(config.defaultLanguage);
  } catch (err) {
    fallback = {};
  }

  res.locals.locale = locale;
  res.locals.t = (key) => messages[key] || fallback[key] || key;
  next();
}
