export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export interface PaginationOptions {
  page: number;
  pageSize: number;
  skip: number;
}

export interface PaginatedResponse<T> {
  records: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

type ParsedInteger = { value: number } | { error: string };

const parsePositiveInteger = (
  value: unknown,
  parameter: string,
  defaultValue: number,
): ParsedInteger => {
  if (value === undefined) return { value: defaultValue };

  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return { error: `${parameter} must be a positive integer` };
  }

  const parsedValue = Number(value);
  if (!Number.isSafeInteger(parsedValue)) {
    return { error: `${parameter} must be a positive integer` };
  }

  return { value: parsedValue };
};

export const parsePaginationParams = (
  pageValue: unknown,
  pageSizeValue: unknown,
): { pagination: PaginationOptions } | { error: string } => {
  const pageResult = parsePositiveInteger(pageValue, "page", 1);
  if ("error" in pageResult) return pageResult;

  const pageSizeResult = parsePositiveInteger(
    pageSizeValue,
    "pageSize",
    DEFAULT_PAGE_SIZE,
  );
  if ("error" in pageSizeResult) return pageSizeResult;

  if (pageSizeResult.value > MAX_PAGE_SIZE) {
    return { error: `pageSize must not exceed ${MAX_PAGE_SIZE}` };
  }

  const skip = (pageResult.value - 1) * pageSizeResult.value;
  if (!Number.isSafeInteger(skip)) {
    return { error: "page is too large" };
  }

  return {
    pagination: {
      page: pageResult.value,
      pageSize: pageSizeResult.value,
      skip,
    },
  };
};

export const createPaginatedResponse = <T>(
  records: T[],
  totalCount: number,
  pagination: PaginationOptions,
): PaginatedResponse<T> => ({
  records,
  page: pagination.page,
  pageSize: pagination.pageSize,
  totalCount,
  totalPages: Math.ceil(totalCount / pagination.pageSize),
});
