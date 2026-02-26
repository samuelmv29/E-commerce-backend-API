import { Prisma } from "@prisma/client";
import { prisma } from "../../config/database";
import { AppError } from "../../utils/errors";
import { paginate, paginationMeta, PaginationQuery } from "../../utils/pagination";

export type ListProductsQuery = PaginationQuery & {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sort?: "price_asc" | "price_desc" | "newest";
};

export type CreateProductData = {
  name: string;
  description?: string;
  price: number;
  category: string;
  images?: string[];
};

export type UpdateProductData = Partial<CreateProductData>;

export const productService = {
  async listProducts(query: ListProductsQuery) {
    const where: Prisma.ProductWhereInput = {
      active: true,
    };

    if (query.category) {
      where.category = query.category;
    }

    if (query.minPrice != null || query.maxPrice != null) {
      where.price = {};
      if (query.minPrice != null) {
        (where.price as Prisma.DecimalFilter).gte = query.minPrice;
      }
      if (query.maxPrice != null) {
        (where.price as Prisma.DecimalFilter).lte = query.maxPrice;
      }
    }

    if (query.search) {
      where.name = {
        contains: query.search,
        mode: "insensitive",
      };
    }

    const orderBy: Prisma.ProductOrderByWithRelationInput =
      query.sort === "price_asc"
        ? { price: "asc" }
        : query.sort === "price_desc"
          ? { price: "desc" }
          : { createdAt: "desc" };

    const { skip, take } = paginate(query);

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take,
        include: { inventory: true },
      }),
      prisma.product.count({ where }),
    ]);

    const meta = paginationMeta(total, query);
    return { products, meta };
  },

  async getProduct(id: string) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: { inventory: true },
    });
    if (!product) {
      throw AppError.notFound("Product");
    }
    return product;
  },

  async createProduct(data: CreateProductData) {
    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: data.name,
          description: data.description,
          price: data.price,
          category: data.category,
          images: data.images ?? [],
        },
      });
      await tx.inventory.create({
        data: {
          productId: created.id,
          stockCount: 0,
        },
      });
      return tx.product.findUniqueOrThrow({
        where: { id: created.id },
        include: { inventory: true },
      });
    });
    return product!;
  },

  async updateProduct(id: string, data: UpdateProductData) {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw AppError.notFound("Product");
    }
    return prisma.product.update({
      where: { id },
      data: {
        ...(data.name != null && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.price != null && { price: data.price }),
        ...(data.category != null && { category: data.category }),
        ...(data.images !== undefined && { images: data.images }),
      },
    });
  },

  async deleteProduct(id: string, hard = false) {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw AppError.notFound("Product");
    }
    if (hard) {
      await prisma.product.delete({ where: { id } });
      return null;
    }
    return prisma.product.update({
      where: { id },
      data: { active: false },
    });
  },
};
