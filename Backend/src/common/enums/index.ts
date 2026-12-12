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

export enum NotificationType {
  ASSIGNMENT = 'ASSIGNMENT',
  STATUS_CHANGE = 'STATUS_CHANGE',
  REASSIGNMENT = 'REASSIGNMENT',
  JOB_UPDATE = 'JOB_UPDATE',
  SYSTEM = 'SYSTEM',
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

export enum AuthUserType {
  ADMIN = 'ADMIN',
  EMPLOYEE = 'EMPLOYEE',
  TASK_MANAGER = 'TASK_MANAGER',
  CUSTOMER = 'CUSTOMER',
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
