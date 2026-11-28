import type {
  DeliveryType,
  ModerationStatus,
  OrderStatus,
  PaymentMethod,
  Unit,
  VehicleType,
} from "@prisma/client";

export const UNIT_LABELS: Record<Unit, string> = {
  PIECE: "шт",
  M2: "м²",
  M3: "м³",
  LM: "п.м.",
  KG: "кг",
  T: "т",
  BAG: "мешок",
  PACK: "упаковка",
  PALLET: "паллета",
};

export const UNITS = Object.keys(UNIT_LABELS) as Unit[];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: "Новый",
  CONFIRMED: "Подтверждён поставщиком",
  SHIPPING: "Готов к отгрузке / В пути",
  COMPLETED: "Выполнен",
  CANCELLED: "Отменён",
};

/** Допустимые переходы статусов для поставщика */
export const ORDER_STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  NEW: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPING", "CANCELLED"],
  SHIPPING: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  NEW: "bg-blue-100 text-blue-800",
  CONFIRMED: "bg-indigo-100 text-indigo-800",
  SHIPPING: "bg-amber-100 text-amber-800",
  COMPLETED: "bg-green-100 text-green-800",
  CANCELLED: "bg-zinc-200 text-zinc-700",
};

export const DELIVERY_LABELS: Record<DeliveryType, string> = {
  pickup: "Самовывоз",
  delivery: "Доставка",
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  ON_RECEIPT: "Оплата при получении",
  INVOICE: "Безналичный расчёт по счёту",
};

export const MODERATION_LABELS: Record<ModerationStatus, string> = {
  PENDING: "На модерации",
  APPROVED: "Одобрен",
  REJECTED: "Отклонён",
};
