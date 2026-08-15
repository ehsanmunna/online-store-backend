import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../categories/category.entity';
import { Product } from '../products/product.entity';
import { CatalogSyncConsumer } from './catalog-sync.consumer';

@Module({
  imports: [TypeOrmModule.forFeature([Product, Category])],
  providers: [CatalogSyncConsumer],
  exports: [CatalogSyncConsumer]
})
export class SyncModule {}
