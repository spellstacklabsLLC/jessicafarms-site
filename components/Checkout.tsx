import React, { useState, useEffect, useRef } from 'react';
import { Tag, CheckCircle2, AlertCircle, Mail, X } from 'lucide-react';
import { CartItem } from '../types';

interface CheckoutProps {
  items: CartItem[];
  onSuccess: () => void;
  onBack: () => void;
  onUpdateQuantity?: (productId: string, quantity: number) => void;
}

interface AppliedPromoState {
  code: string;
  discountPercent: number;
  subtotalCents: number;
  discountCents: number;
  discountedSubtotalCents: number;
  shippingCents: number;
  totalCents: number;
  message: string;
}

const Checkout: React.FC<CheckoutProps> = ({ items, onSuccess, onBack, onUpdateQuantity }) => {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromoState | null>(null);

  const emailInputRef = useRef<HTMLInputElement>(null);

  const totalBoxes = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalCents = items.reduce(
    (sum, item) => sum + Math.round(item.priceNumber * 100) * item.quantity,
    0
  );
  const subtotal = subtotalCents / 100;
  const hasItems = totalBoxes > 0;
  const hasFreeShippingBundle = items.some(
    (item) => item.id === 'hot-honey-holiday-bundle' && item.quantity > 0
  );
  const shippingCents = hasItems && !hasFreeShippingBundle ? 999 : 0;
  const SHIPPING_FEE = shippingCents / 100;

  const discountCents = appliedPromo
    ? Math.round((subtotalCents * appliedPromo.discountPercent) / 100)
    : 0;
  const discountAmount = discountCents / 100;
  const discountedSubtotal = Math.max(0, subtotalCents - discountCents) / 100;
  const total = Math.max(0, subtotalCents - discountCents + shippingCents) / 100;

  // Keep server-validated promo totals in sync if the customer adjusts cart quantities
  useEffect(() => {
    if (!hasItems) {
      setAppliedPromo(null);
      setPromoError(null);
      return;
    }

    if (!appliedPromo) return;

    let cancelled = false;
    const syncPromoTotals = async () => {
      try {
        const res = await fetch('/api/validate-promo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: appliedPromo.code,
            email: email.trim(),
            items: items.map((i) => ({ id: i.id, quantity: i.quantity })),
          }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (res.ok && data.valid) {
          setAppliedPromo(data);
        } else {
          setAppliedPromo(null);
          setPromoError(data.message || 'Promotional code is no longer valid for this order.');
        }
      } catch {
        // Ignore transient sync error while keeping existing discount state
      }
    };

    syncPromoTotals();
    return () => {
      cancelled = true;
    };
  }, [subtotalCents, shippingCents, hasItems]);

  const handleEmailChange = (nextEmail: string) => {
    setEmail(nextEmail);
    setError(null);
    if (appliedPromo) {
      setAppliedPromo(null);
      setPromoError('Email address changed — please click Apply again to re-verify your promotional code.');
    } else if (promoError) {
      setPromoError(null);
    }
  };

  const handleApplyPromo = async () => {
    setPromoError(null);
    setError(null);

    if (!hasItems) {
      setPromoError('Please add an item to your cart before applying a promotional code.');
      return;
    }

    const trimmedCode = promoInput.trim();
    if (!trimmedCode) {
      setPromoError('Please enter a promotional code.');
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setPromoError('Please enter your email address above first so we can verify your eligibility.');
      emailInputRef.current?.focus();
      return;
    }

    setPromoLoading(true);
    try {
      const response = await fetch('/api/validate-promo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: trimmedCode,
          email: trimmedEmail,
          items: items.map((i) => ({
            id: i.id,
            quantity: i.quantity,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.valid) {
        setAppliedPromo(null);
        setPromoError(data.message || 'Invalid promotional code.');
        if (data.errorCode === 'EMAIL_REQUIRED' || data.errorCode === 'INVALID_EMAIL') {
          emailInputRef.current?.focus();
        }
        return;
      }

      setAppliedPromo(data);
      setPromoInput(data.code || trimmedCode.toUpperCase());
      setPromoError(null);
    } catch {
      setPromoError('Could not validate promotional code right now. Please try again.');
    } finally {
      setPromoLoading(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput('');
    setPromoError(null);
    setError(null);
  };

  const handleStripeCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your email address before continuing to Stripe.');
      emailInputRef.current?.focus();
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      emailInputRef.current?.focus();
      return;
    }

    if (promoInput.trim() && !appliedPromo) {
      setError('Please click Apply to validate your promotional code, or clear the promotional code field to continue.');
      return;
    }

    setProcessing(true);

    try {
      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          promoCode: appliedPromo ? appliedPromo.code : undefined,
          items: items.map(i => ({
            id: i.id,
            quantity: i.quantity,
            name: i.name,
            description: i.description
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        if (data.errorCode) {
          setAppliedPromo(null);
          setPromoError(data.error || 'Promotional code could not be applied.');
        }
        throw new Error(data.error || 'Could not reach the farm server.');
      }

      // Redirect user to the secure Stripe-hosted checkout page
      window.location.href = data.url;
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-8 sm:py-10 px-4 font-sans antialiased text-stone-800">
      {/* Back button above card */}
      <div className="mb-6">
        <button
          type="button"
          onClick={onBack}
          className="text-forest/60 font-black uppercase text-[10px] tracking-widest hover:text-forest flex items-center gap-2 transition-colors cursor-pointer"
        >
          ← Back to Shop
        </button>
      </div>

      {/* Main Single Card Checkout Container */}
      <div className="bg-white p-5 sm:p-6 md:p-10 rounded-[2.25rem] sm:rounded-[3rem] shadow-2xl border border-forest/10 relative overflow-hidden">
        {/* Card brand indicators */}
        <div className="hidden sm:flex absolute top-0 right-0 p-6 gap-2">
          <div className="w-10 h-6 bg-stone-50 rounded-md border border-stone-100 flex items-center justify-center text-[8px] font-black opacity-40">VISA</div>
          <div className="w-10 h-6 bg-stone-50 rounded-md border border-stone-100 flex items-center justify-center text-[8px] font-black opacity-40">MC</div>
          <div className="w-10 h-6 bg-stone-50 rounded-md border border-stone-100 flex items-center justify-center text-[8px] font-black opacity-40">AMEX</div>
        </div>

        <h2 className="text-2xl md:text-3xl font-serif-modern font-black italic text-forest uppercase tracking-tight mb-6">Order Summary</h2>

        <form onSubmit={handleStripeCheckout} noValidate className="space-y-6">
          {/* Cart items list */}
          <div className="space-y-4 bg-stone-50/50 p-4 md:p-5 rounded-[2rem] border border-forest/5 shadow-inner">
            {items.map(item => (
              <div key={item.id} className="flex justify-between items-center gap-3 py-3.5 border-b border-forest/5 last:border-0">
                <div className="flex gap-3 sm:gap-4 items-center min-w-0">
                  <div className="relative shrink-0">
                    <img 
                      src={item.imageUrl} 
                      alt={item.name} 
                      className={`w-14 h-14 rounded-xl shadow-sm border border-honey/10 ${
                        item.id === 'hametown-honey'
                          ? 'object-contain object-center bg-[#10261c]'
                          : 'object-cover bg-amber-500/10'
                      }`}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="%23d9a520" stroke-width="2"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>';
                      }}
                    />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-black text-sm text-forest uppercase tracking-tight leading-snug">{item.name}</h4>
                    <p className="text-[10px] text-amber-600 font-sans uppercase tracking-wider font-extrabold mt-0.5">
                      {item.id === 'hot-honey-holiday-bundle'
                        ? 'Holiday 3-Bottle Bundle • $39.99 • Free Shipping'
                        : item.id === 'hametown-honey'
                        ? '1 lb Bottle • Pure Raw Local Honey • $14.00'
                        : item.id.includes('hot-honey') || item.priceNumber === 14
                        ? '12 oz Jar • Hot Honey • $14.00'
                        : 'Creamed Honey • $10.00'}
                    </p>
                    
                    {/* Quantity adjustments */}
                    {onUpdateQuantity && (
                      <div className="flex items-center gap-2 mt-1.5 bg-stone-100 rounded-lg p-0.5 w-fit">
                        <button 
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                          aria-label={`Decrease ${item.name} quantity`}
                          className="w-6 h-6 rounded bg-white hover:bg-stone-200 text-stone-600 font-black flex items-center justify-center text-xs transition-colors shadow-sm select-none cursor-pointer"
                        >
                          −
                        </button>
                        <span className="text-xs font-black px-1.5 min-w-4 text-center">{item.quantity}</span>
                        <button 
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                          aria-label={`Increase ${item.name} quantity`}
                          className="w-6 h-6 rounded bg-white hover:bg-stone-200 text-stone-600 font-black flex items-center justify-center text-xs transition-colors shadow-sm select-none cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-sans text-[9px] font-black uppercase text-stone-300 block tracking-widest leading-none">Selected</span>
                  <span className="font-serif-modern text-xs text-stone-600 font-black italic block mt-1">
                    {item.id === 'hot-honey-holiday-bundle'
                      ? `${item.quantity} Bundle${item.quantity > 1 ? 's' : ''} (${item.quantity * 3} Bottles)`
                      : item.id === 'hametown-honey'
                      ? `${item.quantity} Bottle${item.quantity > 1 ? 's' : ''}`
                      : `${item.quantity} Jar${item.quantity > 1 ? 's' : ''}`}
                  </span>
                </div>
              </div>
            ))}

            {/* Validation Banner */}
            <div className="pt-1">
              {totalBoxes === 0 ? (
                <div className="p-3 bg-amber-50 text-amber-800 text-xs rounded-[1.25rem] border border-amber-200/55 text-center font-black uppercase tracking-wider">
                  🛒 Your cart is empty. Please back up to select some honey!
                </div>
              ) : (
                <div className="p-3 bg-green-500/10 text-green-800 rounded-[1.25rem] border border-green-500/20 text-center font-black uppercase tracking-widest text-[9.5px]">
                  🎉 Ready for checkout! {totalBoxes} item{totalBoxes > 1 ? 's' : ''} in cart.
                </div>
              )}
            </div>
          </div>

          {/* Customer Email Address */}
          <div className="space-y-2">
            <label
              htmlFor="checkout-email"
              className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-forest"
            >
              <Mail className="w-3.5 h-3.5 text-[#d9a520]" />
              <span>Email Address</span>
              <span className="text-red-500">*</span>
            </label>
            <input
              ref={emailInputRef}
              id="checkout-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => handleEmailChange(e.target.value)}
              placeholder="you@example.com"
              className="w-full min-h-[46px] px-4 py-3 rounded-2xl border border-stone-300 bg-stone-50/70 text-base sm:text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#d9a520] focus:border-[#d9a520] transition-all"
            />
            <p className="text-[11px] text-stone-500 font-serif-modern italic">
              Used for your receipt, order confirmation, and promotional verification.
            </p>
          </div>

          {/* Promotional Code Section */}
          <div className="space-y-2.5 p-4 bg-stone-50/80 rounded-2xl border border-stone-200">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="checkout-promo"
                className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-forest"
              >
                <Tag className="w-3.5 h-3.5 text-[#d9a520]" />
                <span>Promotional Code</span>
              </label>
              <span className="text-[10px] font-serif-modern italic text-stone-400">
                Optional · 1 code per order
              </span>
            </div>

            {appliedPromo ? (
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                <div className="flex items-start gap-2.5 min-w-0">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-black text-xs uppercase tracking-wider text-emerald-900">
                        {appliedPromo.code}
                      </span>
                      <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                        -{appliedPromo.discountPercent}% Products
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-800 font-serif-modern italic mt-1 leading-snug">
                      15% off product subtotal applied (excludes shipping &amp; taxes). Cannot be combined.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRemovePromo}
                  aria-label="Remove promotional code"
                  className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>Remove</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="checkout-promo"
                  type="text"
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value);
                    if (promoError) setPromoError(null);
                    if (error) setError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      e.stopPropagation();
                      handleApplyPromo();
                    }
                  }}
                  placeholder="Enter promo code"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  disabled={promoLoading}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-stone-300 bg-white text-base sm:text-sm font-bold uppercase tracking-wider text-stone-800 placeholder:normal-case placeholder:font-normal placeholder:tracking-normal placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#d9a520] focus:border-[#d9a520] transition-all"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  disabled={promoLoading || !hasItems}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#1a4332] hover:bg-[#123023] disabled:bg-stone-300 disabled:cursor-not-allowed text-[#fdfcf8] text-xs font-black uppercase tracking-widest transition-all cursor-pointer shrink-0 shadow-sm active:scale-95"
                >
                  {promoLoading ? 'Checking...' : 'Apply'}
                </button>
              </div>
            )}

            {promoError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{promoError}</span>
              </div>
            )}
          </div>

          {/* Pricing Summary */}
          <div className="space-y-2.5 px-1">
            <div className="flex justify-between items-center text-sm">
              <span className="font-serif-modern italic text-stone-500">
                Subtotal ({totalBoxes} item{totalBoxes > 1 ? 's' : ''})
              </span>
              <span className="font-black text-forest">${subtotal.toFixed(2)}</span>
            </div>

            {appliedPromo && discountCents > 0 && (
              <>
                <div className="flex justify-between items-center text-sm text-emerald-700">
                  <span className="font-serif-modern italic font-semibold">
                    Promo Discount ({appliedPromo.code} · 15% Off Products)
                  </span>
                  <span className="font-black tabular-nums">-${discountAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-xs text-stone-500">
                  <span className="font-serif-modern italic">Discounted Product Subtotal</span>
                  <span className="font-bold text-stone-700 tabular-nums">${discountedSubtotal.toFixed(2)}</span>
                </div>
              </>
            )}

            <div className="flex justify-between items-center text-sm">
              <span className="font-serif-modern italic text-stone-500">
                {hasFreeShippingBundle ? 'Shipping (Holiday Bundle)' : 'Shipping (Flat Rate)'}
              </span>
              {hasFreeShippingBundle ? (
                <span className="font-black text-emerald-700 uppercase tracking-wider text-xs bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                  FREE
                </span>
              ) : (
                <span className="font-black text-forest">${SHIPPING_FEE.toFixed(2)}</span>
              )}
            </div>

            <div className="pt-4 mt-2 border-t-2 border-forest/10 flex justify-between items-center text-2xl">
              <span className="font-serif-modern italic text-stone-500">Total Due</span>
              <span className="font-black text-forest tabular-nums">${total.toFixed(2)}</span>
            </div>

            {appliedPromo && (
              <p className="text-[11px] text-stone-500 font-serif-modern italic text-right">
                Discount applies to product subtotal only; shipping and taxes are not discounted.
              </p>
            )}
          </div>

          {/* Secure details reminder */}
          <div className="p-4 md:p-5 bg-stone-50/90 rounded-2xl border border-stone-300 shadow-sm">
            <div className="flex gap-3 items-center">
              <span className="text-lg select-none filter drop-shadow bg-stone-100 p-1.5 rounded-lg flex items-center justify-center">🛡️</span>
              <p className="text-xs text-stone-700 font-serif-modern italic leading-relaxed text-left font-medium">
                Shipping address, phone number, and payment details are collected securely by Stripe on the next step.
              </p>
            </div>
          </div>

          {error && (
            <div role="alert" className="p-4 bg-red-50 text-red-600 text-xs rounded-xl border border-red-100 animate-in fade-in slide-in-from-top-2">
              <p className="font-bold mb-1">Checkout Notice:</p>
              <p>{error}</p>
            </div>
          )}

          {/* Checkout Button */}
          <div className="pt-2">
            <button 
              disabled={processing || !hasItems}
              type="submit" 
              className={`w-full py-5 rounded-2xl text-xs font-black uppercase tracking-[0.2em] text-white transition-all shadow-xl cursor-pointer
                ${(processing || !hasItems) ? 'bg-stone-300 cursor-not-allowed scale-95' : 'bg-forest hover:bg-forest/90 hover:-translate-y-1 active:scale-95'}`}
            >
              {processing ? (
                <span className="flex items-center justify-center gap-3">
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Connecting to Stripe...
                </span>
              ) : !hasItems ? (
                "Cart is Empty"
              ) : (
                `Proceed to Stripe ($${total.toFixed(2)})`
              )}
            </button>
          </div>

          {/* Boutique Small-Batch Processing Notice */}
          <div className="text-center pt-3 pb-1">
            <p className="text-[10px] md:text-[11px] text-stone-500 font-serif-modern italic opacity-80 leading-relaxed tracking-wide select-none">
              ✦ Packed fresh in small batches. Ships within 7–10 business days. ✦
            </p>
          </div>

          <div className="pt-4 border-t border-stone-100 flex flex-col items-center gap-2">
            <p className="text-[10px] text-center text-stone-500 font-typewriter uppercase tracking-widest max-w-sm leading-relaxed font-semibold">
              Your transaction is secure and encrypted. We trust Stripe to process payments safely.
            </p>
            <div className="flex gap-4 opacity-20 grayscale h-8 items-center">
              <img src="/assets/secure-lock.png" alt="Secure" className="h-full object-contain" referrerPolicy="no-referrer" onError={(e) => (e.target as HTMLImageElement).style.display = 'none'} />
              <img src="/assets/secure-shield.png" alt="Shield" className="h-full object-contain" referrerPolicy="no-referrer" onError={(e) => (e.target as HTMLImageElement).style.display = 'none'} />
              <img src="/assets/secure-check.png" alt="Check" className="h-full object-contain" referrerPolicy="no-referrer" onError={(e) => (e.target as HTMLImageElement).style.display = 'none'} />
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Checkout;

