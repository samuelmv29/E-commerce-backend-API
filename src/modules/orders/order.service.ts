import { prisma } from "../../config/database";
import { AppError } from "../../utils/errors";
import { Prisma, OrderStatus } from "@prisma/client";
import { paginate, paginationMeta, PaginationQuery } from "../../utils/pagination";

const TAX_RATE = 0.08;
const SHIPPING_FEE = 5.99;

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  CREATED: ["PAID", "CANCELLED"],
  PAID: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export const orderService = {
  async checkout(userId: string, idempotencyKey?: string) {
    if (idempotencyKey) {
      const existing = await prisma.order.findUnique({
        where: { idempotencyKey },
        include: { items: true },
      });
      if (existing) return existing;
    }

    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: { inventory: true },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw AppError.badRequest("Cart is empty");
    }

    return prisma.$transaction(async (tx) => {
      for (const item of cart.items) {
        const { product } = item;
        if (!product.active) {
          throw AppError.badRequest(`Product ${product.name} is not available`);
        }
        const inv = product.inventory;
        if (!inv) {
          throw AppError.conflict(`No inventory for ${product.name}`);
        }
        const available = inv.stockCount - inv.reservedCount;
        if (available < item.quantity) {
          throw AppError.conflict(`Insufficient stock for ${product.name}`);
        }
        await tx.inventory.update({
          where: { productId: product.id },
          data: { stockCount: { decrement: item.quantity } },
        });
      }

      const subtotal = cart.items.reduce((sum, item) => {
        const price = Number(item.product.price);
        return sum + price * item.quantity;
      }, 0);
      const tax = subtotal * TAX_RATE;
      const shipping = SHIPPING_FEE;
      const total = subtotal + tax + shipping;

      const order = await tx.order.create({
        data: {
          userId,
          subtotal,
          tax,
          shipping,
          total,
          status: "CREATED",
          idempotencyKey: idempotencyKey ?? null,
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              productName: item.product.name,
              unitPrice: item.product.price,
              quantity: item.quantity,
            })),
          },
        },
        include: { items: true },
      });

      await tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      });

      return order;
    });
  },

  async getOrderById(orderId: string, userId?: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw AppError.notFound("Order");
    if (userId !== undefined && order.userId !== userId) {
      throw AppError.forbidden("Cannot access this order");
    }
    return order;
  },

  async getUserOrders(userId: string, query: PaginationQuery) {
    const { skip, take } = paginate(query);
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: { userId },
        include: { items: true },
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.order.count({ where: { userId } }),
    ]);
    return { orders, meta: paginationMeta(total, query) };
  },

  async getAllOrders(
    query: PaginationQuery & {
      status?: OrderStatus;
      startDate?: string;
      endDate?: string;
    }
  ) {
    const { skip, take } = paginate(query);
    const where: Record<string, unknown> = {};
    if (query.status) where.status = query.status;
    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) (where.createdAt as Record<string, Date>).gte = new Date(query.startDate);
      if (query.endDate) (where.createdAt as Record<string, Date>).lte = new Date(query.endDate);
    }
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          items: true,
          user: { select: { id: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.order.count({ where }),
    ]);
    return { orders, meta: paginationMeta(total, query) };
  },

  async updateOrderStatus(orderId: string, newStatus: OrderStatus) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw AppError.notFound("Order");

    const allowed = VALID_TRANSITIONS[order.status];
    if (!allowed.includes(newStatus)) {
      throw AppError.badRequest(
        `Cannot transition from ${order.status} to ${newStatus}`
      );
    }

    const shouldRestock =
      newStatus === "CANCELLED" &&
      ["CREATED", "PAID", "PROCESSING"].includes(order.status);

    if (shouldRestock) {
      await prisma.$transaction(async (tx) => {
        for (const item of order.items) {
          await tx.inventory.update({
            where: { productId: item.productId },
            data: { stockCount: { increment: item.quantity } },
          });
        }
        await tx.order.update({
          where: { id: orderId },
          data: { status: newStatus },
        });
      });
    } else {
      await prisma.order.update({
        where: { id: orderId },
        data: { status: newStatus },
      });
    }

    return prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: true },
    });
  },
};
