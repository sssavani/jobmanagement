import mysql from 'mysql2/promise';

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'job_management',
});

const [cols] = await conn.query(`
  SELECT COLUMN_NAME
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'job_management'
    AND TABLE_NAME = 'employees'
    AND COLUMN_NAME = 'email'
`);

if (!cols.length) {
  console.log('email column already gone');
  await conn.end();
  process.exit(0);
}

const [indexes] = await conn.query(`SHOW INDEX FROM employees WHERE Column_name = 'email'`);
for (const idx of indexes) {
  if (idx.Key_name === 'PRIMARY') continue;
  try {
    await conn.query(`ALTER TABLE employees DROP INDEX \`${idx.Key_name}\``);
    console.log('Dropped index', idx.Key_name);
  } catch (e) {
    console.log('Index drop skipped', idx.Key_name, e.message);
  }
}

await conn.query('ALTER TABLE employees DROP COLUMN email');
console.log('Dropped employees.email');

await conn.end();
