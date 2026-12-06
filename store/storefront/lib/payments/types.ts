// Shared payment types. A payment provider turns a server-priced order into a redirect URL,
// and later turns the reference that comes back on /thank-you into a verified order summary.
//
// Seam for later work: PayPal (owned by the payments agent) is added as another
// PaymentProvider in this folder and picked in `index.ts`. Nothing outside lib/payments needs to change.

export type PaymentProviderId = "stripe" | "mock";

export type PricedLine = {
  variantId: string;
  productTitle: string;
  variantTitle: string;
  quantity: number;
  isGift: boolean;
  unitPricePence: number;
  lineTotalPence: number;
};

export type ShippingAddress = {
  name: string;
  line1: string;
  line2?: string;
  town: string;
  postcode: string;
  country: "GB";
};

/** An order whose every price was computed on the server from the catalog and shipping rules. */
export type PricedOrder = {
  email: string;
  address: ShippingAddress;
  marketingConsent: boolean;
  lines: PricedLine[];
  subtotalPence: number;
  shippingPence: number;
  shippingMethod: string;
  totalPence: number;
  currency: "GBP";
};

/** What /thank-you shows once the provider has confirmed payment. */
export type OrderSummary = {
  orderId: string;
  provider: PaymentProviderId;
  email: string | null;
  lines: { variantId: string | null; title: string; variantTitle: string; quantity: number; isGift: boolean; amountPence: number }[];
  subtotalPence: number;
  shippingPence: number;
  totalPence: number;
  shipTo: { name: string; town: string; postcode: string } | null;
};

export type ConfirmResult =
  | { status: "paid"; order: OrderSummary }
  | { status: "unpaid" | "not_found"; message: string };

export type PaymentProvider = {
  id: PaymentProviderId;
  /** Creates the payment and returns where to send the shopper next. */
  createCheckout(order: PricedOrder, ctx: { origin: string }): Promise<{ redirectUrl: string }>;
  /** Verifies a returning reference (e.g. a Stripe Checkout Session id) on the server. */
  confirm(reference: string): Promise<ConfirmResult>;
};
