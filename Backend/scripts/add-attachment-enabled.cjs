/* Ensure job_work_types.attachment_enabled exists when DB_SYNC is off. */
const mysql = require('mysql2/promise');

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USERNAME || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_DATABASE || 'job_management',
  });

  const [cols] = await conn.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'job_work_types'
       AND COLUMN_NAME = 'attachment_enabled'`,
  );

  if (cols.length) {
    console.log('attachment_enabled already exists');
  } else {
    await conn.query(
      `ALTER TABLE job_work_types
       ADD COLUMN attachment_enabled TINYINT(1) NOT NULL DEFAULT 0`,
    );
    console.log('attachment_enabled column added');
  }

  await conn.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
