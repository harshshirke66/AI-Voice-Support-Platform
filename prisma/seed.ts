import { PrismaClient } from "@prisma/client";
import { DEMO_ORDERS, DEFAULT_AGENT_SETTINGS } from "../src/lib/constants/seed-orders";

const prisma = new PrismaClient();

async function main() {
  for (const order of DEMO_ORDERS) {
    await prisma.order.upsert({
      where: { orderId: order.orderId },
      update: {
        customerName: order.customerName,
        phoneLastFour: order.phoneLastFour,
        itemName: order.itemName,
        valueInr: order.valueInr,
        paymentMethod: order.paymentMethod,
        status: order.status,
        courier: order.courier,
        deliveryEstimate: order.deliveryEstimate,
        isDemo: order.isDemo,
      },
      create: order,
    });
  }

  await prisma.agentSettings.upsert({
    where: { id: "default" },
    update: {},
    create: DEFAULT_AGENT_SETTINGS,
  });

  console.log(`Seeded ${DEMO_ORDERS.length} demo orders and default agent settings.`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
