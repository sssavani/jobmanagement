import { api } from '@/lib/api';
import type { JobAttachment } from '@/types';

export async function fetchJobAttachments(jobId: number, taskId?: number) {
  const { data } = await api.get<JobAttachment[]>(
    `/jobs/${jobId}/attachments`,
    {
      params: taskId != null ? { taskId } : undefined,
    },
  );
  return data;
}

export async function uploadJobAttachment(
  jobId: number,
  file: File,
  jobWorkTaskId?: number,
) {
  const form = new FormData();
  form.append('file', file);
  if (jobWorkTaskId != null) {
    form.append('jobWorkTaskId', String(jobWorkTaskId));
  }
  const { data } = await api.post(`/jobs/${jobId}/attachments`, form, {
    transformRequest: (payload, headers) => {
      if (headers && typeof headers === 'object') {
        delete (headers as Record<string, unknown>)['Content-Type'];
      }
      return payload;
    },
  });
  return data;
}

export async function downloadJobAttachment(
  jobId: number,
  attachmentId: number,
  fileName: string,
) {
  const { data } = await api.get<Blob>(
    `/jobs/${jobId}/attachments/${attachmentId}/download`,
    { responseType: 'blob' },
  );
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
