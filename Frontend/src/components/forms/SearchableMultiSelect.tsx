'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Badge, Form } from 'react-bootstrap';

export type SearchableMultiSelectOption = {
  value: number;
  label: string;
  searchText?: string;
  disabled?: boolean;
};

type SearchableMultiSelectProps = {
  options: SearchableMultiSelectOption[];
  value: number[];
  onChange: (next: number[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  isInvalid?: boolean;
  lockedValues?: number[];
  emptyMessage?: string;
};

export function SearchableMultiSelect({
  options,
  value,
  onChange,
  placeholder = 'Select…',
  searchPlaceholder = 'Search…',
  disabled = false,
  isInvalid = false,
  lockedValues = [],
  emptyMessage = 'No options found',
}: SearchableMultiSelectProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const lockedSet = useMemo(() => new Set(lockedValues), [lockedValues]);
  const selectedSet = useMemo(() => new Set(value), [value]);

  const selectedOptions = useMemo(
    () => options.filter((o) => selectedSet.has(o.value)),
    [options, selectedSet],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => {
      const hay = `${o.label} ${o.searchText ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const toggle = (optionValue: number) => {
    if (lockedSet.has(optionValue)) return;
    if (selectedSet.has(optionValue)) {
      onChange(value.filter((id) => id !== optionValue));
    } else {
      onChange([...value, optionValue]);
    }
  };

  const remove = (optionValue: number) => {
    if (lockedSet.has(optionValue) || disabled) return;
    onChange(value.filter((id) => id !== optionValue));
  };

  return (
    <div
      ref={rootRef}
      className={`searchable-multi-select ${isInvalid ? 'is-invalid' : ''}`}
    >
      <button
        type="button"
        className={`form-select text-start searchable-multi-select__trigger ${
          isInvalid ? 'is-invalid' : ''
        }`}
        disabled={disabled}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
      >
        {selectedOptions.length === 0 ? (
          <span className="text-muted">{placeholder}</span>
        ) : (
          <span>
            {selectedOptions.length} selected
            <span className="text-muted ms-1">
              · {selectedOptions
                .slice(0, 2)
                .map((o) => o.label)
                .join(', ')}
              {selectedOptions.length > 2
                ? ` +${selectedOptions.length - 2} more`
                : ''}
            </span>
          </span>
        )}
      </button>

      {selectedOptions.length > 0 ? (
        <div className="d-flex flex-wrap gap-1 mt-2">
          {selectedOptions.map((option) => {
            const locked = lockedSet.has(option.value);
            return (
              <Badge
                key={option.value}
                bg={locked ? 'secondary' : 'primary'}
                className="searchable-multi-select__chip d-inline-flex align-items-center gap-1"
                pill
              >
                <span>{option.label}</span>
                {!locked && !disabled ? (
                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    style={{ fontSize: '0.55rem' }}
                    aria-label={`Remove ${option.label}`}
                    onClick={() => remove(option.value)}
                  />
                ) : null}
              </Badge>
            );
          })}
        </div>
      ) : null}

      {open ? (
        <div className="searchable-multi-select__dropdown border rounded shadow-sm bg-white">
          <div className="p-2 border-bottom">
            <Form.Control
              size="sm"
              autoFocus
              value={query}
              placeholder={searchPlaceholder}
              onChange={(e) => setQuery(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          <div id={listId} className="searchable-multi-select__list" role="listbox">
            {filtered.length === 0 ? (
              <div className="text-muted small px-3 py-2">{emptyMessage}</div>
            ) : (
              filtered.map((option) => {
                const checked = selectedSet.has(option.value);
                const locked = lockedSet.has(option.value) || !!option.disabled;
                return (
                  <label
                    key={option.value}
                    className={`searchable-multi-select__option ${
                      checked ? 'is-selected' : ''
                    } ${locked ? 'is-locked' : ''}`}
                  >
                    <Form.Check
                      type="checkbox"
                      checked={checked}
                      disabled={locked}
                      onChange={() => toggle(option.value)}
                      label={option.label}
                    />
                  </label>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
