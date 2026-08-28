import { BeforeInsert, CreateDateColumn, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { randomUUID } from 'crypto';

export abstract class BaseEntity {
  // EF Core's shared tables generate Id client-side (Guid.NewGuid()), with no
  // database-level default - PrimaryColumn + BeforeInsert mirrors that instead
  // of relying on a Postgres DEFAULT that synchronize:false never applies.
  @PrimaryColumn('uuid', { name: 'Id' })
  id: string;

  @CreateDateColumn({ name: 'CreatedAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'UpdatedAt' })
  updatedAt: Date;

  @BeforeInsert()
  generateBaseColumns(): void {
    if (!this.id) {
      this.id = randomUUID();
    }
    // UpdatedAt is nullable (matches EF Core's `DateTime? UpdatedAt`) and stays
    // unset until an actual update - only CreatedAt needs a value on insert.
    this.createdAt ??= new Date();
  }
}
