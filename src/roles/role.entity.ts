import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'Roles', schema: 'public' })
export class Role {
  @PrimaryColumn('uuid', { name: 'Id' })
  id: string;

  @Column({ name: 'Name', type: 'varchar', nullable: true })
  name: string | null;

  @Column({ name: 'NormalizedName', type: 'varchar', nullable: true })
  normalizedName: string | null;

  @Column({ name: 'ConcurrencyStamp', type: 'text', nullable: true })
  concurrencyStamp: string | null;
}
