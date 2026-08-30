import { Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'UserRoles', schema: 'public' })
export class UserRole {
  @PrimaryColumn('uuid', { name: 'UserId' })
  userId: string;

  @PrimaryColumn('uuid', { name: 'RoleId' })
  roleId: string;
}
