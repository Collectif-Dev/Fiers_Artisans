import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { Utilisateur } from './user.entity';
import { Categorie } from '../../categories/entities/categorie.entity';
import { SousCategorie } from '../../categories/entities/sous-categorie.entity';
import { Avis } from '../../avis/entities/avis.entity';

@Index('IDX_ARTISAN_SEARCH_FILTERS', [
  'is_available',
  'category_id',
  'subcategory_id',
])
@Index('IDX_ARTISAN_SEARCH_RATING', ['rating_avg'])
@Entity('artisan_profiles')
export class ProfilArtisan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Utilisateur, (user) => user.artisan_profile)
  @JoinColumn({ name: 'user_id' })
  user: Utilisateur;

  @Column()
  user_id: string;

  @Column()
  first_name: string;

  @Column()
  last_name: string;

  @Column({ nullable: true })
  business_name: string;

  @Column({ type: 'text', nullable: true })
  bio: string;

  @ManyToOne(() => Categorie, { eager: true })
  @JoinColumn({ name: 'category_id' })
  category: Categorie;

  @Column({ nullable: true })
  @Index()
  category_id: string;

  @ManyToOne(() => SousCategorie, { eager: true, nullable: true })
  @JoinColumn({ name: 'subcategory_id' })
  subcategory: SousCategorie;

  @Column({ nullable: true })
  @Index()
  subcategory_id: string;

  @Column({ nullable: true })
  city: string;

  @Column({ nullable: true })
  commune: string;

  @Column({ nullable: true })
  address: string;

  @Column({ type: 'float', default: 0 })
  rating_avg: number;

  @Column({ type: 'int', default: 0 })
  total_reviews: number;

  @Column({ type: 'int', default: 0 })
  years_experience: number;

  @Column({ default: true })
  is_available: boolean;

  @Column({ nullable: true })
  whatsapp_number: string;

  @Column({ type: 'jsonb', nullable: true })
  working_hours: Record<string, any>;

  @Column({ nullable: true })
  last_active_at: Date;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => Avis, (avis) => avis.artisan)
  avis: Avis[];
}
