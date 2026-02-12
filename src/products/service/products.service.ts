import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Product } from '../entity/product.entity';
import { Repository } from 'typeorm';

@Injectable()
export class ProductsService {
    constructor(
    @InjectRepository(Product)
    private productRepo: Repository<Product>,
    ) {}

    async create(name: string, stock: number, price: number) {
        const product = this.productRepo.create({
            name,
            stock,
            price,
        });
        return this.productRepo.save(product);
    }

    async findAll() {
        return this.productRepo.find();
    }

    async findOne(id: number) {
        return this.productRepo.findOne({
            where: { id },
        });
    }
}
