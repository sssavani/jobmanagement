'use client';

import { Form, InputGroup, Button } from 'react-bootstrap';

export function SearchField({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search…',
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  placeholder?: string;
}) {
  return (
    <Form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <InputGroup>
        <Form.Control
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <Button type="submit" variant="outline-secondary">
          <i className="bi bi-search" />
        </Button>
      </InputGroup>
    </Form>
  );
}