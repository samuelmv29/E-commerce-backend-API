import { z } from "zod";

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof paginationSchema>;

export function paginate(query: PaginationQuery) {
  const skip = (query.page - 1) * query.limit;
  return { skip, take: query.limit };
}

export function paginationMeta(total: number, query: PaginationQuery) {
  return {
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.ceil(total / query.limit),
  };
}
