import { Processor, Process } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order, OrderStatus } from '../entity/order.entity';

@Processor('order-queue')
export class OrderProcessor {
  private readonly logger = new Logger(OrderProcessor.name);

  constructor(
    @InjectRepository(Order)
    private readonly orderRepo: Repository<Order>,
  ) {}

  @Process('process-order')
  async handleProcessOrder(job: Job) {
    const { orderId } = job.data;

    this.logger.log(`Processing order ${orderId}`);

    // 🔁 Simulate queue pickup delay (before DB access)
    await new Promise((resolve) => setTimeout(resolve, 500));

    const order = await this.orderRepo.findOne({
      where: { id: orderId },
    });

    if (!order) {
      this.logger.warn(`Order ${orderId} not found`);
      return;
    }

    // 🔐 Idempotency protection
    if (order.status !== OrderStatus.PENDING) {
      this.logger.log(`Order ${orderId} already processed`);
      return;
    }

    // Simulate payment processing delay
    await new Promise((resolve) => setTimeout(resolve, 2000));

    order.status = OrderStatus.PAID;
    await this.orderRepo.save(order);

    this.logger.log(`Order ${orderId} marked as PAID`);
  }
}
