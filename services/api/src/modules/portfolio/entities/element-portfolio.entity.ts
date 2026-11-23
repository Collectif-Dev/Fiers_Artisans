import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity('portfolio_items')
@Index('IDX_PORTFOLIO_ITEMS_ARTISAN_CREATED', ['artisanProfileId', 'createdAt'])
export class ElementPortfolio {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  id: string;

  @Column({ name: 'artisan_profile_id', type: 'uuid' })
  artisanProfileId: string;

  @Column({ type: 'varchar', length: 180 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'price_fcfa', type: 'int', nullable: true })
  priceFcfa: number | null;

  @Column({ name: 'image_urls', type: 'jsonb', default: () => "'[]'::jsonb" })
  imageUrls: string[];

  @Column({
    name: 'image_objects',
    type: 'jsonb',
    default: () => "'[]'::jsonb",
  })
  imageObjects: Array<{ bucket: string; objectKey: string }>;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  tags: string[];

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @Column({ name: 'created_at', type: 'timestamptz', default: () => 'NOW()' })
  createdAt: Date;

  @Column({ name: 'updated_at', type: 'timestamptz', default: () => 'NOW()' })
  updatedAt: Date;
}
