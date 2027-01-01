import { OrderStatus, PaymentMethod } from "@prisma/client";

export interface SeedOrderInput {
  orderId: string;
  customerName: string;
  phoneLastFour: string;
  itemName: string;
  valueInr: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  courier: string | null;
  deliveryEstimate: string;
  isDemo: boolean;
}

export const DEMO_ORDERS: SeedOrderInput[] = [
  {
    orderId: "ORD-101",
    customerName: "Priya Sharma",
    phoneLastFour: "4321",
    itemName: "Vitamin C Serum (30ml)",
    valueInr: 699,
    paymentMethod: PaymentMethod.PREPAID,
    status: OrderStatus.OUT_FOR_DELIVERY,
    courier: "BlueDart BD-982103",
    deliveryEstimate: "Expected by 6 PM today",
    isDemo: true,
  },
  {
    orderId: "ORD-102",
    customerName: "Rahul Verma",
    phoneLastFour: "8890",
    itemName: "Hydrating Sunscreen SPF 50",
    valueInr: 499,
    paymentMethod: PaymentMethod.PREPAID,
    status: OrderStatus.DELIVERED,
    courier: "Delhivery DL-441029",
    deliveryEstimate: "Delivered 14 days ago",
    isDemo: true,
  },
  {
    orderId: "ORD-103",
    customerName: "Ananya Patel",
    phoneLastFour: "1177",
    itemName: "Green Tea Face Wash + Toner",
    valueInr: 850,
    paymentMethod: PaymentMethod.COD,
    status: OrderStatus.PROCESSING,
    courier: null,
    deliveryEstimate: "Ordered 3 hours ago",
    isDemo: true,
  },
  {
    orderId: "ORD-104",
    customerName: "Karan Mehta",
    phoneLastFour: "5602",
    itemName: "Night Repair Cream",
    valueInr: 1250,
    paymentMethod: PaymentMethod.PREPAID,
    status: OrderStatus.DELIVERED,
    courier: "BlueDart BD-982377",
    deliveryEstimate: "Delivered 3 days ago",
    isDemo: true,
  },
  {
    orderId: "ORD-105",
    customerName: "Sneha Iyer",
    phoneLastFour: "7345",
    itemName: "Skincare Gift Box",
    valueInr: 2799,
    paymentMethod: PaymentMethod.PREPAID,
    status: OrderStatus.SHIPPED,
    courier: "Delhivery DL-441506",
    deliveryEstimate: "Expected in 2 days",
    isDemo: true,
  },
  {
    orderId: "ORD-106",
    customerName: "Imran Khan",
    phoneLastFour: "2468",
    itemName: "Rose Toner (glass bottle)",
    valueInr: 450,
    paymentMethod: PaymentMethod.COD,
    status: OrderStatus.DELIVERED,
    courier: "BlueDart BD-982410",
    deliveryEstimate: "Delivered yesterday",
    isDemo: true,
  },
];

export const DEFAULT_AGENT_SETTINGS = {
  id: "default",
  speed: 1.0,
  tone: "FRIENDLY" as const,
  voiceId: "sarah",
  language: "AUTO" as const,
  replyLength: "SHORT" as const,
  customInstructions: "",
};
