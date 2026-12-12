export type PermissionAction = {
  key: string;
  label: string;
};

export type PermissionSubmenu = {
  key: string;
  label: string;
  actions: PermissionAction[];
};

export type PermissionModule = {
  key: string;
  label: string;
  actions?: PermissionAction[];
  submenus?: PermissionSubmenu[];
};

const CRUD: PermissionAction[] = [
  { key: 'view', label: 'View' },
  { key: 'add', label: 'Add' },
  { key: 'update', label: 'Update' },
  { key: 'delete', label: 'Delete' },
];

export const PERMISSION_CATALOG: PermissionModule[] = [
  {
    key: 'customer',
    label: 'Customer',
    actions: [
      ...CRUD,
      { key: 'reset_pwd', label: 'Reset password' },
      { key: 'deactivate', label: 'Deactivate' },
    ],
  },
  {
    key: 'job',
    label: 'Job',
    actions: [...CRUD],
  },
  {
    key: 'employee',
    label: 'Employee',
    actions: [
      ...CRUD,
      { key: 'deactivate', label: 'Deactivate' },
    ],
  },
  {
    key: 'task_manager',
    label: 'Task Manager',
    actions: [
      ...CRUD,
      { key: 'deactivate', label: 'Deactivate' },
      { key: 'reset_pwd', label: 'Reset password' },
    ],
  },
  {
    key: 'assignment',
    label: 'Assignment',
    actions: [
      { key: 'view', label: 'View' },
      { key: 'assign', label: 'Assign' },
    ],
  },
  {
    key: 'salary',
    label: 'Salary',
    submenus: [
      {
        key: 'attendance',
        label: 'Attendance',
        actions: [
          { key: 'view', label: 'View' },
          { key: 'mark_present', label: 'Mark present' },
          { key: 'mark_absent', label: 'Mark absent' },
        ],
      },
      {
        key: 'advance',
        label: 'Advance',
        actions: [...CRUD],
      },
      {
        key: 'overtime',
        label: 'Overtime',
        actions: [
          { key: 'view', label: 'View hours & payment' },
          { key: 'add', label: 'Add overtime' },
          { key: 'delete', label: 'Delete' },
        ],
      },
      {
        key: 'monthly_report',
        label: 'Monthly report',
        actions: [{ key: 'view', label: 'View' }],
      },
      {
        key: 'payments',
        label: 'Payments',
        actions: [...CRUD],
      },
    ],
  },
  {
    key: 'stock',
    label: 'Stock',
    submenus: [
      {
        key: 'items',
        label: 'Stock Items',
        actions: [...CRUD],
      },
      {
        key: 'entries',
        label: 'Stock Entry',
        actions: [...CRUD],
      },
      {
        key: 'wastage',
        label: 'Wastage',
        actions: [...CRUD],
      },
    ],
  },
  {
    key: 'work_type',
    label: 'Work Type',
    actions: [...CRUD],
  },
  {
    key: 'reports',
    label: 'Reports',
    submenus: [
      {
        key: 'job',
        label: 'Job',
        actions: [{ key: 'view', label: 'View' }],
      },
      {
        key: 'task_manager',
        label: 'Task Manager',
        actions: [{ key: 'view', label: 'View' }],
      },
      {
        key: 'stock',
        label: 'Stock',
        actions: [{ key: 'view', label: 'View' }],
      },
    ],
  },
  {
    key: 'admin_users',
    label: 'Admin Users',
    actions: [
      ...CRUD,
      { key: 'reset_pwd', label: 'Reset password' },
      { key: 'deactivate', label: 'Deactivate' },
    ],
  },
  {
    key: 'access',
    label: 'Access Management',
    submenus: [
      {
        key: 'departments',
        label: 'Departments',
        actions: [
          ...CRUD,
          { key: 'manage_privileges', label: 'Manage privileges' },
        ],
      },
    ],
  },
];

/** Flatten catalog into full permission keys like `customer.view`. */
export function allPermissionKeys(): string[] {
  const keys: string[] = [];
  for (const mod of PERMISSION_CATALOG) {
    if (mod.actions) {
      for (const action of mod.actions) {
        keys.push(`${mod.key}.${action.key}`);
      }
    }
    if (mod.submenus) {
      for (const sub of mod.submenus) {
        for (const action of sub.actions) {
          keys.push(`${mod.key}.${sub.key}.${action.key}`);
        }
      }
    }
  }
  return keys;
}

export function isValidPermissionKey(key: string): boolean {
  return allPermissionKeys().includes(key);
}
