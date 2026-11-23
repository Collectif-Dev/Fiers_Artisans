import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Categorie } from './categorie.entity';

@Entity('subcategories')
export class SousCategorie {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Categorie, (categorie) => categorie.subcategories)
  @JoinColumn({ name: 'category_id' })
  category: Categorie;

  @Column()
  category_id: string;

  @Column()
  name: string;

  @Column({ unique: true })
  slug: string;
}
