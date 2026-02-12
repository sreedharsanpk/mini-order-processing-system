import { Entity, PrimaryGeneratedColumn, Column, Index } from 'typeorm';

@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'order_id' })
  @Index()
  orderId: number;

  @Column({ name: 'product_id' })
  @Index()
  productId: number;

  @Column()
  quantity: number;

  @Column({ type: 'decimal' })
  price: number;
}
