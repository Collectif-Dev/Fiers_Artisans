import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  OneToMany,
  Index,
} from 'typeorm';
import { ProfilArtisan } from './artisan-profile.entity';
import { ProfilClient } from './client-profile.entity';
import { VerificationDocument } from '../../verification/entities/verification-document.entity';

export enum UserRole {
  ARTISAN = 'ARTISAN',
  CLIENT = 'CLIENT',
  ADMIN = 'ADMIN',
}

export enum VerificationStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  CERTIFIED = 'CERTIFIED',
}

@Index('IDX_USERS_ROLE_ACTIVE', ['role', 'is_active'])
@Index('IDX_USERS_VERIFICATION_STATUS', ['verification_status'])
@Entity('users')
export class Utilisateur {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  @Index()
  phone_number: string;

  @Column({ nullable: true })
  email: string;

  // Legacy password hash kept for migration compatibility.
  @Column({ type: 'varchar', nullable: true })
  password_hash: string | null;

  @Column({ type: 'varchar', nullable: true })
  pin_hash: string | null;

  @Column({ type: 'enum', enum: UserRole })
  role: UserRole;

  @Column({
    type: 'enum',
    enum: VerificationStatus,
    default: VerificationStatus.PENDING,
  })
  verification_status: VerificationStatus;

  @Column({ default: true })
  is_active: boolean;

  @Column({ default: false })
  is_phone_verified: boolean;

  @Column({ nullable: true })
  whatsapp_number: string;

  @Column({ default: 'CI' })
  country_code: string;

  @Column({
    type: 'geography',
    spatialFeatureType: 'Point',
    srid: 4326,
    nullable: true,
  })
  @Index('IDX_USERS_LOCATION_GIST', { spatial: true })
  location: string;

  @Column({ nullable: true })
  fcm_token: string;

  @Column({ type: 'timestamp', nullable: true })
  location_updated_at: Date;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToOne(() => ProfilArtisan, (profile) => profile.user, { nullable: true })
  artisan_profile: ProfilArtisan;

  @OneToOne(() => ProfilClient, (profile) => profile.user, { nullable: true })
  client_profile: ProfilClient;

  @OneToMany(() => VerificationDocument, (doc) => doc.user)
  verification_documents: VerificationDocument[];
}
