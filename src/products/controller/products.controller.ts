import { Body, Controller, Get, Post } from '@nestjs/common';
import { ProductsService } from '../service/products.service';
import { CreateProductDto } from '../dto/create-product.dto';

@Controller('products')
export class ProductsController {
    constructor(private readonly productsService: ProductsService) {}

    @Get()
    findAll() {
        return this.productsService.findAll();
    }

    @Get(':id')
    findOne(id: number) {
        return this.productsService.findOne(id);
    }

    @Post('create')
    create(@Body() body: CreateProductDto) {
        return this.productsService.create(
            body.name,
            body.stock,
            body.price,
        );
    }
}
