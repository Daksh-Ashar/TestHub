export type PaginatedResponse<T> = {
  records: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};
