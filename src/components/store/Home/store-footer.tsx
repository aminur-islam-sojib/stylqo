import Link from "next/link";
import { cacheLife } from "next/cache";
import { Logo } from "@/components/shared/logo";

async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

interface StoreFooterProps {
  tagline?: string | null;
  supportPhone?: string | null;
  supportEmail?: string | null;
  whatsappNumber?: string | null;
}

export function StoreFooter({
  tagline,
  supportPhone,
  supportEmail,
  whatsappNumber,
}: StoreFooterProps) {
  return (
    <footer className=" border-t border-border bg-[#F8F8F8]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 md:grid-cols-3 lg:px-8">
        <div className="space-y-3">
          <Logo size="md" />
          <p className="max-w-xs text-sm text-taupe">
            {tagline ?? "Everyday refined essentials."}
          </p>
          <p className="inline-block rounded-full border border-border bg-white px-3 py-1 text-xs font-medium text-espresso">
            Cash on Delivery Nationwide
          </p>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-espresso">
            Quick Links
          </h3>
          <ul className="space-y-2 text-sm text-taupe">
            <li>
              <Link href="/shop" className="hover:text-espresso">
                Shop All
              </Link>
            </li>
            <li>
              <Link href="/track-order" className="hover:text-espresso">
                Track Order
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className="hover:text-espresso">
                Wishlist
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-espresso">
                My Account
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-espresso">
            Support
          </h3>
          <ul className="space-y-2 text-sm text-taupe">
            {supportPhone ? <li>Phone: {supportPhone}</li> : null}
            {whatsappNumber ? (
              <li>
                <a
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-espresso"
                >
                  WhatsApp Support
                </a>
              </li>
            ) : null}
            {supportEmail ? <li>{supportEmail}</li> : null}
          </ul>
        </div>
      </div>

      <div className="border-t border-border px-4 py-5 text-center text-xs text-taupe">
        © <CurrentYear /> STYLQO. All rights reserved.
      </div>
    </footer>
  );
}
