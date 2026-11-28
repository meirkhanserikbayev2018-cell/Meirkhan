import { requireRole } from "@/lib/auth";
import { CheckoutForm } from "./checkout-form";

export const metadata = { title: "Оформление заказа" };

export default async function CheckoutPage() {
  const user = await requireRole("buyer", "seller", "admin");
  return <CheckoutForm defaults={{ name: user.name, phone: user.phone ?? "" }} />;
}
