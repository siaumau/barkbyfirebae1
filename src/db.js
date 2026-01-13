import mysql from "mysql2/promise";
import config from "./config.js";

const pool = config.databaseUrl
  ? mysql.createPool({
      uri: config.databaseUrl,
      connectionLimit: 10,
      namedPlaceholders: true,
    })
  : null;

export default pool;
