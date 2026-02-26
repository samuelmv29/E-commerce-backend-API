import { prisma } from "../../config/database";
import { OrderStatus } from "@prisma/client";
import { AppError } from "../../utils/errors";

export const paymentService = {
  async processPayment(orderId: string, userId: string) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });

    if (!order) throw AppError.notFound("Order");
    if (order.userId !== userId) throw AppError.forbidden("Cannot pay for this order");
    if (order.status !== OrderStatus.CREATED) {
      throw AppError.badRequest(`Order is not in a payable state (current: ${order.status})`);
    }

    // --- Stub: simulate payment gateway ---
    const paymentResult = {
      transactionId: `txn_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      status: "succeeded" as const,
      amount: order.total.toString(),
      currency: "USD",
    };

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: { status: OrderStatus.PAID },
      include: { items: true },
    });

    return { order: updatedOrder, payment: paymentResult };
  },
};
