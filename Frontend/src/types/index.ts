export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  EMPLOYEE = 'EMPLOYEE',
  CUSTOMER = 'CUSTOMER',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export enum AuthUserType {
  ADMIN = 'ADMIN',
  EMPLOYEE = 'EMPLOYEE',
  CUSTOMER = 'CUSTOMER',
}

export enum JobPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export enum JobStatus {
  DRAFT = 'DRAFT',
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  ON_HOLD = 'ON_HOLD',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum JobWorkTaskStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  ON_HOLD = 'ON_HOLD',
  COMPLETED = 'COMPLETED',
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  username: string;
  userType: AuthUserType;
  role: UserRole;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface Role {
  id: number;
  name: UserRole;
  description?: string | null;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  mobile: string;
  username: string;
  roleId: number;
  role?: Role;
  status: UserStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface Employee {
  id: number;
  employeeCode: string;
  name: string;
  email: string;
  mobile: string;
  department?: string | null;
  designation?: string | null;
  username: string;
  status: UserStatus;
  assignmentCount?: number;
  incompleteTaskCount?: number;
  canDelete?: boolean;
  createdAt?: string;
}

export interface Customer {
  id: number;
  customerCode?: string;
  customerName: string;
  companyName?: string | null;
  contactPerson?: string | null;
  mobile: string;
  email?: string | null;
  billingAddress?: string | null;
  shippingAddress?: string | null;
  gstNumber?: string | null;
  username?: string | null;
  status: UserStatus;
}

export interface JobWorkType {
  id: number;
  name: string;
  code: string;
  sequence: number;
  description?: string | null;
  isActive: boolean;
  usageCount?: number;
  canDelete?: boolean;
}

export interface JobWorkTask {
  id: number;
  jobId: number;
  jobWorkTypeId: number;
  sequence: number;
  assignedEmployeeId?: number | null;
  status: JobWorkTaskStatus;
  quantity?: number | null;
  startDate?: string | null;
  dueDate?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  remarks?: string | null;
  job?: Job;
  jobWorkType?: JobWorkType;
  assignedEmployee?: Employee | null;
}

export interface JobAttachment {
  id: number;
  fileName: string;
  filePath: string;
  mimeType?: string;
  uploadedAt?: string;
}

export interface Job {
  id: number;
  jobNumber: string;
  customerId: number;
  customer?: Customer;
  title: string;
  description?: string | null;
  quantity: number;
  specifications?: string | null;
  priority: JobPriority;
  startDate?: string | null;
  dueDate?: string | null;
  status: JobStatus;
  progress?: number;
  assignedTaskCount?: number;
  canDelete?: boolean;
  workTasks?: JobWorkTask[];
  attachments?: JobAttachment[];
  attachmentSummary?: {
    count: number;
    attachments: JobAttachment[];
  };
}

export interface AdminDashboardStats {
  totalJobs: number;
  jobsByStatus: { status: JobStatus; count: number }[];
  totalEmployees: number;
  totalCustomers: number;
  overdueJobs: number;
  employeeWisePending: { employeeId: number; pending: number }[];
  jobWiseProgress: {
    jobId: number;
    jobNumber: string;
    title: string;
    progress: number;
  }[];
}

export interface EmployeeDashboardStats {
  workByStatus: { status: JobWorkTaskStatus; count: number }[];
}

export interface CustomerDashboardStats {
  totalJobs: number;
  jobsByStatus: { status: JobStatus; count: number }[];
  totalWorkTasks: number;
  workByStatus: { status: JobWorkTaskStatus; count: number }[];
}