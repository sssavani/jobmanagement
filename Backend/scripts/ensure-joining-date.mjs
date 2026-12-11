import mysql from 'mysql2/promise';

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'job_management',
  dateStrings: true,
});

const [cols] = await conn.query(`
  SELECT COLUMN_NAME
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'job_management'
    AND TABLE_NAME = 'employees'
    AND COLUMN_NAME = 'joining_date'
`);

if (!cols.length) {
  await conn.query('ALTER TABLE employees ADD COLUMN joining_date date NULL');
  console.log('Added joining_date');
} else {
  console.log('joining_date already exists');
}

const [updated] = await conn.query(`
  UPDATE employees
  SET joining_date = DATE(created_at)
  WHERE joining_date IS NULL
`);
console.log('Backfilled rows:', updated.affectedRows);

await conn.query('ALTER TABLE employees MODIFY joining_date date NOT NULL');
console.log('joining_date set NOT NULL');

const [sample] = await conn.query(
  'SELECT id, name, joining_date FROM employees LIMIT 5',
);
console.log(sample);

await conn.end();
