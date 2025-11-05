import { Column, Entity, ManyToMany, PrimaryGeneratedColumn } from "typeorm";
import { DatasetEntity } from "./dataset.entity";

@Entity('tags')
export class TagEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: 'varchar', length: 100 })
    name: string;

    @ManyToMany(() => DatasetEntity, (dataset) => dataset.tags)
    datasets: DatasetEntity[];
}