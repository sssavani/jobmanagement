import mysql from 'mysql2/promise';

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'job_management',
  dateStrings: true,
  multipleStatements: true,
});

const [fks] = await conn.query(`
  SELECT TABLE_NAME, COLUMN_NAME, CONSTRAINT_NAME
  FROM information_schema.KEY_COLUMN_USAGE
  WHERE REFERENCED_TABLE_SCHEMA = 'job_management'
    AND REFERENCED_TABLE_NAME = 'employees'
`);
console.log('FKs referencing employees:', fks);

const childTables = [...new Set(fks.map((r) => r.TABLE_NAME))];

await conn.query('SET FOREIGN_KEY_CHECKS = 0');

for (const table of childTables) {
  const [result] = await conn.query(`TRUNCATE TABLE \`${table}\``);
  console.log(`Truncated ${table}`, result.affectedRows ?? '');
}

const [empResult] = await conn.query('TRUNCATE TABLE `employees`');
console.log('Truncated employees', empResult);

await conn.query('SET FOREIGN_KEY_CHECKS = 1');

const [counts] = await conn.query(`
  SELECT 'employees' AS t, COUNT(*) AS n FROM employees
  UNION ALL
  SELECT 'attendances', COUNT(*) FROM attendances
`);
console.log('Counts after:', counts);

await conn.end();
