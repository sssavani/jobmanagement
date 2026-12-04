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
  const year = new Date().getFullYear();
  const prefix = `JOB-${year}-`;
  const count = await repo
    .createQueryBuilder('job')
    .where('job.jobNumber LIKE :prefix', { prefix: `${prefix}%` })
    .withDeleted()
    .getCount();
  return `${prefix}${padNumber(count + 1, 4)}`;
}