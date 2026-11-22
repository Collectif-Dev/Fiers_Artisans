import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

/** Notification persistée dans PostgreSQL. */
@Entity('notifications')
@Index('IDX_NOTIFICATIONS_USER_CREATED', ['userId', 'createdAt'])
@Index('IDX_NOTIFICATIONS_USER_READ', ['userId', 'isRead'])
export class Notification {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ type: 'varchar', length: 80 })
  type: string;

  @Column({ type: 'text' })
  title: string;

  @Column({ type: 'text' })
  body: string;

  @Column({ type: 'jsonb', nullable: true })
  data: Record<string, unknown> | null;

  @Column({ name: 'is_read', default: false })
  isRead: boolean;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'NOW()' })
  createdAt: Date;

  @Column({ name: 'expire_at', type: 'timestamptz', nullable: true })
  expireAt: Date | null;
}
