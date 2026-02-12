import { Module } from '@nestjs/common';
import { OrdersService } from './service/orders.service';
import { OrdersController } from './controller/orders.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from './entity/order.entity';
import { OrderItem } from './entity/order-item.entity';
import { BullModule } from '@nestjs/bull';
import { OrderProcessor } from './processor/order.processor';
import { Product } from '../products/entity/product.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, Product, OrderItem]),
    BullModule.registerQueue({
      name: 'order-queue',
    }),
  ],
  providers: [OrdersService, OrderProcessor],
  controllers: [OrdersController]
})
export class OrdersModule {}
