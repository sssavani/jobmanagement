import { api } from '@/lib/api';

export async function uploadJobAttachment(jobId: number, file: File) {
  const form = new FormData();
  form.append('file', file);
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