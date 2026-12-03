import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
  Unique,
} from 'typeorm';
import { ProfilArtisan } from '../../users/entities/artisan-profile.entity';
import { ProfilClient } from '../../users/entities/client-profile.entity';

@Entity('reviews')
@Unique(['client_id', 'artisan_id'])
export class Avis {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ProfilClient, (client) => client.avis)
  @JoinColumn({ name: 'client_id' })
  client: ProfilClient;

  @Column()
  @Index()
  client_id: string;

  @ManyToOne(() => ProfilArtisan, (artisan) => artisan.avis)
  @JoinColumn({ name: 'artisan_id' })
  artisan: ProfilArtisan;

  @Column()
  @Index()
  artisan_id: string;

  @Column({ type: 'int' })
  rating: number;

  @Column({ type: 'text', nullable: true })
  comment: string;

  @Column({ type: 'text', nullable: true })
  artisan_reply: string | null;

  @Column({ type: 'timestamp', nullable: true })
  artisan_reply_at: Date | null;

  @CreateDateColumn()
  created_at: Date;
}
