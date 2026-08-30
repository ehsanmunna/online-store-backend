import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { Role } from './role.entity';
import { UserRole } from './user-role.entity';

const CUSTOMER_ROLE_NAME = 'Customer';
const CUSTOMER_ROLE_NORMALIZED_NAME = 'CUSTOMER';

@Injectable()
export class RolesService {
  private readonly logger = new Logger(RolesService.name);

  constructor(
    @InjectRepository(Role) private readonly rolesRepository: Repository<Role>,
    @InjectRepository(UserRole) private readonly userRolesRepository: Repository<UserRole>
  ) {}

  async findRoleNamesForUser(userId: string): Promise<string[]> {
    const userRoles = await this.userRolesRepository.find({ where: { userId } });
    if (userRoles.length === 0) return [];

    const roles = await this.rolesRepository.find({ where: { id: In(userRoles.map((ur) => ur.roleId)) } });
    return roles.map((role) => role.name).filter((name): name is string => name !== null);
  }

  async ensureCustomerRoleAndAssign(userId: string): Promise<void> {
    const role = await this.findOrCreateCustomerRole();

    const existing = await this.userRolesRepository.findOne({ where: { userId, roleId: role.id } });
    if (existing) return;

    await this.userRolesRepository.save(this.userRolesRepository.create({ userId, roleId: role.id }));
  }

  // Idempotent, race-safe under concurrent first registrations: a plain
  // insert-if-missing via ON CONFLICT DO NOTHING needs no advisory lock, since
  // the unique constraint on NormalizedName (RoleNameIndex) makes a duplicate
  // insert a no-op rather than an error, and the re-query below always finds
  // the winning row either way.
  private async findOrCreateCustomerRole(): Promise<Role> {
    const existing = await this.rolesRepository.findOne({ where: { normalizedName: CUSTOMER_ROLE_NORMALIZED_NAME } });
    if (existing) return existing;

    await this.rolesRepository
      .createQueryBuilder()
      .insert()
      .into(Role)
      .values({ id: randomUUID(), name: CUSTOMER_ROLE_NAME, normalizedName: CUSTOMER_ROLE_NORMALIZED_NAME })
      .orIgnore()
      .execute();

    const role = await this.rolesRepository.findOne({ where: { normalizedName: CUSTOMER_ROLE_NORMALIZED_NAME } });
    if (!role) {
      this.logger.error('Failed to find or create the Customer role in public.Roles.');
      throw new Error('Customer role could not be provisioned.');
    }
    return role;
  }
}
