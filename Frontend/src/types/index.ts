export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  ADMIN = 'ADMIN',
  EMPLOYEE = 'EMPLOYEE',
  TASK_MANAGER = 'TASK_MANAGER',
  CUSTOMER = 'CUSTOMER',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export enum AuthUserType {
  ADMIN = 'ADMIN',
  EMPLOYEE = 'EMPLOYEE',
  TASK_MANAGER = 'TASK_MANAGER',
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

export enum ExpenseStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  SETTLED = 'SETTLED',
}

export enum CashReturnStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  REJECTED = 'REJECTED',
}

export enum CashReconciliationStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
}

export enum StockMovementType {
  IN = 'IN',
  JOB_USE = 'JOB_USE',
  WASTAGE = 'WASTAGE',
}

export enum SalaryType {
  DAILY = 'DAILY',
  MONTHLY = 'MONTHLY',
}

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
}

export enum AttendanceStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
  HALF_DAY_ABSENT = 'HALF_DAY_ABSENT',
}

export enum SalaryPaymentMethod {
  CASH = 'CASH',
  BANK_TRANSFER = 'BANK_TRANSFER',
  UPI = 'UPI',
  CHEQUE = 'CHEQUE',
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  username: string;
  userType: AuthUserType;
  role: UserRole;
  departmentId?: number | null;
  permissions?: string[];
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

export interface Department {
  id: number;
  name: string;
  description?: string | null;
  status: UserStatus;
  createdAt?: string;
}

export interface PermissionAction {
  key: string;
  label: string;
}

export interface PermissionSubmenu {
  key: string;
  label: string;
  actions: PermissionAction[];
}

export interface PermissionModule {
  key: string;
  label: string;
  actions?: PermissionAction[];
  submenus?: PermissionSubmenu[];
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  mobile: string;
  username: string;
  roleId: number;
  role?: Role;
  departmentId?: number | null;
  department?: Department | null;
  status: UserStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface TaskManager {
  id: number;
  name: string;
  username: string;
  mobile: string;
  status: UserStatus;
  assignmentCount?: number;
  incompleteTaskCount?: number;
  canDelete?: boolean;
  createdAt?: string;
}

export interface Employee {
  id: number;
  employeeCode: string;
  name: string;
  mobile: string;
  gender?: Gender;
  photoPath?: string | null;
  joiningDate?: string | null;
  username?: string;
  status: UserStatus;
  salaryType?: SalaryType;
  salaryAmount?: number;
  assignmentCount?: number;
  incompleteTaskCount?: number;
  canDelete?: boolean;
  createdAt?: string;
}

export interface Attendance {
  id: number;
  employeeId: number;
  employee?: Employee;
  date: string;
  status: AttendanceStatus;
  remarks?: string | null;
  markedByAdminId?: number | null;
  createdAt?: string;
}

export interface SalaryPayment {
  id: number;
  employeeId: number;
  employee?: Employee;
  year: number;
  month: number;
  amount: number;
  paymentMethod: SalaryPaymentMethod;
  paymentDate: string;
  notes?: string | null;
  createdByAdminId?: number | null;
  createdAt?: string;
}

export interface SalaryAdvance {
  id: number;
  employeeId: number;
  employee?: Employee;
  amount: number;
  description: string;
  advanceDate: string;
  createdByAdminId?: number | null;
  createdAt?: string;
}

export interface Overtime {
  id: number;
  employeeId: number;
  employee?: Employee;
  overtimeDate: string;
  hours: number;
  ratePerHour: number;
  amount: number;
  notes?: string | null;
  createdByAdminId?: number | null;
  createdAt?: string;
}

export interface OvertimeListResponse {
  summary: { count: number; totalHours: number; totalAmount: number };
  rows: Overtime[];
}

export interface MonthlySalaryReportRow {
  employeeId: number;
  employeeName: string;
  employeeCode: string;
  salaryType: SalaryType;
  salaryAmount: number;
  presentDays: number;
  absentDays: number;
  payable: number;
  paid: number;
  advance: number;
  overtimeHours?: number;
  overtimeAmount?: number;
  balance: number;
}

export interface MonthlySalaryReportResponse {
  year: number;
  month: number;
  summary: {
    employeeCount: number;
    totalPayable: number;
    totalPaid: number;
    totalAdvance: number;
    totalOvertime?: number;
    totalBalance: number;
    totalPresentDays: number;
    totalAbsentDays: number;
  };
  rows: MonthlySalaryReportRow[];
}

export interface Customer {
  id: number;
  customerCode?: string;
  customerName: string;
  companyName?: string | null;
  email?: string | null;
  billingAddress?: string | null;
  shippingAddress?: string | null;
  gstNumber?: string | null;
  username?: string | null;
  status: UserStatus;
  jobCount?: number;
  canDelete?: boolean;
}

export interface JobWorkType {
  id: number;
  name: string;
  code: string;
  sequence: number;
  description?: string | null;
  isActive: boolean;
  attachmentEnabled?: boolean;
  usageCount?: number;
  canDelete?: boolean;
}

export interface TaskAssignee {
  assignmentId: number;
  employeeId?: number;
  employee?: Employee | null;
  taskManagerId?: number;
  taskManager?: TaskManager | null;
  status: JobWorkTaskStatus;
  startedAt?: string | null;
  completedAt?: string | null;
  remarks?: string | null;
  assignedAt?: string;
}

export interface JobWorkTask {
  id: number;
  jobId: number;
  jobWorkTypeId: number;
  sequence: number;
  assignedEmployeeId?: number | null;
  assignedEmployeeIds?: number[];
  assignedTaskManagerId?: number | null;
  assignedTaskManagerIds?: number[];
  status: JobWorkTaskStatus;
  myStatus?: JobWorkTaskStatus;
  /** Task Manager portal: true when the logged-in TM is assigned to this work type. */
  isAssignedToMe?: boolean;
  /** Task Manager portal: documents uploaded against this work type (admin or any TM). */
  workAttachments?: JobAttachment[];
  quantity?: number | null;
  startDate?: string | null;
  dueDate?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  /** Set by admin at assignment time; shown to task managers with the work type. */
  description?: string | null;
  remarks?: string | null;
  reworkRemarks?: string | null;
  job?: Job;
  jobWorkType?: JobWorkType;
  assignedEmployee?: Employee | null;
  assignedEmployees?: Employee[];
  assignedTaskManager?: TaskManager | null;
  assignedTaskManagers?: TaskManager[];
  assignees?: TaskAssignee[];
}

export interface JobAttachment {
  id: number;
  jobId?: number;
  jobWorkTaskId?: number | null;
  fileName: string;
  filePath: string;
  mimeType?: string;
  uploadedAt?: string;
  createdAt?: string;
  uploadedById?: number | null;
  uploadedByType?: string | null;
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
  createdAt?: string;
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
  totalCustomers: number;
  totalTaskManagers?: number;
  totalEmployees?: number;
  pendingJobs?: number;
  inProgressJobs?: number;
  completedJobs?: number;
  overdueJobs: number;
  workTypesByStatus?: { status: JobWorkTaskStatus; count: number }[];
  pendingWorkTypes?: number;
  inProgressWorkTypes?: number;
  completedWorkTypes?: number;
  employeeWisePending?: { employeeId: number; pending: number }[];
  jobWiseProgress: {
    jobId: number;
    jobNumber: string;
    title: string;
    customerName?: string | null;
    companyName?: string | null;
    status?: JobStatus;
    progress: number;
  }[];
}

export interface EmployeeDashboardStats {
  workByStatus: { status: JobWorkTaskStatus; count: number }[];
}

export interface TaskManagerDashboardStats {
  workByStatus: { status: JobWorkTaskStatus; count: number }[];
}

export interface ExpenseCategoryMaster {
  id: number;
  name: string;
  code: string;
  sequence: number;
  description?: string | null;
  isActive: boolean;
  usageCount?: number;
  canDelete?: boolean;
}

export interface Expense {
  id: number;
  title: string;
  expenseDate: string;
  summary?: string | null;
  category: string;
  expenseAmount: number;
  restAmount: number;
  status: ExpenseStatus;
  employeeId: number;
  employee?: Employee;
  jobId?: number | null;
  job?: Job | null;
  createdByAdminId?: number | null;
  remarks?: string | null;
  reviewedByAdminId?: number | null;
  reviewedAt?: string | null;
  billFileName?: string | null;
  billFilePath?: string | null;
  billMimeType?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CashCredit {
  id: number;
  employeeId: number;
  employee?: Employee;
  amount: number;
  creditDate: string;
  notes?: string | null;
  createdByAdminId?: number | null;
  createdAt?: string;
}

export interface CashReturn {
  id: number;
  employeeId: number;
  employee?: Employee;
  amount: number;
  returnDate: string;
  notes?: string | null;
  status: CashReturnStatus;
  remarks?: string | null;
  confirmedByAdminId?: number | null;
  confirmedAt?: string | null;
  createdAt?: string;
}

export interface EmployeeBalance {
  employeeId: number;
  employee?: Employee | null;
  totalCredits: number;
  totalExpenses: number;
  totalReturns: number;
  pendingReturns: number;
  availableBalance: number;
}

export interface CashReconciliation {
  id: number;
  employeeId: number;
  employee?: Employee;
  totalCredits: number;
  totalExpenses: number;
  totalReturns: number;
  availableBalance: number;
  notes?: string | null;
  status: CashReconciliationStatus;
  verifiedByAdminId?: number | null;
  verifiedAt?: string | null;
  createdAt?: string;
}

export interface StockItem {
  id: number;
  name: string;
  code: string;
  unit: string;
  description?: string | null;
  isActive: boolean;
  onHand?: number;
  movementCount?: number;
  canDelete?: boolean;
}

export interface StockMovement {
  id: number;
  stockItemId: number;
  stockItem?: StockItem;
  type: StockMovementType;
  quantity: number;
  jobId?: number | null;
  job?: Job | null;
  remarks?: string | null;
  movedAt: string;
  createdByAdminId?: number | null;
  createdAt?: string;
}

export interface JobStock {
  jobId: number;
  uses: StockMovement[];
  wastage: StockMovement[];
}

export interface CustomerWorkTypeRemarkRow {
  taskId: number;
  jobId: number;
  jobNumber: string;
  jobTitle: string;
  workType: string;
  remark: string;
}

export interface CustomerDashboardStats {
  totalJobs: number;
  jobsByStatus: { status: JobStatus; count: number }[];
  totalWorkTasks: number;
  workByStatus: { status: JobWorkTaskStatus; count: number }[];
  workTypeRemarks?: CustomerWorkTypeRemarkRow[];
}

export interface JobReportRow {
  id: number;
  jobNumber: string;
  title: string;
  customerId: number;
  customerName?: string | null;
  companyName?: string | null;
  status: JobStatus;
  priority: JobPriority;
  dueDate?: string | null;
  startDate?: string | null;
  progress: number;
  overdue: boolean;
  createdAt?: string;
}

export interface JobReportResponse {
  summary: {
    total: number;
    overdue: number;
    byStatus: { status: JobStatus; count: number }[];
  };
  rows: JobReportRow[];
}

export interface TaskManagerReportRow {
  assignmentId: number;
  taskManagerId: number;
  taskManagerName?: string | null;
  taskManagerUsername?: string | null;
  jobId?: number | null;
  jobNumber?: string | null;
  jobTitle?: string | null;
  workType?: string | null;
  status: JobWorkTaskStatus;
  assignedAt?: string;
  startedAt?: string | null;
  completedAt?: string | null;
  remarks?: string | null;
}

export interface TaskManagerReportResponse {
  summary: {
    totalAssignments: number;
    byStatus: { status: JobWorkTaskStatus; count: number }[];
    byTaskManager: {
      taskManagerId: number;
      taskManagerName?: string | null;
      taskManagerUsername?: string | null;
      pending: number;
      inProgress: number;
      onHold: number;
      completed: number;
      total: number;
    }[];
  };
  rows: TaskManagerReportRow[];
}

export interface StockReportRow {
  id: number;
  name: string;
  code: string;
  unit: string;
  isActive: boolean;
  totalIn: number;
  totalUsed: number;
  totalWastage: number;
  onHand: number;
}

export interface StockReportMovementRow {
  id: number;
  stockItemId: number;
  itemName?: string | null;
  type: StockMovementType;
  quantity: number;
  jobNumber?: string | null;
  movedAt: string;
  remarks?: string | null;
}

export interface StockReportResponse {
  summary: {
    itemCount: number;
    totalIn: number;
    totalUsed: number;
    totalWastage: number;
    totalOnHand: number;
  };
  rows: StockReportRow[];
  movements: StockReportMovementRow[];
}