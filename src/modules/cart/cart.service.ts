import { prisma } from "../../config/database";
import { AppError } from "../../utils/errors";

const cartInclude = {
  items: {
    include: {
      product: {
        select: { id: true, name: true, price: true, active: true, images: true },
      },
    },
  },
} as const;

export const cartService = {
  async getOrCreateCart(userId: string) {
    let cart = await prisma.cart.findUnique({
      where: { userId },
      include: cartInclude,
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId },
        include: cartInclude,
      });
    }

    return cart;
  },

  async addItem(userId: string, productId: string, quantity: number) {
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw AppError.notFound("Product");
    }
    if (!product.active) {
      throw AppError.badRequest("Product is not available");
    }

    if (quantity <= 0 || quantity > 99) {
      throw AppError.badRequest("Quantity must be between 1 and 99");
    }

    const cart = await this.getOrCreateCart(userId);

    await prisma.cartItem.upsert({
      where: {
        cartId_productId: { cartId: cart.id, productId },
      },
      create: {
        cartId: cart.id,
        productId,
        quantity,
      },
      update: { quantity },
    });

    return this.getOrCreateCart(userId);
  },

  async updateItemQuantity(userId: string, productId: string, quantity: number) {
    if (quantity <= 0 || quantity > 99) {
      throw AppError.badRequest("Quantity must be between 1 and 99");
    }

    const cart = await this.getOrCreateCart(userId);
    const cartItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: { cartId: cart.id, productId },
      },
    });

    if (!cartItem) {
      throw AppError.notFound("Cart item");
    }

    await prisma.cartItem.update({
      where: { id: cartItem.id },
      data: { quantity },
    });

    return this.getOrCreateCart(userId);
  },

  async removeItem(userId: string, productId: string) {
    const cart = await this.getOrCreateCart(userId);
    const cartItem = await prisma.cartItem.findUnique({
      where: {
        cartId_productId: { cartId: cart.id, productId },
      },
    });

    if (!cartItem) {
      throw AppError.notFound("Cart item");
    }

    await prisma.cartItem.delete({
      where: { id: cartItem.id },
    });

    return this.getOrCreateCart(userId);
  },

  async clearCart(userId: string) {
    const cart = await prisma.cart.findUnique({
      where: { userId },
    });

    if (cart) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id },
      });
    }

    return this.getOrCreateCart(userId);
  },
};
