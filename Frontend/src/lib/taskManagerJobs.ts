import type { Job, JobWorkTask } from '@/types';
import { JobWorkTaskStatus } from '@/types';

export type TaskManagerJobRow = {
  jobId: number;
  job?: Job | null;
  tasks: JobWorkTask[];
  workTypeCount: number;
  openCount: number;
  completedCount: number;
};

export function groupTasksByJob(tasks: JobWorkTask[]): TaskManagerJobRow[] {
  const map = new Map<number, TaskManagerJobRow>();

  for (const task of tasks) {
    const jobId = task.jobId;
    let row = map.get(jobId);
    if (!row) {
      row = {
        jobId,
        job: task.job ?? null,
        tasks: [],
        workTypeCount: 0,
        openCount: 0,
        completedCount: 0,
      };
      map.set(jobId, row);
    }
    row.tasks.push(task);
    if (task.job) row.job = task.job;
  }

  for (const row of map.values()) {
    row.workTypeCount = row.tasks.length;
    row.completedCount = row.tasks.filter(
      (t) => (t.myStatus ?? t.status) === JobWorkTaskStatus.COMPLETED,
    ).length;
    row.openCount = row.workTypeCount - row.completedCount;
  }

  return [...map.values()].sort((a, b) => {
    const aNum = a.job?.jobNumber ?? String(a.jobId);
    const bNum = b.job?.jobNumber ?? String(b.jobId);
    return bNum.localeCompare(aNum, undefined, { numeric: true });
  });
}
