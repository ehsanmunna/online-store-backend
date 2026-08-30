import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'Users', schema: 'public' })
export class User {
  @PrimaryColumn('uuid', { name: 'Id' })
  id: string;

  @Column({ name: 'FirstName' })
  firstName: string;

  @Column({ name: 'LastName' })
  lastName: string;

  @Column({ name: 'CreatedAt', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'UserName', type: 'varchar', nullable: true })
  userName: string | null;

  // Real unique constraint ("UserNameIndex") is on NormalizedUserName, not UserName/Email directly.
  @Index({ unique: true })
  @Column({ name: 'NormalizedUserName', type: 'varchar', nullable: true })
  normalizedUserName: string | null;

  @Column({ name: 'Email', type: 'varchar', nullable: true })
  email: string | null;

  @Column({ name: 'NormalizedEmail', type: 'varchar', nullable: true })
  normalizedEmail: string | null;

  @Column({ name: 'EmailConfirmed' })
  emailConfirmed: boolean;

  @Column({ name: 'PasswordHash', type: 'text', nullable: true })
  passwordHash: string | null;

  @Column({ name: 'SecurityStamp', type: 'text', nullable: true })
  securityStamp: string | null;

  @Column({ name: 'ConcurrencyStamp', type: 'text', nullable: true })
  concurrencyStamp: string | null;

  @Column({ name: 'PhoneNumber', type: 'text', nullable: true })
  phoneNumber: string | null;

  @Column({ name: 'PhoneNumberConfirmed' })
  phoneNumberConfirmed: boolean;

  @Column({ name: 'TwoFactorEnabled' })
  twoFactorEnabled: boolean;

  @Column({ name: 'LockoutEnd', type: 'timestamptz', nullable: true })
  lockoutEnd: Date | null;

  @Column({ name: 'LockoutEnabled' })
  lockoutEnabled: boolean;

  @Column({ name: 'AccessFailedCount' })
  accessFailedCount: number;
}
