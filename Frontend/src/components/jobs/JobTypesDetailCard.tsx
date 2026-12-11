'use client';

import { Card } from 'react-bootstrap';
import type { Job } from '@/types';

type JobTypesDetailCardProps = {
  job?: Job | null;
  className?: string;
};

export function JobTypesDetailCard({
  job,
  className = 'mb-4',
}: JobTypesDetailCardProps) {
  if (!job) return null;

  const entries =
    job.jobTypes?.length
      ? job.jobTypes
      : job.jobType
        ? [
            {
              id: job.jobType.id,
              name: job.jobType.name,
              sequence: 0,
              options: job.jobType.options,
              optionValues: job.optionValues,
            },
          ]
        : [];

  if (!entries.length) return null;

  return (
    <Card className={`border-0 shadow-sm ${className}`.trim()}>
      <Card.Header className="bg-white fw-semibold">
        Job Type{entries.length > 1 ? 's' : ''}
      </Card.Header>
      <Card.Body className="d-flex flex-column gap-3">
        {entries.map((jt, entryIndex) => {
          const saved = new Map(
            (jt.optionValues ?? []).map((o) => [
              o.jobTypeOptionId ?? o.id,
              o,
            ]),
          );
          const catalog = [...(jt.options ?? [])].sort(
            (a, b) => a.sequence - b.sequence || a.id - b.id,
          );
          const options =
            catalog.length > 0
              ? catalog.map((opt) => {
                  const match = saved.get(opt.id);
                  return {
                    id: opt.id,
                    label: opt.label,
                    value: match?.value ?? '',
                  };
                })
              : [...(jt.optionValues ?? [])]
                  .sort((a, b) => a.sequence - b.sequence || a.id - b.id)
                  .map((o) => ({
                    id: o.id,
                    label: o.label,
                    value: o.value,
                  }));

          return (
            <div
              key={`${jt.id}-${entryIndex}`}
              className="job-type-options-section"
            >
              <div className="job-type-options-section__title">{jt.name}</div>
              {options.length > 0 ? (
                <div className="job-type-options-list">
                  {options.map((option) => (
                    <div key={option.id} className="job-type-options-list__row">
                      <span className="job-type-option-label">{option.label}</span>
                      <span className="job-type-options-list__sep">:</span>
                      <span className="job-type-options-list__value">
                        {option.value?.trim() ? option.value : '—'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-muted small">No options</div>
              )}
            </div>
          );
        })}
      </Card.Body>
    </Card>
  );
}

export function formatJobTypeNames(job?: Job | null): string {
  if (!job) return '—';
  if (job.jobTypes?.length) {
    return job.jobTypes.map((jt) => jt.name).filter(Boolean).join(', ') || '—';
  }
  return job.jobType?.name ?? '—';
}
