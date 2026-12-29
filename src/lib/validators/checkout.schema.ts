import { z } from "zod";
import { MAX_CART_LINES, MAX_QTY_PER_VARIANT } from "@/lib/order-rules";

export const bdPhoneRegex = /^(\+?88)?01[3-9]\d{8}$/;

export const checkoutItemSchema = z.object({
  variantId: z.string().min(1, "Product variant is required."),
  qty: z
    .number({ error: "Enter a valid item quantity." })
    .int("Quantity must be a whole number.")
    .min(1, "Enter at least one item.")
    .max(
      MAX_QTY_PER_VARIANT,
      `You can order at most ${MAX_QTY_PER_VARIANT} of this item.`,
    ),
});

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required").max(100),
  phone: z
    .string()
    .trim()
    .regex(
      bdPhoneRegex,
      "Enter a valid Bangladesh mobile number (01XXXXXXXXX)",
    ),
  altPhone: z
    .string()
    .trim()
    .regex(bdPhoneRegex, "Enter a valid alternate phone number")
    .optional()
    .or(z.literal("")),
  email: z.string().trim().email("Invalid email").optional().or(z.literal("")),
  district: z.string().trim().min(2, "District is required").max(60),
  area: z.string().trim().max(80).optional(),
  address: z
    .string()
    .trim()
    .min(8, "Please provide full delivery address")
    .max(400),
  customerNote: z.string().trim().max(300).optional(),
  shippingZoneId: z.string().min(1, "Select a delivery zone"),
  couponCode: z.string().trim().max(32).optional(),
  items: z
    .array(checkoutItemSchema)
    .min(1, "Cart cannot be empty")
    .max(
      MAX_CART_LINES,
      `You can order at most ${MAX_CART_LINES} items per order`,
    ),
  // Anti-spam honeypot (must stay empty)
  website: z.string().max(0).optional(),
});

export const trackOrderSchema = z.object({
  orderNo: z.string().trim().min(3, "Order number is required"),
  phone: z
    .string()
    .trim()
    .regex(bdPhoneRegex, "Enter the phone number used on the order"),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type TrackOrderInput = z.infer<typeof trackOrderSchema>;
