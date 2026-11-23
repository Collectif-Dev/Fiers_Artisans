import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToOne,
  JoinColumn,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Utilisateur } from './user.entity';
import { Avis } from '../../avis/entities/avis.entity';

@Entity('client_profiles')
export class ProfilClient {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Utilisateur, (user) => user.client_profile)
  @JoinColumn({ name: 'user_id' })
  user: Utilisateur;

  @Column()
  user_id: string;

  @Column()
  first_name: string;

  @Column()
  last_name: string;

  @Column({ nullable: true })
  city: string;

  @Column({ nullable: true })
  commune: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => Avis, (avis) => avis.client)
  avis: Avis[];
}
