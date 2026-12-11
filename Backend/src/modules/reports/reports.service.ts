import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ExpenseStatus,
  JobStatus,
  JobWorkTaskStatus,
  StockMovementType,
} from '../../common/enums/index.js';
import { calculateJobProgress } from '../../common/utils/job-progress.util.js';
import { Expense } from '../expenses/entities/expense.entity.js';
import { JobWorkAssignment } from '../job-work-tasks/entities/job-work-assignment.entity.js';
import { JobWorkTask } from '../job-work-tasks/entities/job-work-task.entity.js';
import { Job } from '../jobs/entities/job.entity.js';
import { StockItem } from '../stock/entities/stock-item.entity.js';
import { StockMovement } from '../stock/entities/stock-movement.entity.js';
import {
  EmployeeReportQueryDto,
  ExpenseReportQueryDto,
  JobReportQueryDto,
  StockReportQueryDto,
} from './dto/report-query.dto.js';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Job) private readonly jobRepo: Repository<Job>,
    @InjectRepository(JobWorkTask)
    private readonly taskRepo: Repository<JobWorkTask>,
    @InjectRepository(JobWorkAssignment)
    private readonly assignmentRepo: Repository<JobWorkAssignment>,
    @InjectRepository(Expense)
    private readonly expenseRepo: Repository<Expense>,
    @InjectRepository(StockItem)
    private readonly stockItemRepo: Repository<StockItem>,
    @InjectRepository(StockMovement)
    private readonly movementRepo: Repository<StockMovement>,
  ) {}

  private toNumber(value: string | number | null | undefined) {
    return Number(value ?? 0);
  }

  async jobsReport(query: JobReportQueryDto) {
    const qb = this.jobRepo
      .createQueryBuilder('j')
      .leftJoinAndSelect('j.customer', 'customer')
      .where('j.deleted_at IS NULL')
      .orderBy('j.created_at', 'DESC');

    if (query.status) qb.andWhere('j.status = :status', { status: query.status });
    if (query.customerId) {
      qb.andWhere('j.customer_id = :customerId', {
        customerId: query.customerId,
      });
    }
    if (query.from) {
      qb.andWhere('DATE(j.created_at) >= :from', { from: query.from });
    }
    if (query.to) {
      qb.andWhere('DATE(j.created_at) <= :to', { to: query.to });
    }

    const jobs = await qb.getMany();
    const today = new Date().toISOString().slice(0, 10);

    const rows = await Promise.all(
      jobs.map(async (job) => {
        const tasks = await this.taskRepo.find({
          where: { jobId: job.id },
          select: { status: true },
        });
        const overdue =
          !!job.dueDate &&
          job.dueDate < today &&
          job.status !== JobStatus.COMPLETED &&
          job.status !== JobStatus.CANCELLED;
        return {
          id: job.id,
          jobNumber: job.jobNumber,
          title: job.title,
          customerId: job.customerId,
          customerName: job.customer?.customerName ?? null,
          companyName: job.customer?.companyName ?? null,
          status: job.status,
          priority: job.priority,
          dueDate: job.dueDate ?? null,
          startDate: job.startDate ?? null,
          progress: calculateJobProgress(tasks),
          overdue,
          createdAt: job.createdAt,
        };
      }),
    );

    const byStatusMap = new Map<string, number>();
    let overdueCount = 0;
    for (const row of rows) {
      byStatusMap.set(row.status, (byStatusMap.get(row.status) ?? 0) + 1);
      if (row.overdue) overdueCount += 1;
    }

    return {
      summary: {
        total: rows.length,
        overdue: overdueCount,
        byStatus: Object.values(JobStatus).map((status) => ({
          status,
          count: byStatusMap.get(status) ?? 0,
        })),
      },
      rows,
    };
  }

  async employeesReport(query: EmployeeReportQueryDto) {
    const qb = this.assignmentRepo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.taskManager', 'taskManager')
      .leftJoinAndSelect('a.jobWorkTask', 'task')
      .leftJoinAndSelect('task.job', 'job')
      .leftJoinAndSelect('task.jobWorkType', 'workType')
      .where('a.deleted_at IS NULL')
      .andWhere('a.unassigned_at IS NULL')
      .orderBy('taskManager.name', 'ASC')
      .addOrderBy('a.assigned_at', 'DESC');

    if (query.employeeId) {
      qb.andWhere('a.task_manager_id = :employeeId', {
        employeeId: query.employeeId,
      });
    }
    if (query.status) {
      qb.andWhere('a.status = :status', { status: query.status });
    }
    if (query.from) {
      qb.andWhere('DATE(a.assigned_at) >= :from', { from: query.from });
    }
    if (query.to) {
      qb.andWhere('DATE(a.assigned_at) <= :to', { to: query.to });
    }

    const assignments = await qb.getMany();

    const rows = assignments.map((a) => ({
      assignmentId: a.id,
      employeeId: a.taskManagerId,
      employeeName: a.taskManager?.name ?? null,
      employeeCode: a.taskManager?.username ?? null,
      taskManagerId: a.taskManagerId,
      taskManagerName: a.taskManager?.name ?? null,
      taskManagerUsername: a.taskManager?.username ?? null,
      jobId: a.jobWorkTask?.jobId ?? null,
      jobNumber: a.jobWorkTask?.job?.jobNumber ?? null,
      jobTitle: a.jobWorkTask?.job?.title ?? null,
      workType: a.jobWorkTask?.jobWorkType?.name ?? null,
      status: a.status,
      assignedAt: a.assignedAt,
      startedAt: a.startedAt ?? null,
      completedAt: a.completedAt ?? null,
      remarks: a.remarks ?? null,
    }));

    const employeeSummaryMap = new Map<
      number,
      {
        employeeId: number;
        employeeName: string | null;
        employeeCode: string | null;
        pending: number;
        inProgress: number;
        onHold: number;
        completed: number;
        total: number;
      }
    >();

    for (const row of rows) {
      let entry = employeeSummaryMap.get(row.employeeId);
      if (!entry) {
        entry = {
          employeeId: row.employeeId,
          employeeName: row.employeeName,
          employeeCode: row.employeeCode,
          pending: 0,
          inProgress: 0,
          onHold: 0,
          completed: 0,
          total: 0,
        };
        employeeSummaryMap.set(row.employeeId, entry);
      }
      entry.total += 1;
      if (row.status === JobWorkTaskStatus.PENDING) entry.pending += 1;
      else if (row.status === JobWorkTaskStatus.IN_PROGRESS) entry.inProgress += 1;
      else if (row.status === JobWorkTaskStatus.ON_HOLD) entry.onHold += 1;
      else if (row.status === JobWorkTaskStatus.COMPLETED) entry.completed += 1;
    }

    const byStatusMap = new Map<string, number>();
    for (const row of rows) {
      byStatusMap.set(row.status, (byStatusMap.get(row.status) ?? 0) + 1);
    }

    return {
      summary: {
        totalAssignments: rows.length,
        byStatus: Object.values(JobWorkTaskStatus).map((status) => ({
          status,
          count: byStatusMap.get(status) ?? 0,
        })),
        byEmployee: Array.from(employeeSummaryMap.values()),
      },
      rows,
    };
  }

  async expensesReport(query: ExpenseReportQueryDto) {
    const qb = this.expenseRepo
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.employee', 'employee')
      .leftJoinAndSelect('e.job', 'job')
      .where('e.deleted_at IS NULL')
      .orderBy('e.expense_date', 'DESC')
      .addOrderBy('e.id', 'DESC');

    if (query.status) qb.andWhere('e.status = :status', { status: query.status });
    if (query.employeeId) {
      qb.andWhere('e.employee_id = :employeeId', {
        employeeId: query.employeeId,
      });
    }
    if (query.category) {
      qb.andWhere('e.category = :category', {
        category: query.category.trim().toUpperCase().replace(/\s+/g, '_'),
      });
    }
    if (query.from) {
      qb.andWhere('e.expense_date >= :from', { from: query.from });
    }
    if (query.to) {
      qb.andWhere('e.expense_date <= :to', { to: query.to });
    }

    const expenses = await qb.getMany();

    const rows = expenses.map((e) => ({
      id: e.id,
      title: e.title,
      expenseDate: e.expenseDate,
      category: e.category,
      expenseAmount: this.toNumber(e.expenseAmount),
      restAmount: this.toNumber(e.restAmount),
      status: e.status,
      employeeId: e.employeeId,
      employeeName: e.employee?.name ?? null,
      employeeCode: e.employee?.employeeCode ?? null,
      jobId: e.jobId ?? null,
      jobNumber: e.job?.jobNumber ?? null,
      remarks: e.remarks ?? null,
    }));

    const byStatusMap = new Map<string, { count: number; amount: number }>();
    const byCategoryMap = new Map<string, { count: number; amount: number }>();
    let totalAmount = 0;

    for (const row of rows) {
      totalAmount += row.expenseAmount;

      const statusEntry = byStatusMap.get(row.status) ?? {
        count: 0,
        amount: 0,
      };
      statusEntry.count += 1;
      statusEntry.amount += row.expenseAmount;
      byStatusMap.set(row.status, statusEntry);

      const catEntry = byCategoryMap.get(row.category) ?? {
        count: 0,
        amount: 0,
      };
      catEntry.count += 1;
      catEntry.amount += row.expenseAmount;
      byCategoryMap.set(row.category, catEntry);
    }

    return {
      summary: {
        total: rows.length,
        totalAmount: Number(totalAmount.toFixed(2)),
        byStatus: Object.values(ExpenseStatus).map((status) => ({
          status,
          count: byStatusMap.get(status)?.count ?? 0,
          amount: Number((byStatusMap.get(status)?.amount ?? 0).toFixed(2)),
        })),
        byCategory: Array.from(byCategoryMap.entries()).map(
          ([category, v]) => ({
            category,
            count: v.count,
            amount: Number(v.amount.toFixed(2)),
          }),
        ),
      },
      rows,
    };
  }

  async stockReport(query: StockReportQueryDto) {
    const itemsQb = this.stockItemRepo
      .createQueryBuilder('i')
      .where('i.deleted_at IS NULL')
      .orderBy('i.name', 'ASC');

    if (query.stockItemId) {
      itemsQb.andWhere('i.id = :stockItemId', {
        stockItemId: query.stockItemId,
      });
    }

    const items = await itemsQb.getMany();
    if (!items.length) {
      return {
        summary: {
          itemCount: 0,
          totalIn: 0,
          totalUsed: 0,
          totalWastage: 0,
          totalOnHand: 0,
        },
        rows: [],
        movements: [],
      };
    }

    const ids = items.map((i) => i.id);
    const aggregates = await this.movementRepo
      .createQueryBuilder('m')
      .select('m.stock_item_id', 'stockItemId')
      .addSelect('m.type', 'type')
      .addSelect('COALESCE(SUM(m.quantity), 0)', 'total')
      .where('m.stock_item_id IN (:...ids)', { ids })
      .andWhere('m.deleted_at IS NULL')
      .groupBy('m.stock_item_id')
      .addGroupBy('m.type')
      .getRawMany<{
        stockItemId: string;
        type: StockMovementType;
        total: string;
      }>();

    const totalsMap = new Map<
      number,
      { in: number; used: number; wastage: number }
    >();
    for (const row of aggregates) {
      const id = Number(row.stockItemId);
      const entry = totalsMap.get(id) ?? { in: 0, used: 0, wastage: 0 };
      const qty = this.toNumber(row.total);
      if (row.type === StockMovementType.IN) entry.in += qty;
      else if (row.type === StockMovementType.JOB_USE) entry.used += qty;
      else if (row.type === StockMovementType.WASTAGE) entry.wastage += qty;
      totalsMap.set(id, entry);
    }

    const rows = items.map((item) => {
      const t = totalsMap.get(item.id) ?? { in: 0, used: 0, wastage: 0 };
      const onHand = Number((t.in - t.used - t.wastage).toFixed(2));
      return {
        id: item.id,
        name: item.name,
        code: item.code,
        unit: item.unit,
        isActive: item.isActive,
        totalIn: Number(t.in.toFixed(2)),
        totalUsed: Number(t.used.toFixed(2)),
        totalWastage: Number(t.wastage.toFixed(2)),
        onHand,
      };
    });

    let movements: Array<{
      id: number;
      stockItemId: number;
      itemName: string | null;
      type: StockMovementType;
      quantity: number;
      jobNumber: string | null;
      movedAt: string;
      remarks: string | null;
    }> = [];

    if (query.stockItemId) {
      const movementRows = await this.movementRepo
        .createQueryBuilder('m')
        .leftJoinAndSelect('m.stockItem', 'stockItem')
        .leftJoinAndSelect('m.job', 'job')
        .where('m.stock_item_id = :stockItemId', {
          stockItemId: query.stockItemId,
        })
        .andWhere('m.deleted_at IS NULL')
        .orderBy('m.moved_at', 'DESC')
        .addOrderBy('m.id', 'DESC')
        .take(100)
        .getMany();

      movements = movementRows.map((m) => ({
        id: m.id,
        stockItemId: m.stockItemId,
        itemName: m.stockItem?.name ?? null,
        type: m.type,
        quantity: this.toNumber(m.quantity),
        jobNumber: m.job?.jobNumber ?? null,
        movedAt: m.movedAt,
        remarks: m.remarks ?? null,
      }));
    }

    const summary = rows.reduce(
      (acc, row) => {
        acc.totalIn += row.totalIn;
        acc.totalUsed += row.totalUsed;
        acc.totalWastage += row.totalWastage;
        acc.totalOnHand += row.onHand;
        return acc;
      },
      {
        itemCount: rows.length,
        totalIn: 0,
        totalUsed: 0,
        totalWastage: 0,
        totalOnHand: 0,
      },
    );

    return {
      summary: {
        itemCount: summary.itemCount,
        totalIn: Number(summary.totalIn.toFixed(2)),
        totalUsed: Number(summary.totalUsed.toFixed(2)),
        totalWastage: Number(summary.totalWastage.toFixed(2)),
        totalOnHand: Number(summary.totalOnHand.toFixed(2)),
      },
      rows,
      movements,
    };
  }
}
