import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, ParseIntPipe } from '@nestjs/common';
import { CreateOrderDto } from '../dto/create-order.dto';
import { OrdersService } from '../service/orders.service';

@Controller('orders')
export class OrdersController {
    constructor(private readonly ordersService: OrdersService) {}

    @Get()
    findAll() {
        return this.ordersService.findAll();
    }

    @Post('create')
    create(@Body() dto: CreateOrderDto) {
    return this.ordersService.createOrder(dto);
    }

    @Get(':id')
    findOne(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.findOne(id);
    }

    @Post(':id/cancel')
    @HttpCode(200)
    cancel(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.cancelOrder(id);
    }

    @Patch(':id/ship')
    ship(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.shipOrder(id);
    }

    // Test endpoint for cleanup
    @Delete('test/cleanup')
    async cleanup() {
    return this.ordersService.cleanupTestData();
    }

}
