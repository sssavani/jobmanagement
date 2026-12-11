'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button, Form } from 'react-bootstrap';
import { toast } from 'react-toastify';
import {
  downloadJobAttachment,
  fetchJobAttachments,
  uploadJobAttachment,
} from '@/lib/api/attachments';
import type { JobAttachment } from '@/types';
import { getApiErrorMessage } from '@/lib/errors';

type WorkTaskAttachmentsProps = {
  jobId: number;
  taskId: number;
  canUpload?: boolean;
  compact?: boolean;
};

export function WorkTaskAttachments({
  jobId,
  taskId,
  canUpload = true,
  compact = false,
}: WorkTaskAttachmentsProps) {
  const [items, setItems] = useState<JobAttachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await fetchJobAttachments(jobId, taskId));
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [jobId, taskId]);

  useEffect(() => {
    load();
  }, [load]);

  const onFile = async (file?: File | null) => {
    if (!file) return;
    setUploading(true);
    try {
      await uploadJobAttachment(jobId, file, taskId);
      toast.success('Attachment uploaded');
      await load();
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  const onDownload = async (attachment: JobAttachment) => {
    setDownloadingId(attachment.id);
    try {
      await downloadJobAttachment(jobId, attachment.id, attachment.fileName);
    } catch (e) {
      toast.error(getApiErrorMessage(e));
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className={compact ? 'mt-2' : 'mt-3'}>
      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
        <div className="fw-semibold small">Attachments</div>
        {loading ? (
          <span className="text-muted" style={{ fontSize: '0.7rem' }}>
            Loading…
          </span>
        ) : (
          <span className="text-muted" style={{ fontSize: '0.7rem' }}>
            {items.length} file{items.length === 1 ? '' : 's'}
          </span>
        )}
      </div>

      {canUpload ? (
        <Form.Control
          type="file"
          size="sm"
          className="mb-2"
          disabled={uploading}
          onChange={(e) => {
            const input = e.target as HTMLInputElement;
            void onFile(input.files?.[0]);
            input.value = '';
          }}
        />
      ) : null}

      {items.length === 0 && !loading ? (
        <div className="text-muted small">No attachments yet</div>
      ) : (
        <ul className="list-unstyled mb-0 d-flex flex-column gap-1">
          {items.map((a) => (
            <li
              key={a.id}
              className="d-flex align-items-center justify-content-between gap-2 border rounded px-2 py-1"
            >
              <span
                className="small text-truncate"
                title={a.fileName}
                style={{ maxWidth: compact ? 120 : 220 }}
              >
                {a.fileName}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline-secondary"
                disabled={downloadingId === a.id}
                onClick={() => onDownload(a)}
              >
                {downloadingId === a.id ? '…' : 'Download'}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
