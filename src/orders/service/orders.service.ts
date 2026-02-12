import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Order, OrderStatus } from '../entity/order.entity';
import { Product } from '../../products/entity/product.entity';
import { CreateOrderDto } from '../dto/create-order.dto';
import { OrderItem } from '../entity/order-item.entity';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';

@Injectable()
export class OrdersService {
    constructor(
        @InjectRepository(Order)
        private orderRepo: Repository<Order>,

        @InjectRepository(Product)
        private productRepo: Repository<Product>,

        @InjectRepository(OrderItem)
        private orderItemRepo: Repository<OrderItem>,

        private dataSource: DataSource,

        @InjectQueue('order-queue')
        private orderQueue: Queue,
    ) {}

    async createOrder(dto: CreateOrderDto) {
        return this.dataSource.transaction(async (manager) => {

            // Idempotency check
            const existing = await manager.findOne(Order, {
            where: { idempotencyKey: dto.idempotencyKey },
            });

            if (existing && existing.status !== OrderStatus.CANCELLED) {
            console.log(`Found existing order with key ${dto.idempotencyKey}: ${existing.status}`);
            return existing;
            }
            
            if (existing && existing.status === OrderStatus.CANCELLED) {
            console.log(`Found cancelled order with key ${dto.idempotencyKey}, creating new order`);
            }

            // Lock product row
            const product = await manager.findOne(Product, {
            where: { id: dto.productId },
            lock: { mode: 'pessimistic_write' },
            });

            if (!product) {
            throw new NotFoundException('Product not found');
            }

            if (product.stock < dto.quantity) {
            throw new BadRequestException('Insufficient stock');
            }

            // Deduct stock
            product.stock -= dto.quantity;
            await manager.save(product);

            // Create order
            const order = manager.create(Order, {
            userId: dto.userId,
            totalAmount: product.price * dto.quantity,
            status: OrderStatus.PENDING,
            idempotencyKey: dto.idempotencyKey,
            });

            const savedOrder = await manager.save(order);

            // Insert order item
            const orderItem = manager.create(OrderItem, {
                order: savedOrder,
                productId: dto.productId,
                quantity: dto.quantity,
                price: product.price,
            });

            await manager.save(orderItem);

            // Push to queue
            await this.orderQueue.add(
                'process-order',
                {
                    orderId: order.id,
                    userId: dto.userId,
                    productId: dto.productId,
                    quantity: dto.quantity,
                },
                {
                    attempts: 3,
                    backoff: {
                    type: 'fixed',
                    delay: 5000,
                    },
                    removeOnComplete: true,
                    removeOnFail: false,
                },
            );

            return savedOrder;
        });
    }

    async findOne(orderId: number) {
        return this.orderRepo.findOne({
            where: { id: orderId },
        });
    }

    async findAll() {
        return this.orderRepo.find({
            relations: ['orderItems', 'orderItems.product'],
        });
    }

    async cancelOrder(orderId: number) {
        return this.dataSource.transaction(async (manager) => {

            // Lock order row
            const order = await manager.findOne(Order, {
            where: { id: orderId },
            lock: { mode: 'pessimistic_write' },
            });

            if (!order) {
            throw new NotFoundException('Order not found');
            }

            // Idempotent check
            if (order.status === OrderStatus.CANCELLED) {
            return order;
            }

            // Business rule
            if (order.status === OrderStatus.SHIPPED) {
            throw new BadRequestException('Order already shipped and cannot be cancelled');
            }

            // Get order items
            const orderItems = await manager.find(OrderItem, {
            where: { order: { id: order.id } },
            });

            // Restore stock (lock each product)
            for (const item of orderItems) {
            const product = await manager.findOne(Product, {
                where: { id: item.productId },
                lock: { mode: 'pessimistic_write' },
            });

            if (product) {
                product.stock += item.quantity;
                await manager.save(product);
            }
            }

            // Update order status
            order.status = OrderStatus.CANCELLED;
            await manager.save(order);

            return order;
        });
    }

    async shipOrder(orderId: number) {
        return this.dataSource.transaction(async (manager) => {

            const order = await manager.findOne(Order, {
            where: { id: orderId },
            lock: { mode: 'pessimistic_write' },
            });

            if (!order) {
            throw new NotFoundException('Order not found');
            }

            if (order.status !== OrderStatus.PAID) {
            throw new BadRequestException('Only paid orders can be shipped');
            }

            order.status = OrderStatus.SHIPPED;
            return manager.save(order);
        });
    }

    async cleanupTestData() {
        return this.dataSource.transaction(async (manager) => {
            await manager.query('DELETE FROM order_items');
            await manager.query('DELETE FROM orders');
            // Don't delete products as they're needed for tests
        });
    }
}
