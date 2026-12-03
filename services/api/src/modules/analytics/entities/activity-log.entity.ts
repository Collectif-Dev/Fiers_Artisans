import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

/** Journal d'activité avec rétention appliquée par une commande planifiée. */
@Entity('activity_logs')
@Index('IDX_ACTIVITY_LOGS_ACTION_TIMESTAMP', ['action', 'timestamp'])
@Index('IDX_ACTIVITY_LOGS_TARGET_TIMESTAMP', ['targetId', 'timestamp'])
export class JournalActivite {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string;

  // Le journal accepte aussi les événements anonymes créés avant authentification.
  @Column({ name: 'actor_id', type: 'varchar', length: 64 })
  actorId: string;

  @Column({ type: 'varchar', length: 100 })
  action: string;

  @Column({ name: 'target_id', type: 'varchar', length: 64, nullable: true })
  targetId: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @Column({ name: 'ip_address', type: 'varchar', length: 255, nullable: true })
  ipAddress: string | null;

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string | null;

  @Column({ type: 'timestamptz', default: () => 'NOW()' })
  timestamp: Date;
}
