export interface CheckoutLinkItem {
  quantity: number;
  priceCents: number;
  description: string;
}

export interface CreateCheckoutInput {
  orderNsu: string;
  items: CheckoutLinkItem[];
  redirectUrl: string;
  webhookUrl: string;
  customer?: {
    name?: string | undefined;
    email?: string | undefined;
  };
}

export interface CreateCheckoutResult {
  checkoutUrl: string;
  slug: string | null;
}

export interface CheckPaymentInput {
  orderNsu: string;
  transactionNsu: string;
  slug: string;
}

export interface CheckPaymentResult {
  success: boolean;
  paid: boolean;
  amountCents: number | null;
  paidAmountCents: number | null;
  installments: number | null;
  captureMethod: string | null;
  receiptUrl: string | null;
  raw: Record<string, unknown>;
}

export interface PaymentGateway {
  readonly name: string;
  isConfigured(): boolean;
  createCheckoutLink(input: CreateCheckoutInput): Promise<CreateCheckoutResult>;
  checkPayment(input: CheckPaymentInput): Promise<CheckPaymentResult>;
}

export class InfinitePayGateway implements PaymentGateway {
  readonly name = "infinitepay";

  private get apiKey(): string | undefined {
    return process.env["INFINITEPAY_API_KEY"];
  }

  private get handle(): string | undefined {
    return process.env["INFINITEPAY_HANDLE"];
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.handle);
  }

  async createCheckoutLink(input: CreateCheckoutInput): Promise<CreateCheckoutResult> {
    if (!this.apiKey || !this.handle) {
      throw new Error("INFINITEPAY_NOT_CONFIGURED");
    }

    const res = await fetch("https://api.checkout.infinitepay.io/links", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": this.apiKey,
      },
      body: JSON.stringify({
        handle: this.handle,
        order_nsu: input.orderNsu,
        items: input.items.map((it) => ({
          quantity: it.quantity,
          price: it.priceCents,
          description: it.description.slice(0, 120),
        })),
        redirect_url: input.redirectUrl,
        webhook_url: input.webhookUrl,
        webhook: {
          url: input.webhookUrl,
          events: ["paid", "refunded"],
        },
        options: {
          single_payment: true,
        },
        ...(input.customer?.email || input.customer?.name
          ? {
              customer: {
                ...(input.customer.name ? { name: input.customer.name } : {}),
                ...(input.customer.email ? { email: input.customer.email } : {}),
              },
            }
          : {}),
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`InfinitePay erro (${res.status}): ${text.slice(0, 200)}`);
    }

    const data = (await res.json()) as { url?: string; checkout_url?: string; slug?: string };
    const checkoutUrl = data.url || data.checkout_url;
    if (!checkoutUrl) {
      throw new Error("InfinitePay não retornou a URL de checkout.");
    }

    return {
      checkoutUrl,
      slug: data.slug ?? null,
    };
  }

  async checkPayment(input: CheckPaymentInput): Promise<CheckPaymentResult> {
    if (!this.handle) {
      throw new Error("INFINITEPAY_NOT_CONFIGURED");
    }

    const res = await fetch("https://api.checkout.infinitepay.io/payment_check", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(this.apiKey ? { "X-Api-Key": this.apiKey } : {}),
      },
      body: JSON.stringify({
        handle: this.handle,
        order_nsu: input.orderNsu,
        transaction_nsu: input.transactionNsu,
        slug: input.slug,
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`InfinitePay payment_check erro (${res.status}): ${text.slice(0, 200)}`);
    }

    const raw = (await res.json()) as Record<string, unknown>;
    return {
      success: raw["success"] === true,
      paid: raw["paid"] === true,
      amountCents: typeof raw["amount"] === "number" ? raw["amount"] : null,
      paidAmountCents: typeof raw["paid_amount"] === "number" ? raw["paid_amount"] : null,
      installments: typeof raw["installments"] === "number" ? raw["installments"] : null,
      captureMethod: typeof raw["capture_method"] === "string" ? raw["capture_method"] : null,
      receiptUrl: typeof raw["receipt_url"] === "string" ? raw["receipt_url"] : null,
      raw,
    };
  }
}

export function getPaymentGateway(): PaymentGateway {
  return new InfinitePayGateway();
}
