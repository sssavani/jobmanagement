import { AuthUserType, UserRole } from '../../../common/enums/index.js';

export interface AuthUserPayload {
  sub: number;
  username: string;
  email: string;
  name: string;
  userType: AuthUserType;
  role?: UserRole;
  departmentId?: number | null;
  permissions?: string[];
}
