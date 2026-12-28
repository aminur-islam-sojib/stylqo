import { NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/validators/checkout.schema";
import { normalizeBDPhone } from "@/lib/format";
import { checkRateLimit } from "@/lib/rate-limit";
import { getCurrentUser } from "@/server/auth/guards";
import {
  createCodOrder,
  hashIp,
  OrderError,
} from "@/server/services/order.service";

const CHECKOUT_FIELD_LABELS: Record<string, string> = {
  customerName: "Full name",
  phone: "Mobile number",
  altPhone: "Alternate phone",
  email: "Email",
  district: "District",
  area: "Area",
  address: "Full address",
  customerNote: "Delivery note",
  shippingZoneId: "Delivery zone",
  couponCode: "Coupon code",
  items: "Cart",
  website: "Request",
};

function getCheckoutFieldLabel(path: PropertyKey[]): string {
  const [root, index, field] = path;
  if (root === "items") {
    if (typeof index === "number") {
      if (field === "qty") return `Item ${index + 1} quantity`;
      if (field === "variantId") return `Item ${index + 1} product`;
      return `Item ${index + 1}`;
    }
    return CHECKOUT_FIELD_LABELS.items;
  }

  return typeof root === "string"
    ? (CHECKOUT_FIELD_LABELS[root] ?? "Checkout details")
    : "Checkout details";
}

function getExpectedValueLabel(expected: string): string {
  switch (expected) {
    case "number":
      return "a number";
    case "string":
      return "text";
    case "array":
      return "a list";
    case "boolean":
      return "true or false";
    default:
      return "a valid value";
  }
}

function getClientIp(req: Request): string | null {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || null;
  return req.headers.get("x-real-ip") ?? null;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      {
        error: "The order request is invalid. Refresh checkout and try again.",
      },
      { status: 400 },
    );
  }

  const parsed = checkoutSchema.safeParse(body);

  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => {
      const field = getCheckoutFieldLabel(issue.path);
      let message: string;

      if (issue.code === "invalid_type") {
        message =
          issue.input === undefined
            ? `${field} is required.`
            : `${field} must be ${getExpectedValueLabel(issue.expected)}.`;
      } else {
        message = issue.message.toLowerCase().startsWith(field.toLowerCase())
          ? issue.message
          : `${field}: ${issue.message}`;
      }

      return { field, message };
    });

    return NextResponse.json(
      {
        error: issues.map((issue) => issue.message).join("\n"),
        issues,
      },
      { status: 400 },
    );
  }

  // Honeypot check: bots often fill hidden fields
  if (parsed.data.website) {
    return NextResponse.json(
      { error: "Unable to process order" },
      { status: 400 },
    );
  }

  const clientIp = getClientIp(req);
  const ipHash = hashIp(clientIp) ?? "unknown";
  const normalizedPhone = normalizeBDPhone(parsed.data.phone);

  // Rate limit by IP and phone number (prevents COD spam floods)
  const [ipLimit, phoneLimit] = await Promise.all([
    checkRateLimit({
      key: `rl:order:ip:${ipHash}`,
      limit: 5,
      windowSec: 600, // 5 orders / 10 min per IP
    }),
    checkRateLimit({
      key: `rl:order:phone:${normalizedPhone}`,
      limit: 3,
      windowSec: 600, // 3 orders / 10 min per phone
    }),
  ]);

  if (!ipLimit.allowed || !phoneLimit.allowed) {
    const retryAfter = Math.max(
      ipLimit.retryAfterSec,
      phoneLimit.retryAfterSec,
    );
    return NextResponse.json(
      { error: "Too many order attempts. Please try again in a few minutes." },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfter) },
      },
    );
  }

  try {
    const user = await getCurrentUser();
    const order = await createCodOrder(parsed.data, {
      userId: user?.id ?? null,
      ipAddress: clientIp,
    });

    return NextResponse.json(order, { status: 201 });
  } catch (err) {
    if (err instanceof OrderError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode },
      );
    }
    console.error("COD order creation failed:", err);
    return NextResponse.json(
      { error: "Could not place your order. Please try again." },
      { status: 500 },
    );
  }
}
