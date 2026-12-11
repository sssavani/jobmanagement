import type { Repository } from 'typeorm';
import type { Employee } from '../../modules/employees/entities/employee.entity.js';
import type { Customer } from '../../modules/customers/entities/customer.entity.js';
import type { Job } from '../../modules/jobs/entities/job.entity.js';

function padNumber(n: number, width: number): string {
  return String(n).padStart(width, '0');
}

export async function generateEmployeeCode(
  repo: Repository<Employee>,
): Promise<string> {
  const count = await repo.count({ withDeleted: true });
  return `EMP-${padNumber(count + 1, 5)}`;
}

export async function generateCustomerCode(
  repo: Repository<Customer>,
): Promise<string> {
  const count = await repo.count({ withDeleted: true });
  return `CUST-${padNumber(count + 1, 5)}`;
}

export async function generateJobNumber(
  repo: Repository<Job>,
): Promise<string> {
  const rows = await repo
    .createQueryBuilder('job')
    .select('job.jobNumber', 'jobNumber')
    .withDeleted()
    .getRawMany<{ jobNumber: string }>();

  let maxSerial = 0;
  for (const row of rows) {
    const match = String(row.jobNumber ?? '').match(/^JOB-(\d+)$/i);
    if (!match) continue;
    const n = Number(match[1]);
    if (Number.isFinite(n) && n > maxSerial) maxSerial = n;
  }

  return `JOB-${padNumber(maxSerial + 1, 3)}`;
}