import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Supplier } from './supplier.entity';

@Injectable()
export class SuppliersService {
  constructor(@InjectRepository(Supplier) private readonly suppliersRepository: Repository<Supplier>) {}

  async findAll(): Promise<Supplier[]> {
    return this.suppliersRepository.find();
  }

  async findById(id: string): Promise<Supplier | null> {
    return this.suppliersRepository.findOne({ where: { id } });
  }

  async create(data: Partial<Supplier>): Promise<Supplier> {
    const supplier = this.suppliersRepository.create(data);
    return this.suppliersRepository.save(supplier);
  }

  async update(id: string, data: Partial<Supplier>): Promise<Supplier | null> {
    await this.suppliersRepository.update(id, data);
    return this.findById(id);
  }

  async remove(id: string): Promise<void> {
    await this.suppliersRepository.delete(id);
  }
}