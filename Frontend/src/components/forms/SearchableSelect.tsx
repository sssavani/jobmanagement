'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Form } from 'react-bootstrap';

export type SearchableSelectOption = {
  value: number;
  label: string;
  searchText?: string;
  disabled?: boolean;
};

type SearchableSelectProps = {
  options: SearchableSelectOption[];
  value: number;
  onChange: (next: number) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  isInvalid?: boolean;
  emptyMessage?: string;
};

/** Single-select dropdown with a search box. `value` of 0 means "nothing selected". */
export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = 'Select…',
  searchPlaceholder = 'Search…',
  disabled = false,
  isInvalid = false,
  emptyMessage = 'No options found',
}: SearchableSelectProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = useMemo(
    () => options.find((o) => o.value === value),
    [options, value],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) =>
      `${o.label} ${o.searchText ?? ''}`.toLowerCase().includes(q),
    );
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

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

  const choose = (option: SearchableSelectOption) => {
    if (option.disabled) return;
    onChange(option.value);
    close();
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
        onClick={() => (open ? close() : setOpen(true))}
      >
        {selected ? (
          <span>{selected.label}</span>
        ) : (
          <span className="text-muted">{placeholder}</span>
        )}
      </button>

      {open ? (
        <div className="searchable-multi-select__dropdown border rounded shadow-sm bg-white">
          <div className="p-2 border-bottom">
            <Form.Control
              size="sm"
              autoFocus
              value={query}
              placeholder={searchPlaceholder}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  const first = filtered.find((o) => !o.disabled);
                  if (first) choose(first);
                }
              }}
            />
          </div>
          <div id={listId} className="searchable-multi-select__list" role="listbox">
            {filtered.length === 0 ? (
              <div className="text-muted small px-3 py-2">{emptyMessage}</div>
            ) : (
              filtered.map((option) => (
                <div
                  key={option.value}
                  role="option"
                  aria-selected={option.value === value}
                  className={`searchable-multi-select__option ${
                    option.value === value ? 'is-selected' : ''
                  } ${option.disabled ? 'is-locked' : ''}`}
                  style={{ cursor: option.disabled ? 'not-allowed' : 'pointer' }}
                  onClick={() => choose(option)}
                >
                  {option.label}
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
