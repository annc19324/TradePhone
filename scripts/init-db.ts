import "dotenv/config";
import { ensureDatabaseReady, getPool } from "../src/lib/db";

async function main() {
  console.log("Initializing TradePhone PostgreSQL schema on Neon...");
  await ensureDatabaseReady();

  const pool = getPool();
  const adminRes = await pool.query(
    `SELECT id, username, full_name, email, role FROM users WHERE role = 'admin'`
  );
  const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM phones`);

  console.log("Database schema ready.");
  console.log("Admin accounts:", adminRes.rows);
  console.log("Current phones in catalog:", countRes.rows[0]?.total ?? 0);

  await pool.end();
}

main().catch((err) => {
  console.error("Failed to initialize database:", err);
  process.exit(1);
});
