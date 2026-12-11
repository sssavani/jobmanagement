'use client';

import { Form, Button } from 'react-bootstrap';

export function SearchField({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search…',
  buttonLabel = 'Search',
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  buttonLabel?: string;
}) {
  return (
    <Form autoComplete="off"
      className="d-flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <Form.Control
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <Button type="submit" className="flex-shrink-0">
        <i className="bi bi-search me-1" />
        {buttonLabel}
      </Button>
    </Form>
  );
}
