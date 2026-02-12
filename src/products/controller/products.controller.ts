import { Body, Controller, Post } from '@nestjs/common';
import { ProductsService } from '../service/products.service';
import { CreateProductDto } from '../dto/create-product.dto';

@Controller('products')
export class ProductsController {
    constructor(private readonly productsService: ProductsService) {}

    @Post('create')
    create(@Body() body: CreateProductDto) {
        return this.productsService.create(
            body.name,
            body.stock,
            body.price,
        );
    }
}
