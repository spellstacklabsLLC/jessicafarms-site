import fs from 'fs';
import path from 'path';
import type Stripe from 'stripe';
import { PRODUCTS, HOT_HONEY_PRODUCT, HOT_HONEY_HOLIDAY_BUNDLE, HAMETOWN_HONEY_PRODUCT } from './constants';

export const MARKET15_CODE = 'MARKET15';
export const MARKET15_DISCOUNT_PERCENT = 15;
export const MARKET15_COUPON_ID = 'MARKET15_15PCT_OFF';
export const STANDARD_SHIPPING_CENTS = 999;

const DEFAULT_LEDGER_PATH = path.join(process.cwd(), '.data', 'promo-ledger.json');

export type PromoErrorCode =
  | 'INVALID_CODE'
  | 'CANNOT_COMBINE'
  | 'EMAIL_REQUIRED'
  | 'INVALID_EMAIL'
  | 'ALREADY_REDEEMED'
  | 'NOT_FIRST_TIME_CUSTOMER'
  | 'EMPTY_CART'
  | 'INVALID_CART';

export interface CustomerOrderRecord {
  email: string;
  orderCount: number;
  redeemedCodes: string[];
  sessionIds: string[];
  firstOrderAt: string;
  lastOrderAt: string;
}

interface PromoLedgerData {
  customers: Record<string, CustomerOrderRecord>;
}

export interface ServerCartItem {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  unitAmountCents: number;
  quantity: number;
}

export interface ServerCartPricing {
  items: ServerCartItem[];
  subtotalCents: number;
  hasFreeShippingBundle: boolean;
  shippingCents: number;
  totalBeforeDiscountCents: number;
}

export interface PromoValidationResult {
  valid: boolean;
  code?: string;
  discountPercent?: number;
  subtotalCents: number;
  discountCents: number;
  discountedSubtotalCents: number;
  shippingCents: number;
  totalCents: number;
  errorCode?: PromoErrorCode;
  message: string;
}

export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed.length > 254) return null;
  // Standard strict email format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmed)) return null;
  return trimmed;
}

export function normalizePromoCode(raw: unknown): {
  code: string;
  hasMultipleCodes: boolean;
} {
  if (typeof raw !== 'string') {
    return { code: '', hasMultipleCodes: false };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { code: '', hasMultipleCodes: false };
  }
  // Reject attempts to combine multiple promotional codes separated by commas, spaces, +, &, ;, /, |
  if (/[\s,+&;/|]+/.test(trimmed)) {
    return { code: '', hasMultipleCodes: true };
  }
  return { code: trimmed.toUpperCase(), hasMultipleCodes: false };
}

