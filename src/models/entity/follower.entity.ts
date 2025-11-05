import { Entity, PrimaryColumn, ManyToOne, JoinColumn } from "typeorm";
import { UserEntity } from "./user.entity";

@Entity('followers')
export class FollowerEntity {
  @PrimaryColumn({ type: 'bigint' })
  user_id: number; 

  @PrimaryColumn({ type: 'bigint' })
  follower_id: number; 


  @ManyToOne(() => UserEntity, (user) => user.followers)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @ManyToOne(() => UserEntity, (user) => user.following)
  @JoinColumn({ name: 'follower_id' })
  follower: UserEntity;
}
