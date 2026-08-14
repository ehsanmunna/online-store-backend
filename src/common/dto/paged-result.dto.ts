export class PagedResultDto<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;

  get totalPages(): number {
    return this.pageSize === 0 ? 0 : Math.ceil(this.totalCount / this.pageSize);
  }

  static create<T>(items: T[], page: number, pageSize: number, totalCount: number): PagedResultDto<T> {
    const result = new PagedResultDto<T>();
    result.items = items;
    result.page = page;
    result.pageSize = pageSize;
    result.totalCount = totalCount;
    return result;
  }

  toJSON() {
    return {
      items: this.items,
      page: this.page,
      pageSize: this.pageSize,
      totalCount: this.totalCount,
      totalPages: this.totalPages
    };
  }
}