export function computeServerCartPricing(rawItems: unknown): ServerCartPricing {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('Your cart is empty.');
  }
  if (rawItems.length > 50) {
    throw new Error('Too many distinct line items in cart.');
  }

  const consolidated = new Map<string, ServerCartItem>();

  for (const rawItem of rawItems) {
    if (!rawItem || typeof rawItem !== 'object') {
      throw new Error('Invalid cart item payload.');
    }
    const id = typeof (rawItem as { id?: unknown }).id === 'string'
      ? (rawItem as { id: string }).id.trim()
      : '';
    const qtyRaw = Number((rawItem as { quantity?: unknown }).quantity);
    if (!id || !Number.isInteger(qtyRaw) || qtyRaw < 1 || qtyRaw > 100) {
      throw new Error('Invalid item quantity in cart.');
    }

    let resolved: Omit<ServerCartItem, 'quantity'> | null = null;

    if (id === HOT_HONEY_HOLIDAY_BUNDLE.id) {
      resolved = {
        id: HOT_HONEY_HOLIDAY_BUNDLE.id,
        name: `Jessica Farms ${HOT_HONEY_HOLIDAY_BUNDLE.name}`,
        description: HOT_HONEY_HOLIDAY_BUNDLE.description,
        imageUrl: HOT_HONEY_HOLIDAY_BUNDLE.imageUrl,
        unitAmountCents: Math.round(HOT_HONEY_HOLIDAY_BUNDLE.priceNumber * 100), // 3999
      };
    } else if (id === HOT_HONEY_PRODUCT.id || id === 'hot-honey-single') {
      resolved = {
        id: HOT_HONEY_PRODUCT.id,
        name: HOT_HONEY_PRODUCT.name,
        description: '12 oz jar — made with real honey, habanero & ghost peppers. Sweet heat with a serious kick.',
        imageUrl: HOT_HONEY_PRODUCT.imageUrl,
        unitAmountCents: Math.round(HOT_HONEY_PRODUCT.priceNumber * 100), // 1400
      };
    } else if (id === HAMETOWN_HONEY_PRODUCT.id) {
      resolved = {
        id: HAMETOWN_HONEY_PRODUCT.id,
        name: HAMETOWN_HONEY_PRODUCT.name,
        description: HAMETOWN_HONEY_PRODUCT.description,
        imageUrl: HAMETOWN_HONEY_PRODUCT.imageUrl,
        unitAmountCents: Math.round(HAMETOWN_HONEY_PRODUCT.priceNumber * 100), // 1400
      };
    } else {
      const catalogProduct = PRODUCTS.find((p) => p.id === id);
      if (!catalogProduct) {
        throw new Error(`Unknown product ID in cart: ${id}`);
      }
      resolved = {
        id: catalogProduct.id,
        name: catalogProduct.name,
        description: catalogProduct.description,
        imageUrl: catalogProduct.imageUrl,
        unitAmountCents: Math.round(catalogProduct.priceNumber * 100), // 1000
      };
    }

    const existing = consolidated.get(resolved.id);
    if (existing) {
      const nextQty = existing.quantity + qtyRaw;
      if (nextQty > 100) {
        throw new Error('Quantity exceeds maximum per item.');
      }
      existing.quantity = nextQty;
    } else {
      consolidated.set(resolved.id, { ...resolved, quantity: qtyRaw });
    }
  }

  const items = Array.from(consolidated.values());
  const subtotalCents = items.reduce(
    (sum, item) => sum + item.unitAmountCents * item.quantity,
    0
  );
  const hasFreeShippingBundle = items.some(
    (item) => item.id === HOT_HONEY_HOLIDAY_BUNDLE.id && item.quantity > 0
  );
  const shippingCents = hasFreeShippingBundle ? 0 : STANDARD_SHIPPING_CENTS;

  return {
    items,
    subtotalCents,
    hasFreeShippingBundle,
    shippingCents,
    totalBeforeDiscountCents: subtotalCents + shippingCents,
  };
}

function readLedger(ledgerPath: string = DEFAULT_LEDGER_PATH): PromoLedgerData {
  try {
    if (!fs.existsSync(ledgerPath)) {
      return { customers: {} };
    }
    const raw = fs.readFileSync(ledgerPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.customers && typeof parsed.customers === 'object') {
      return parsed as PromoLedgerData;
    }
  } catch (err) {
    console.error('Failed reading promo ledger:', err);
  }
  return { customers: {} };
}

