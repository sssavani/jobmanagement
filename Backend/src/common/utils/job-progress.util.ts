import { JobWorkTaskStatus } from '../enums/index.js';

export interface ProgressInput {
  status: JobWorkTaskStatus;
}

export function calculateJobProgress(tasks: ProgressInput[]): number {
  if (!tasks.length) return 0;
  const completed = tasks.filter(
    (t) => t.status === JobWorkTaskStatus.COMPLETED,
  ).length;
  return Math.round((completed / tasks.length) * 100);
}