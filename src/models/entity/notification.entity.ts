import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { UserEntity } from "./user.entity";

@Entity('notifications')
export class NotificationEntity {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: 'int' })
    user_id: number;

    @Column({ type: 'varchar', length: 100 })
    type: string;

    @Column({ type: 'text' })
    message: string;

    @Column({ type: 'boolean', default: false })
    is_read: boolean;

    @CreateDateColumn()
    created_at: Date;

    @ManyToOne(() => UserEntity, (u) => u.notifications)
    @JoinColumn({ name: 'user_id' })
    user: UserEntity;

}
