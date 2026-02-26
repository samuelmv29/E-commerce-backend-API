import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash("admin123", 12);
  const customerPassword = await bcrypt.hash("customer123", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@store.com" },
    update: {},
    create: {
      email: "admin@store.com",
      passwordHash: adminPassword,
      role: Role.ADMIN,
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: "customer@example.com" },
    update: {},
    create: {
      email: "customer@example.com",
      passwordHash: customerPassword,
      role: Role.CUSTOMER,
    },
  });

  const products = await Promise.all([
    prisma.product.create({
      data: {
        name: "Wireless Headphones",
        description: "Premium noise-cancelling wireless headphones with 30-hour battery life.",
        price: 149.99,
        category: "Electronics",
        images: ["headphones-1.jpg", "headphones-2.jpg"],
        inventory: { create: { stockCount: 50 } },
      },
    }),
    prisma.product.create({
      data: {
        name: "Running Shoes",
        description: "Lightweight running shoes with responsive cushioning.",
        price: 89.99,
        category: "Footwear",
        images: ["shoes-1.jpg"],
        inventory: { create: { stockCount: 120 } },
      },
    }),
    prisma.product.create({
      data: {
        name: "Organic Coffee Beans",
        description: "Single-origin arabica coffee beans, 1kg bag.",
        price: 24.99,
        category: "Food & Beverage",
        images: ["coffee-1.jpg"],
        inventory: { create: { stockCount: 200 } },
      },
    }),
    prisma.product.create({
      data: {
        name: "Laptop Stand",
        description: "Ergonomic aluminium laptop stand with adjustable height.",
        price: 59.99,
        category: "Electronics",
        images: ["stand-1.jpg", "stand-2.jpg"],
        inventory: { create: { stockCount: 75 } },
      },
    }),
    prisma.product.create({
      data: {
        name: "Canvas Backpack",
        description: "Durable 30L canvas backpack with padded laptop compartment.",
        price: 45.0,
        category: "Accessories",
        images: ["backpack-1.jpg"],
        inventory: { create: { stockCount: 90 } },
      },
    }),
  ]);

  console.log("Seed complete:");
  console.log(`  Users: ${admin.email} (admin), ${customer.email} (customer)`);
  console.log(`  Products: ${products.length} created`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
