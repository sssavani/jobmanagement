import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AuthUserType,
  UserRole,
  UserStatus,
} from '../../common/enums/index.js';
import { comparePassword } from '../../common/utils/password.util.js';
import { AdminUser } from '../admin-users/entities/admin-user.entity.js';
import { Customer } from '../customers/entities/customer.entity.js';
import { Employee } from '../employees/entities/employee.entity.js';
import type { AuthUserPayload } from './interfaces/auth-user.interface.js';
import { LoginDto } from './dto/login.dto.js';

export interface LoginResponseUser {
  id: number;
  name: string;
  email: string;
  username: string;
  userType: AuthUserType;
  role: UserRole;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(AdminUser)
    private readonly adminRepo: Repository<AdminUser>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(dto: LoginDto): Promise<{
    accessToken: string;
    refreshToken: string;
    user: LoginResponseUser;
  }> {
    const username = dto.username.trim();

    const admin = await this.adminRepo.findOne({
      where: { username },
      relations: { role: true },
    });
    if (admin) {
      return this.loginAdmin(admin, dto.password);
    }

    const employee = await this.employeeRepo.findOne({
      where: { username },
    });
    if (employee) {
      return this.loginEmployee(employee, dto.password);
    }

    const customer = await this.customerRepo
      .createQueryBuilder('c')
      .addSelect('c.passwordHash')
      .where('LOWER(c.username) = LOWER(:username)', { username })
      .getOne();
    if (customer) {
      return this.loginCustomer(customer, dto.password);
    }

    throw new UnauthorizedException('Invalid username or password');
  }

  private async loginAdmin(
    admin: AdminUser,
    password: string,
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    user: LoginResponseUser;
  }> {
    if (admin.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Account is inactive');
    }
    const valid = await comparePassword(password, admin.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid username or password');
    }
    const role = admin.role?.name ?? UserRole.ADMIN;
    const user: LoginResponseUser = {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      username: admin.username,
      userType: AuthUserType.ADMIN,
      role,
    };
    const tokens = await this.issueTokens({
      sub: admin.id,
      username: admin.username,
      email: admin.email,
      name: admin.name,
      userType: AuthUserType.ADMIN,
      role,
    });
    return { ...tokens, user };
  }

  private async loginEmployee(
    employee: Employee,
    password: string,
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    user: LoginResponseUser;
  }> {
    if (employee.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Account is inactive');
    }
    const valid = await comparePassword(password, employee.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid username or password');
    }
    const user: LoginResponseUser = {
      id: employee.id,
      name: employee.name,
      email: employee.email,
      username: employee.username,
      userType: AuthUserType.EMPLOYEE,
      role: UserRole.EMPLOYEE,
    };
    const tokens = await this.issueTokens({
      sub: employee.id,
      username: employee.username,
      email: employee.email,
      name: employee.name,
      userType: AuthUserType.EMPLOYEE,
      role: UserRole.EMPLOYEE,
    });
    return { ...tokens, user };
  }

  private async loginCustomer(
    customer: Customer,
    password: string,
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    user: LoginResponseUser;
  }> {
    if (customer.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Account is inactive');
    }
    if (!customer.passwordHash || !customer.username) {
      throw new UnauthorizedException('Invalid username or password');
    }
    const valid = await comparePassword(password, customer.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid username or password');
    }
    const name = customer.customerName;
    const email = customer.email ?? '';
    const username = customer.username;
    const user: LoginResponseUser = {
      id: customer.id,
      name,
      email,
      username,
      userType: AuthUserType.CUSTOMER,
      role: UserRole.CUSTOMER,
    };
    const tokens = await this.issueTokens({
      sub: customer.id,
      username,
      email,
      name,
      userType: AuthUserType.CUSTOMER,
      role: UserRole.CUSTOMER,
    });
    return { ...tokens, user };
  }

  async refresh(refreshToken: string): Promise<TokenPair> {
    try {
      const payload = this.jwt.verify<AuthUserPayload>(refreshToken, {
        secret: this.config.get<string>('jwt.refreshSecret'),
      });
      return this.issueTokens(payload);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  logout(): { success: boolean } {
    return { success: true };
  }

  private async issueTokens(payload: AuthUserPayload): Promise<TokenPair> {
    const accessExpires = (this.config.get<string>('jwt.accessExpiresIn') ??
      '1d') as `${number}d`;
    const refreshExpires = (this.config.get<string>('jwt.refreshExpiresIn') ??
      '7d') as `${number}d`;
    const accessToken = await this.jwt.signAsync(
      { ...payload },
      {
        secret: this.config.getOrThrow<string>('jwt.accessSecret'),
        expiresIn: accessExpires,
      },
    );
    const refreshToken = await this.jwt.signAsync(
      { ...payload },
      {
        secret: this.config.getOrThrow<string>('jwt.refreshSecret'),
        expiresIn: refreshExpires,
      },
    );
    return { accessToken, refreshToken };
  }
}
