'use client';

import { Dropdown } from 'react-bootstrap';
import { useTheme } from '@/contexts/ThemeContext';

export function ThemeSwitcher() {
  const { theme, themes, setTheme } = useTheme();
  const current = themes.find((item) => item.id === theme) ?? themes[0];

  return (
    <Dropdown align="end">
      <Dropdown.Toggle
        variant="outline-secondary"
        size="sm"
        id="theme-switcher"
        className="theme-switcher-toggle d-flex align-items-center"
        aria-label="Change theme"
        title="Change theme"
      >
        <i className={`bi ${current.icon}`} />
        <span className="d-none d-md-inline ms-1">{current.label}</span>
      </Dropdown.Toggle>
      <Dropdown.Menu>
        {themes.map((item) => (
          <Dropdown.Item
            key={item.id}
            active={item.id === theme}
            onClick={() => setTheme(item.id)}
          >
            <i className={`bi ${item.icon} me-2`} />
            {item.label}
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown>
  );
}
