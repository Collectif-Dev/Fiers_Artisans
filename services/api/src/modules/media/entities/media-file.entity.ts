import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('media_files')
@Index('IDX_MEDIA_FILES_USER_CREATED', ['userId', 'createdAt'])
@Index('UQ_MEDIA_FILES_BUCKET_OBJECT', ['bucket', 'objectKey'], {
  unique: true,
})
export class FichierMedia {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ type: 'varchar', length: 100 })
  bucket: string;

  @Column({ name: 'object_key', type: 'text' })
  objectKey: string;

  @Column({ name: 'original_name', type: 'text' })
  originalName: string;

  @Column({ name: 'mime_type', type: 'varchar', length: 120 })
  mimeType: string;

  @Column({ type: 'int' })
  size: number;

  @Column({ name: 'thumbnail_key', type: 'text', nullable: true })
  thumbnailKey: string | null;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'NOW()' })
  createdAt: Date;

  @Column({ name: 'updated_at', type: 'timestamptz', default: () => 'NOW()' })
  updatedAt: Date;
}