function writeLedger(data: PromoLedgerData, ledgerPath: string = DEFAULT_LEDGER_PATH): void {
  try {
    const dir = path.dirname(ledgerPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmpPath = `${ledgerPath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, ledgerPath);
  } catch (err) {
    console.error('Failed writing promo ledger:', err);
  }
}

export function getCustomerRecord(
  email: string,
  ledgerPath: string = DEFAULT_LEDGER_PATH
): CustomerOrderRecord | null {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;
  const ledger = readLedger(ledgerPath);
  return ledger.customers[normalized] || null;
}

export function recordCompletedCustomerOrder(
  email: string,
  options: { sessionId?: string; usedMarket15?: boolean } = {},
  ledgerPath: string = DEFAULT_LEDGER_PATH
): CustomerOrderRecord | null {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;

  const ledger = readLedger(ledgerPath);
  const nowIso = new Date().toISOString();
  const existing = ledger.customers[normalized];

  // Idempotency check: if we already processed this exact Stripe sessionId, only ensure MARKET15 flag is set
  if (existing && options.sessionId && existing.sessionIds.includes(options.sessionId)) {
    if (options.usedMarket15 && !existing.redeemedCodes.includes(MARKET15_CODE)) {
      existing.redeemedCodes.push(MARKET15_CODE);
      existing.lastOrderAt = nowIso;
      writeLedger(ledger, ledgerPath);
    }
    return existing;
  }

  const nextRecord: CustomerOrderRecord = existing
    ? {
        ...existing,
        orderCount: existing.orderCount + 1,
        redeemedCodes:
          options.usedMarket15 && !existing.redeemedCodes.includes(MARKET15_CODE)
            ? [...existing.redeemedCodes, MARKET15_CODE]
            : [...existing.redeemedCodes],
        sessionIds: options.sessionId
          ? [...existing.sessionIds, options.sessionId]
          : [...existing.sessionIds],
        lastOrderAt: nowIso,
      }
    : {
        email: normalized,
        orderCount: 1,
        redeemedCodes: options.usedMarket15 ? [MARKET15_CODE] : [],
        sessionIds: options.sessionId ? [options.sessionId] : [],
        firstOrderAt: nowIso,
        lastOrderAt: nowIso,
      };

  ledger.customers[normalized] = nextRecord;
  writeLedger(ledger, ledgerPath);
  return nextRecord;
}

export async function checkCustomerEligibilityForMarket15(
  email: string,
  stripeClient?: Stripe | null,
  ledgerPath: string = DEFAULT_LEDGER_PATH
): Promise<{
  eligible: boolean;
  reason?: 'ALREADY_REDEEMED' | 'NOT_FIRST_TIME_CUSTOMER';
  message?: string;
}> {
  const normalized = normalizeEmail(email);
  if (!normalized) {
    return {
      eligible: false,
      reason: 'NOT_FIRST_TIME_CUSTOMER',
      message: 'Please enter a valid email address.',
    };
  }

  // 1. Check persistent server-side order & promo ledger first
  const localRecord = getCustomerRecord(normalized, ledgerPath);
  if (localRecord) {
    if (localRecord.redeemedCodes.includes(MARKET15_CODE)) {
      return {
        eligible: false,
        reason: 'ALREADY_REDEEMED',
        message:
          'You have already redeemed MARKET15. This offer is limited to one redemption per customer.',
      };
    }
    if (localRecord.orderCount > 0) {
      return {
        eligible: false,
        reason: 'NOT_FIRST_TIME_CUSTOMER',
        message:
          'MARKET15 is valid for first-time online customers only. Our records show a previous online order with this email.',
      };
    }
  }

  // 2. Verify live against Stripe history when Stripe is configured
  if (stripeClient) {
    try {
      const sessions = await stripeClient.checkout.sessions.list({
        customer_details: { email: normalized },
        limit: 25,
      });

      const paidSessions = sessions.data.filter(
        (s) => s.payment_status === 'paid'
      );

      if (paidSessions.length > 0) {
        const redeemedInStripe = paidSessions.some((s) => {
          if (s.metadata?.promo_code?.toUpperCase() === MARKET15_CODE) {
            return true;
          }
          return false;
        });

        // Sync back into local ledger for fast future checks
        for (const paid of paidSessions) {
          const usedCode =
            paid.metadata?.promo_code?.toUpperCase() === MARKET15_CODE;
          recordCompletedCustomerOrder(
            normalized,
            { sessionId: paid.id, usedMarket15: usedCode },
            ledgerPath
          );
        }

        if (redeemedInStripe) {
          return {
            eligible: false,
            reason: 'ALREADY_REDEEMED',
            message:
              'You have already redeemed MARKET15. This offer is limited to one redemption per customer.',
          };
        }

        return {
          eligible: false,
          reason: 'NOT_FIRST_TIME_CUSTOMER',
          message:
            'MARKET15 is valid for first-time online customers only. Our records show a previous online order with this email.',
        };
      }

      // Also check Stripe Customer records + succeeded PaymentIntents (catches older orders)
      const customers = await stripeClient.customers.list({
        email: normalized,
        limit: 5,
      });

      for (const customer of customers.data) {
        const intents = await stripeClient.paymentIntents.list({
          customer: customer.id,
          limit: 10,
        });
        const succeeded = intents.data.find((pi) => pi.status === 'succeeded');
        if (succeeded) {
          recordCompletedCustomerOrder(
            normalized,
            { sessionId: succeeded.id, usedMarket15: false },
            ledgerPath
          );
          return {
            eligible: false,
            reason: 'NOT_FIRST_TIME_CUSTOMER',
            message:
              'MARKET15 is valid for first-time online customers only. Our records show a previous online order with this email.',
          };
        }
      }
    } catch (stripeLookupError) {
      console.error('Stripe customer eligibility lookup warning:', stripeLookupError);
    }
  }

  return { eligible: true };
}

export async function validatePromoForOrder(params: {
  code: unknown;
  email: unknown;
  rawItems: unknown;
  stripeClient?: Stripe | null;
  ledgerPath?: string;
}): Promise<PromoValidationResult> {
  const { code, email, rawItems, stripeClient, ledgerPath = DEFAULT_LEDGER_PATH } = params;

  let pricing: ServerCartPricing;
  try {
    pricing = computeServerCartPricing(rawItems);
  } catch (err) {
    return {
      valid: false,
      subtotalCents: 0,
      discountCents: 0,
      discountedSubtotalCents: 0,
      shippingCents: 0,
      totalCents: 0,
      errorCode: 'INVALID_CART',
      message: err instanceof Error ? err.message : 'Your cart could not be verified.',
    };
  }

  const baseResult = {
    subtotalCents: pricing.subtotalCents,
    discountCents: 0,
    discountedSubtotalCents: pricing.subtotalCents,
    shippingCents: pricing.shippingCents,
    totalCents: pricing.totalBeforeDiscountCents,
  };

  const { code: normalizedCode, hasMultipleCodes } = normalizePromoCode(code);

  if (hasMultipleCodes) {
    return {
      ...baseResult,
      valid: false,
      errorCode: 'CANNOT_COMBINE',
      message: 'Promotional codes cannot be combined. Please enter one code only.',
    };
  }

  if (!normalizedCode) {
    return {
      ...baseResult,
      valid: false,
      errorCode: 'INVALID_CODE',
      message: 'Please enter a promotional code.',
    };
  }

  if (normalizedCode !== MARKET15_CODE) {
    return {
      ...baseResult,
      valid: false,
      errorCode: 'INVALID_CODE',
      message: `Promotional code "${normalizedCode}" is not valid. Please check your code and try again.`,
    };
  }

  const hasRawEmail = typeof email === 'string' && email.trim().length > 0;
  const normalizedEmail = normalizeEmail(email);

  if (!hasRawEmail) {
    return {
      ...baseResult,
      valid: false,
      errorCode: 'EMAIL_REQUIRED',
      message: 'Please enter your email address above so we can verify first-time customer eligibility.',
    };
  }

  if (!normalizedEmail) {
    return {
      ...baseResult,
      valid: false,
      errorCode: 'INVALID_EMAIL',
      message: 'Please enter a valid email address to verify your promotional code.',
    };
  }

  const eligibility = await checkCustomerEligibilityForMarket15(
    normalizedEmail,
    stripeClient,
    ledgerPath
  );

  if (!eligibility.eligible) {
    return {
      ...baseResult,
      valid: false,
      errorCode: eligibility.reason,
      message:
        eligibility.message ||
        'This promotional code cannot be applied to your order.',
    };
  }

  // Compute 15% discount strictly on the product subtotal (never shipping or taxes)
  const discountCents = Math.round(
    (pricing.subtotalCents * MARKET15_DISCOUNT_PERCENT) / 100
  );
  const discountedSubtotalCents = Math.max(0, pricing.subtotalCents - discountCents);
  const totalCents = discountedSubtotalCents + pricing.shippingCents;

  return {
    valid: true,
    code: MARKET15_CODE,
    discountPercent: MARKET15_DISCOUNT_PERCENT,
    subtotalCents: pricing.subtotalCents,
    discountCents,
    discountedSubtotalCents,
    shippingCents: pricing.shippingCents,
    totalCents,
    message:
      'MARKET15 applied — 15% off your product subtotal (shipping and taxes excluded).',
  };
}

export async function getOrCreateMarket15Coupon(
  stripeClient: Stripe
): Promise<string> {
  try {
    const existing = await stripeClient.coupons.retrieve(MARKET15_COUPON_ID);
    const isDeleted = Boolean((existing as unknown as { deleted?: boolean }).deleted);
    if (
      existing &&
      !isDeleted &&
      existing.valid &&
      existing.percent_off === MARKET15_DISCOUNT_PERCENT
    ) {
      return existing.id;
    }
  } catch {
    // Coupon does not exist yet
  }

  try {
    const created = await stripeClient.coupons.create({
      id: MARKET15_COUPON_ID,
      percent_off: MARKET15_DISCOUNT_PERCENT,
      duration: 'once',
      name: 'MARKET15 (15% Off First Online Order)',
    });
    return created.id;
  } catch {
    // Fallback if fixed ID was previously deleted in Stripe dashboard
    const created = await stripeClient.coupons.create({
      percent_off: MARKET15_DISCOUNT_PERCENT,
      duration: 'once',
      name: 'MARKET15 (15% Off First Online Order)',
    });
    return created.id;
  }
}
