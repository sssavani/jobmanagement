import mysql from 'mysql2/promise';

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'job_management',
  dateStrings: true,
});

const [before] = await conn.query(`
  SELECT date, DAYOFWEEK(date) AS dow, status, COUNT(*) AS c
  FROM attendances
  WHERE deleted_at IS NULL
  GROUP BY date, status
  ORDER BY date
`);
console.log('Before:', before);

// Mon–Sat (MySQL DAYOFWEEK: 1=Sun … 7=Sat): ABSENT → PRESENT
const [weekdayUpdate] = await conn.query(`
  UPDATE attendances
  SET status = 'PRESENT', updated_at = NOW()
  WHERE deleted_at IS NULL
    AND status = 'ABSENT'
    AND DAYOFWEEK(date) <> 1
`);
console.log('Weekday ABSENT → PRESENT:', weekdayUpdate.affectedRows);

// Sunday: PRESENT → ABSENT
const [sundayUpdate] = await conn.query(`
  UPDATE attendances
  SET status = 'ABSENT', updated_at = NOW()
  WHERE deleted_at IS NULL
    AND status = 'PRESENT'
    AND DAYOFWEEK(date) = 1
`);
console.log('Sunday PRESENT → ABSENT:', sundayUpdate.affectedRows);

// Backfill missing days from earliest attendance/employee month through today
const [[bounds]] = await conn.query(`
  SELECT
    LEAST(
      COALESCE((SELECT MIN(date) FROM attendances WHERE deleted_at IS NULL), CURDATE()),
      COALESCE((SELECT DATE(MIN(created_at)) FROM employees WHERE deleted_at IS NULL), CURDATE())
    ) AS start_date,
    CURDATE() AS end_date
`);

const [employees] = await conn.query(`
  SELECT id FROM employees WHERE deleted_at IS NULL
`);

let inserted = 0;
const start = new Date(`${bounds.start_date}T00:00:00`);
const end = new Date(`${bounds.end_date}T00:00:00`);

for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const dateStr = `${y}-${m}-${day}`;
  const status = d.getDay() === 0 ? 'ABSENT' : 'PRESENT';

  for (const emp of employees) {
    const [result] = await conn.query(
      `
      INSERT INTO attendances (employee_id, date, status, remarks, marked_by_admin_id, created_at, updated_at)
      SELECT ?, ?, ?, NULL, NULL, NOW(), NOW()
      FROM DUAL
      WHERE NOT EXISTS (
        SELECT 1 FROM attendances a
        WHERE a.employee_id = ? AND a.date = ? AND a.deleted_at IS NULL
      )
      `,
      [emp.id, dateStr, status, emp.id, dateStr],
    );
    inserted += result.affectedRows;
  }
}

console.log(
  `Inserted missing rows ${bounds.start_date} → ${bounds.end_date}:`,
  inserted,
);

const [after] = await conn.query(`
  SELECT date, DAYOFWEEK(date) AS dow, status, COUNT(*) AS c
  FROM attendances
  WHERE deleted_at IS NULL
  GROUP BY date, status
  ORDER BY date
`);
console.log('After:', after);

await conn.end();
