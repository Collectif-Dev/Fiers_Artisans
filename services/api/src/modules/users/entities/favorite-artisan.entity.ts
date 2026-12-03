import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Unique,
  Index,
} from 'typeorm';
import { ProfilClient } from './client-profile.entity';
import { ProfilArtisan } from './artisan-profile.entity';

@Entity('favorite_artisans')
@Unique('UQ_favorite_client_artisan', [
  'client_profile_id',
  'artisan_profile_id',
])
export class ArtisanFavori {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  @Index('IDX_favorite_client_profile')
  client_profile_id!: string;

  @Column()
  @Index('IDX_favorite_artisan_profile')
  artisan_profile_id!: string;

  @ManyToOne(() => ProfilClient, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'client_profile_id' })
  client_profile!: ProfilClient;

  @ManyToOne(() => ProfilArtisan, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'artisan_profile_id' })
  artisan_profile!: ProfilArtisan;

  @CreateDateColumn()
  created_at!: Date;
}
