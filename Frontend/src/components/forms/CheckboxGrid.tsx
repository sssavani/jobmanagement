'use client';

import { Button, Form } from 'react-bootstrap';

export type CheckboxGridOption = {
  value: number;
  label: string;
  disabled?: boolean;
};

type CheckboxGridProps = {
  idPrefix: string;
  options: CheckboxGridOption[];
  value: number[];
  onChange: (next: number[]) => void;
  isInvalid?: boolean;
  emptyMessage?: string;
};

/** Checkbox list laid out in 6 columns. */
export function CheckboxGrid({
  idPrefix,
  options,
  value,
  onChange,
  isInvalid = false,
  emptyMessage = 'No options available',
}: CheckboxGridProps) {
  if (!options.length) {
    return <div className="text-muted small">{emptyMessage}</div>;
  }

  const toggle = (id: number, checked: boolean) => {
    if (checked) {
      if (!value.includes(id)) onChange([...value, id]);
    } else {
      onChange(value.filter((v) => v !== id));
    }
  };

  const selectable = options.filter((o) => !o.disabled).map((o) => o.value);
  const selectableSet = new Set(selectable);
  const allSelected = selectable.every((id) => value.includes(id));
  const anySelected = value.some((id) => selectableSet.has(id));

  const selectAll = () => {
    const next = new Set(value);
    selectable.forEach((id) => next.add(id));
    onChange([...next]);
  };

  // Disabled (locked) options are kept as-is.
  const removeAll = () => onChange(value.filter((id) => !selectableSet.has(id)));

  return (
    <div className={`border rounded p-3 ${isInvalid ? 'border-danger' : ''}`}>
      <div className="d-flex gap-2 mb-3">
        <Button
          size="sm"
          variant="outline-primary"
          type="button"
          onClick={selectAll}
          disabled={!selectable.length || allSelected}
        >
          Select All
        </Button>
        <Button
          size="sm"
          variant="outline-danger"
          type="button"
          onClick={removeAll}
          disabled={!anySelected}
        >
          Remove All
        </Button>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(6, minmax(0, 1fr))',
          gap: '0.5rem 1rem',
        }}
      >
        {options.map((opt) => (
          <Form.Check
            key={opt.value}
            type="checkbox"
            id={`${idPrefix}-${opt.value}`}
            label={opt.label}
            checked={value.includes(opt.value)}
            disabled={opt.disabled}
            onChange={(e) => toggle(opt.value, e.target.checked)}
          />
        ))}
      </div>
    </div>
  );
}
