import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/require-permission.decorator.js';
import { AuthUserType, UserRole } from '../enums/index.js';
import type { AuthUserPayload } from '../../modules/auth/interfaces/auth-user.interface.js';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required?.length) return true;

    const { user } = context
      .switchToHttp()
      .getRequest<{ user: AuthUserPayload }>();

    if (!user) {
      throw new ForbiddenException('Insufficient permissions');
    }

    // Portal users (employee / task manager / customer) use RolesGuard only
    if (user.userType !== AuthUserType.ADMIN) {
      return true;
    }

    if (user.role === UserRole.SUPER_ADMIN) {
      return true;
    }

    const permissions = user.permissions ?? [];
    if (permissions.includes('*')) {
      return true;
    }

    const ok = required.some((key) => permissions.includes(key));
    if (!ok) {
      throw new ForbiddenException('Insufficient permissions');
    }
    return true;
  }
}
