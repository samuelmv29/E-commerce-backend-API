import { prisma } from "../../config/database";
import { AppError } from "../../utils/errors";

export const inventoryService = {
  async getInventory(productId: string) {
    const inventory = await prisma.inventory.findUnique({
      where: { productId },
      include: {
        product: {
          select: { name: true },
        },
      },
    });
    if (!inventory) {
      throw AppError.notFound("Inventory");
    }
    const { product, ...rest } = inventory;
    return { ...rest, productName: product.name };
  },

  async adjustStock(productId: string, adjustment: number) {
    return prisma.$transaction(async (tx) => {
      const inventory = await tx.inventory.findUnique({
        where: { productId },
      });
      if (!inventory) {
        throw AppError.notFound("Inventory");
      }
      const newStockCount = inventory.stockCount + adjustment;
      if (newStockCount < 0) {
        throw AppError.badRequest(
          `Adjustment would result in negative stock. Current: ${inventory.stockCount}, adjustment: ${adjustment}`,
        );
      }
      const updated = await tx.inventory.update({
        where: { productId },
        data: {
          stockCount: { increment: adjustment },
        },
        include: {
          product: {
            select: { name: true },
          },
        },
      });
      const { product, ...rest } = updated;
      return { ...rest, productName: product.name };
    });
  },

  async reserveStock(productId: string, quantity: number) {
    return prisma.$transaction(async (tx) => {
      const inventory = await tx.inventory.findUnique({
        where: { productId },
      });
      if (!inventory) {
        throw AppError.notFound("Inventory");
      }
      const available = inventory.stockCount - inventory.reservedCount;
      if (available < quantity) {
        throw AppError.conflict("Insufficient stock");
      }
      const updated = await tx.inventory.update({
        where: { productId },
        data: {
          reservedCount: { increment: quantity },
        },
        include: {
          product: {
            select: { name: true },
          },
        },
      });
      const { product, ...rest } = updated;
      return { ...rest, productName: product.name };
    });
  },

  async releaseStock(productId: string, quantity: number) {
    return prisma.$transaction(async (tx) => {
      const inventory = await tx.inventory.findUnique({
        where: { productId },
      });
      if (!inventory) {
        throw AppError.notFound("Inventory");
      }
      const newReserved = Math.max(0, inventory.reservedCount - quantity);
      const updated = await tx.inventory.update({
        where: { productId },
        data: {
          reservedCount: newReserved,
        },
        include: {
          product: {
            select: { name: true },
          },
        },
      });
      const { product, ...rest } = updated;
      return { ...rest, productName: product.name };
    });
  },

  async commitReservation(productId: string, quantity: number) {
    return prisma.$transaction(async (tx) => {
      const inventory = await tx.inventory.findUnique({
        where: { productId },
      });
      if (!inventory) {
        throw AppError.notFound("Inventory");
      }
      if (inventory.reservedCount < quantity || inventory.stockCount < quantity) {
        throw AppError.conflict("Insufficient stock for commit");
      }
      const updated = await tx.inventory.update({
        where: { productId },
        data: {
          stockCount: { decrement: quantity },
          reservedCount: { decrement: quantity },
        },
        include: {
          product: {
            select: { name: true },
          },
        },
      });
      const { product, ...rest } = updated;
      return { ...rest, productName: product.name };
    });
  },
};
