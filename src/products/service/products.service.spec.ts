import { Test, TestingModule } from '@nestjs/testing';
import { ProductsService } from './products.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Product } from '../entity/product.entity';
import { Repository } from 'typeorm';

describe('ProductsService', () => {
  let service: ProductsService;
  let repository: Repository<Product>;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: getRepositoryToken(Product),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
    repository = module.get<Repository<Product>>(
      getRepositoryToken(Product),
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create and save product', async () => {
    const productData = {
      name: 'Test',
      stock: 10,
      price: 100,
    };

    mockRepository.create.mockReturnValue(productData);
    mockRepository.save.mockResolvedValue({ id: 1, ...productData });

    const result = await service.create(
      productData.name,
      productData.stock,
      productData.price,
    );

    expect(repository.create).toHaveBeenCalledWith(productData);
    expect(repository.save).toHaveBeenCalled();
    expect(result).toHaveProperty('id');
  });
});
