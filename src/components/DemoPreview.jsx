import React, { useState, useMemo } from 'react';
import {
  UtensilsCrossed,
  ShoppingCart,
  Calendar,
  MapPin,
  Phone,
  Mail,
  Star,
  User,
  Truck,
  CreditCard,
  ShieldCheck,
  Search,
  Heart,
  GraduationCap,
  BookOpen,
  ClipboardCheck,
  Award,
  Stethoscope,
  Clock,
  FileText,
  Briefcase,
  CheckCircle2,
  ArrowRight,
  Monitor,
  Tablet,
  Smartphone,
  Sparkles,
  Plus,
  Minus,
  Trash2,
  BarChart3,
  Layers,
  Bell,
} from 'lucide-react';
import StatusBadge from './StatusBadge';

/**
 * Dynamic, interactive DEMO WEBSITE preview.
 * IMPORTANT: Strictly a pre-development prototype reflecting accepted features only.
 * Not deployed or published.
 */

const RESTAURANT_MENU = [
  { id: 'd1', name: 'Smoked Butter Chicken', category: 'Mains', price: 420, tag: 'Chef Special', grad: 'from-orange-500 via-amber-500 to-red-500' },
  { id: 'd2', name: 'Malabar Prawn Curry', category: 'Mains', price: 540, tag: 'Coastal', grad: 'from-amber-500 via-orange-600 to-rose-600' },
  { id: 'd3', name: 'Truffle Garlic Naan', category: 'Breads', price: 160, tag: 'Bestseller', grad: 'from-yellow-500 via-amber-500 to-orange-400' },
  { id: 'd4', name: 'Charred Paneer Tikka', category: 'Starters', price: 320, tag: 'Veg', grad: 'from-emerald-500 via-teal-500 to-cyan-600' },
  { id: 'd5', name: 'Saffron Rose Rasmalai', category: 'Desserts', price: 240, tag: 'Sweet', grad: 'from-pink-500 via-rose-400 to-amber-400' },
  { id: 'd6', name: 'Cold Brew Tonic', category: 'Drinks', price: 190, tag: 'New', grad: 'from-slate-700 via-stone-700 to-amber-700' },
];

const ECOMM_PRODUCTS = [
  { id: 'p1', name: 'Nomad Saddle Tote', cat: 'Bags', price: 4890, grad: 'from-amber-700 via-orange-800 to-stone-900' },
  { id: 'p2', name: 'Minimalist Bifold Wallet', cat: 'Wallets', price: 1690, grad: 'from-stone-700 via-neutral-800 to-slate-900' },
  { id: 'p3', name: 'Heritage Field Belt', cat: 'Belts', price: 1950, grad: 'from-amber-600 via-amber-800 to-stone-900' },
  { id: 'p4', name: 'Studio Desk Folio', cat: 'Accessories', price: 2890, grad: 'from-slate-700 via-blue-900 to-slate-900' },
];

export default function DemoPreview({ project, compact = false, defaultDevice = 'desktop' }) {
  const [device, setDevice] = useState(defaultDevice);
  const [cart, setCart] = useState([]);
  const [reservedMsg, setReservedMsg] = useState('');
  const [resForm, setResForm] = useState({ date: '2026-12-30', time: '7:30 PM', guests: '4' });
  const [loginOpen, setLoginOpen] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [activeCat, setActiveCat] = useState('All');
  const [wishlist, setWishlist] = useState([]);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [bookedDoctor, setBookedDoctor] = useState(null);

  const config = project?.demoConfig || {};
  const accent = config.accentColor || '#2563EB';
  const brandName = config.brandName || project?.name || 'Demo Project';
  const tagline = config.tagline || 'Interactive pre-development website preview';
  const ctaLabel = config.heroCta || 'Explore Now';

  const acceptedKeys = useMemo(() => {
    const accepted = (project?.features || []).filter((f) => f.status === 'accepted');
    return new Set(accepted.map((f) => f.key));
  }, [project?.features]);

  const acceptedFeatures = useMemo(
    () => (project?.features || []).filter((f) => f.status === 'accepted'),
    [project?.features]
  );

  const has = (key) => acceptedKeys.has(key);

  const addToCart = (item) => {
    setOrderPlaced(false);
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id);
      if (existing) {
        return prev.map((c) => (c.id === item.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, qty: Math.max(0, c.qty + delta) } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const widthClass =
    device === 'mobile'
      ? 'max-w-[390px]'
      : device === 'tablet'
      ? 'max-w-[768px]'
      : 'max-w-full';

  // Render category-specific demo website
  const renderRestaurant = () => {
    const cats = ['All', 'Mains', 'Starters', 'Breads', 'Desserts', 'Drinks'];
    const dishes = activeCat === 'All' ? RESTAURANT_MENU : RESTAURANT_MENU.filter((d) => d.category === activeCat);
    const showOrdering = has('online_ordering');
    const showReservation = has('table_reservations');
    const showLogin = has('customer_login');
    const showPayments = has('online_payments');
    const showTracking = has('order_tracking');
    const showFeedback = has('customer_feedback');
    const showAdmin = has('admin_dashboard') || has('menu_management');

    return (
      <div className="bg-white text-slate-900">
        {/* Restaurant Nav */}
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-white/95 px-5 py-3 backdrop-blur">
          <div className="flex items-center gap-2 font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg text-white" style={{ backgroundColor: accent }}>
              <UtensilsCrossed className="h-4 w-4" />
            </span>
            <span className="text-sm">{brandName}</span>
          </div>
          <nav className="flex items-center gap-3 text-xs font-medium text-slate-600">
            <span>Menu</span>
            {showReservation && <span>Reserve</span>}
            {showTracking && <span>Track</span>}
            {showLogin && (
              <button
                onClick={() => setLoginOpen((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 hover:bg-slate-50"
              >
                <User className="h-3 w-3" /> Login
              </button>
            )}
            {showOrdering && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-white"
                style={{ backgroundColor: accent }}
              >
                <ShoppingCart className="h-3 w-3" /> {cartCount}
              </span>
            )}
          </nav>
        </header>

        {/* Simulated login dropdown */}
        {loginOpen && showLogin && (
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-slate-700">Demo Diner Account:</strong>
              <input className="rounded-lg border border-slate-200 bg-white px-2.5 py-1" placeholder="Phone or email" />
              <button
                onClick={() => setLoginOpen(false)}
                className="rounded-lg px-3 py-1 font-semibold text-white"
                style={{ backgroundColor: accent }}
              >
                Continue (Demo)
              </button>
            </div>
          </div>
        )}

        {/* Hero */}
        <section
          className="relative overflow-hidden px-6 py-12 text-white"
          style={{
            background: `linear-gradient(135deg, #0F172A 0%, ${accent} 100%)`,
          }}
        >
          <div className="max-w-lg">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold backdrop-blur">
              <Sparkles className="h-3 w-3" /> Fresh Seasonal Kitchen · {config.location || 'Bengaluru'}
            </span>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight">
              {brandName}
            </h2>
            <p className="mt-2 text-sm text-white/85">{tagline}</p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-sm hover:bg-slate-100"
              >
                {ctaLabel}
              </button>
              {showReservation && (
                <button className="rounded-xl border border-white/40 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur hover:bg-white/20">
                  Book a Table
                </button>
              )}
            </div>
          </div>
          {showAdmin && (
            <div className="mt-6 inline-flex items-center gap-2 rounded-lg bg-black/30 px-3 py-1.5 text-[11px] text-white/90">
              <Layers className="h-3.5 w-3.5 text-cyan-300" />
              Staff Admin &amp; Menu Management Module Included (Backend Scope)
            </div>
          )}
        </section>

        {/* Food Menu */}
        <section className="px-5 py-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Signature Menu</h3>
              <p className="text-xs text-slate-500">Prepared fresh daily · Sample placeholder items</p>
            </div>
            <div className="flex flex-wrap gap-1">
              {cats.map((c) => (
                <button
                  key={c}
                  onClick={() => setActiveCat(c)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    activeCat === c
                      ? 'text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                  style={activeCat === c ? { backgroundColor: accent } : undefined}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className={`mt-4 grid gap-3 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {dishes.map((dish) => (
              <div key={dish.id} className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-xs">
                <div className={`relative flex h-24 items-end bg-gradient-to-br p-3 ${dish.grad}`}>
                  <span className="rounded-md bg-black/35 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
                    {dish.tag}
                  </span>
                </div>
                <div className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900">{dish.name}</h4>
                    <span className="text-xs font-extrabold text-slate-800">₹{dish.price}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">{dish.category}</p>
                  {showOrdering && (
                    <button
                      onClick={() => addToCart(dish)}
                      className="mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                      style={{ backgroundColor: accent }}
                    >
                      <Plus className="h-3.5 w-3.5" /> Add to Order
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Online Ordering Cart Drawer Summary */}
        {showOrdering && (
          <section className="mx-5 mb-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between">
              <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ShoppingCart className="h-4 w-4" style={{ color: accent }} />
                Online Order Cart ({cartCount})
              </h4>
              <span className="text-sm font-extrabold">₹{cartTotal}</span>
            </div>
            {cart.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">Click &ldquo;Add to Order&rdquo; on any dish above to test the interactive ordering flow.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs">
                    <span className="font-medium text-slate-800">{item.name}</span>
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateQty(item.id, -1)} className="rounded bg-slate-100 p-0.5 hover:bg-slate-200">
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-4 text-center font-bold">{item.qty}</span>
                      <button onClick={() => updateQty(item.id, 1)} className="rounded bg-slate-100 p-0.5 hover:bg-slate-200">
                        <Plus className="h-3 w-3" />
                      </button>
                      <span className="w-12 text-right font-semibold">₹{item.price * item.qty}</span>
                      <button onClick={() => updateQty(item.id, -item.qty)} className="text-red-400 hover:text-red-600">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  onClick={() => {
                    setOrderPlaced(true);
                    setCart([]);
                  }}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold text-white"
                  style={{ backgroundColor: accent }}
                >
                  {showPayments ? <CreditCard className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  {showPayments ? `Pay ₹${cartTotal} via UPI / Card (Demo)` : `Place Demo Order (₹${cartTotal})`}
                </button>
              </div>
            )}
            {orderPlaced && (
              <div className="mt-3 rounded-lg bg-green-50 p-2.5 text-xs font-medium text-green-700">
                ✓ Demo order received! {showTracking ? 'Track preparation progress below.' : 'Estimated prep time: 25 min.'}
              </div>
            )}
          </section>
        )}

        {/* Order Tracking Widget */}
        {showTracking && (
          <section className="mx-5 mb-6 rounded-2xl border border-cyan-200 bg-cyan-50/40 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-bold text-slate-900">
                <Truck className="h-4 w-4 text-cyan-600" /> Live Order Tracking
              </span>
              <span className="font-mono text-[11px] text-cyan-700">ORD-#2491</span>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-1.5 text-center text-[10px] font-semibold">
              {['Confirmed', 'Preparing', 'On the Way', 'Delivered'].map((step, i) => (
                <div key={step}>
                  <div
                    className={`mx-auto mb-1 h-1.5 rounded-full ${i <= 1 ? '' : 'bg-slate-200'}`}
                    style={i <= 1 ? { backgroundColor: accent } : undefined}
                  />
                  <span className={i <= 1 ? 'text-slate-900' : 'text-slate-400'}>{step}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Table Reservation */}
        {showReservation && (
          <section className="mx-5 mb-6 rounded-2xl border border-slate-200 bg-white p-4">
            <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Calendar className="h-4 w-4" style={{ color: accent }} />
              Reserve a Table
            </h4>
            <div className={`mt-3 grid gap-2 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-3'}`}>
              <input
                type="date"
                value={resForm.date}
                onChange={(e) => setResForm((p) => ({ ...p, date: e.target.value }))}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
              />
              <select
                value={resForm.time}
                onChange={(e) => setResForm((p) => ({ ...p, time: e.target.value }))}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
              >
                <option>6:30 PM</option>
                <option>7:30 PM</option>
                <option>8:30 PM</option>
                <option>9:15 PM</option>
              </select>
              <select
                value={resForm.guests}
                onChange={(e) => setResForm((p) => ({ ...p, guests: e.target.value }))}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
              >
                <option value="2">2 Guests</option>
                <option value="4">4 Guests</option>
                <option value="6">6 Guests</option>
                <option value="8">8 Guests</option>
              </select>
            </div>
            <button
              onClick={() => setReservedMsg(`Table for ${resForm.guests} held on ${resForm.date} at ${resForm.time} (Demo).`)}
              className="mt-3 rounded-lg px-4 py-1.5 text-xs font-bold text-white"
              style={{ backgroundColor: accent }}
            >
              Confirm Table Request
            </button>
            {reservedMsg && <p className="mt-2 text-xs font-medium text-green-700">✓ {reservedMsg}</p>}
          </section>
        )}

        {/* Feedback */}
        {showFeedback && (
          <section className="mx-5 mb-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" /> Diner Reviews
            </h4>
            <p className="mt-2 text-xs italic text-slate-600">
              &ldquo;Warm ambiance, incredible coastal flavors, and weekend booking was effortless.&rdquo; — Priya S. (4.9 ★)
            </p>
            <button
              onClick={() => setFeedbackSent(true)}
              className="mt-2 text-[11px] font-semibold underline"
              style={{ color: accent }}
            >
              {feedbackSent ? 'Thanks! Demo feedback recorded.' : 'Leave a quick review'}
            </button>
          </section>
        )}

        {/* Footer / Contact */}
        <footer className="bg-slate-900 px-5 py-6 text-xs text-slate-300">
          <div className="flex flex-wrap justify-between gap-4">
            <div>
              <div className="text-sm font-bold text-white">{brandName}</div>
              <p className="mt-1 flex items-center gap-1.5 text-slate-400">
                <MapPin className="h-3.5 w-3.5" /> {config.location || 'Bengaluru, India'}
              </p>
            </div>
            <div className="space-y-1 text-slate-400">
              <div className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" /> {config.contactPhone || '+91 98000 00000'}
              </div>
              <div className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" /> {config.contactEmail || 'hello@example.com'}
              </div>
            </div>
          </div>
        </footer>
      </div>
    );
  };

  const renderEcommerce = () => {
    const showCart = has('shopping_cart');
    const showLogin = has('customer_login');
    const showPayment = has('payment_gateway');
    const showWishlist = has('wishlist');
    const showTracking = has('order_tracking');
    const showCatalog = has('product_catalog') || true;

    const cats = ['All', 'Bags', 'Wallets', 'Belts', 'Accessories'];
    const items = activeCat === 'All' ? ECOMM_PRODUCTS : ECOMM_PRODUCTS.filter((p) => p.cat === activeCat);

    return (
      <div className="bg-white text-slate-900">
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-white/95 px-5 py-3 backdrop-blur">
          <div className="flex items-center gap-2 font-bold">
            <span className="h-7 w-7 rounded-lg" style={{ backgroundColor: accent }} />
            <span className="text-sm">{brandName}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="hidden items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 sm:inline-flex">
              <Search className="h-3 w-3" /> Search
            </span>
            {showLogin && (
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1">
                <User className="h-3 w-3" /> Account
              </span>
            )}
            {showCart && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-white"
                style={{ backgroundColor: accent }}
              >
                <ShoppingCart className="h-3 w-3" /> {cartCount}
              </span>
            )}
          </div>
        </header>

        <section
          className="px-6 py-10 text-white"
          style={{ background: `linear-gradient(120deg, #111827 0%, ${accent} 100%)` }}
        >
          <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
            New Artisan Drop · Demo Storefront
          </span>
          <h2 className="mt-3 text-3xl font-extrabold">{brandName}</h2>
          <p className="mt-1.5 max-w-md text-sm text-white/85">{tagline}</p>
          <button className="mt-4 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900">
            {ctaLabel}
          </button>
        </section>

        {showCatalog && (
          <section className="px-5 py-6">
            <div className="mb-4 flex flex-wrap gap-1.5">
              {cats.map((c) => (
                <button
                  key={c}
                  onClick={() => setActiveCat(c)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    activeCat === c ? 'text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                  style={activeCat === c ? { backgroundColor: accent } : undefined}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className={`grid gap-3 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {items.map((p) => {
                const wished = wishlist.includes(p.id);
                return (
                  <div key={p.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <div className={`relative flex h-28 items-start justify-end bg-gradient-to-br p-2.5 ${p.grad}`}>
                      {showWishlist && (
                        <button
                          onClick={() =>
                            setWishlist((prev) =>
                              prev.includes(p.id) ? prev.filter((x) => x !== p.id) : [...prev, p.id]
                            )
                          }
                          className="rounded-full bg-white/20 p-1.5 text-white backdrop-blur hover:bg-white/30"
                        >
                          <Heart className={`h-3.5 w-3.5 ${wished ? 'fill-rose-400 text-rose-400' : ''}`} />
                        </button>
                      )}
                    </div>
                    <div className="p-3">
                      <div className="text-[10px] font-semibold uppercase text-slate-400">{p.cat}</div>
                      <h4 className="text-sm font-bold">{p.name}</h4>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm font-extrabold">₹{p.price}</span>
                        {showCart && (
                          <button
                            onClick={() => addToCart(p)}
                            className="rounded-lg px-2.5 py-1 text-[11px] font-bold text-white"
                            style={{ backgroundColor: accent }}
                          >
                            + Cart
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {showCart && (
          <section className="mx-5 mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
            <div className="flex items-center justify-between font-bold">
              <span>Shopping Cart ({cartCount})</span>
              <span>₹{cartTotal}</span>
            </div>
            {showPayment && (
              <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-white p-2.5 text-slate-600 ring-1 ring-slate-200">
                <CreditCard className="h-4 w-4 text-blue-600" />
                <span>UPI, Cards &amp; COD checkout flow enabled</span>
              </div>
            )}
            {showTracking && (
              <div className="mt-2 flex items-center gap-2 text-slate-600">
                <Truck className="h-4 w-4 text-cyan-600" />
                <span>Shipment tracking link dispatched after purchase</span>
              </div>
            )}
          </section>
        )}
      </div>
    );
  };

  const renderCollege = () => (
    <div className="bg-slate-50 text-slate-900">
      <header className="flex items-center justify-between bg-slate-900 px-5 py-3 text-white">
        <div className="flex items-center gap-2 text-sm font-bold">
          <GraduationCap className="h-5 w-5 text-cyan-400" /> {brandName}
        </div>
        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px]">Academic Portal Demo</span>
      </header>
      <div className="px-5 py-6">
        <div className="rounded-2xl p-5 text-white" style={{ background: `linear-gradient(120deg, #1E1B4B 0%, ${accent} 100%)` }}>
          <h2 className="text-xl font-extrabold">{brandName}</h2>
          <p className="mt-1 text-xs text-white/80">{tagline}</p>
        </div>
        <div className={`mt-4 grid gap-3 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'}`}>
          {has('attendance_tracker') && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <ClipboardCheck className="h-5 w-5" style={{ color: accent }} />
              <div className="mt-2 text-sm font-bold">Attendance Tracker</div>
              <p className="mt-1 text-xs text-slate-500">Overall Sem VI Average: <strong>88.4%</strong></p>
              <div className="mt-2 h-2 rounded-full bg-slate-100">
                <div className="h-2 w-[88%] rounded-full" style={{ backgroundColor: accent }} />
              </div>
            </div>
          )}
          {has('exam_results') && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <Award className="h-5 w-5 text-green-600" />
              <div className="mt-2 text-sm font-bold">Exam Results &amp; GPA</div>
              <p className="mt-1 text-xs text-slate-500">Current SGPA: <strong>9.12 / 10</strong></p>
              <span className="mt-2 inline-block rounded bg-green-50 px-2 py-0.5 text-[10px] font-semibold text-green-700">Published</span>
            </div>
          )}
          {has('timetable') && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <Clock className="h-5 w-5 text-purple-600" />
              <div className="mt-2 text-sm font-bold">Weekly Timetable</div>
              <p className="mt-1 text-xs text-slate-500">Next: AI &amp; ML Lab · Room 304 (11:00 AM)</p>
            </div>
          )}
          {has('notice_board') && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <Bell className="h-5 w-5 text-amber-500" />
              <div className="mt-2 text-sm font-bold">Campus Notices</div>
              <p className="mt-1 text-xs text-slate-500">Project review schedule uploaded for final year batches.</p>
            </div>
          )}
          {has('student_profiles') && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <BookOpen className="h-5 w-5 text-cyan-600" />
              <div className="mt-2 text-sm font-bold">Student Directory</div>
              <p className="mt-1 text-xs text-slate-500">2,480 active student profiles indexed by branch.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderHospital = () => {
    const doctors = [
      { id: 'dr1', name: 'Dr. Ananya Deshmukh', spec: 'Cardiology', fee: '₹800', slot: '10:30 AM' },
      { id: 'dr2', name: 'Dr. Vikram Mehta', spec: 'Orthopedics', fee: '₹650', slot: '12:00 PM' },
      { id: 'dr3', name: 'Dr. Meera Iyer', spec: 'Pediatrics', fee: '₹600', slot: '04:15 PM' },
    ];
    return (
      <div className="bg-white text-slate-900">
        {has('emergency_banner') && (
          <div className="bg-red-600 px-4 py-1.5 text-center text-[11px] font-semibold text-white">
            24/7 Emergency &amp; Ambulance Hotline: {config.contactPhone || '+91 98111 55670'}
          </div>
        )}
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Stethoscope className="h-5 w-5" style={{ color: accent }} /> {brandName}
          </div>
          {has('patient_login') && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold">
              <ShieldCheck className="h-3.5 w-3.5 text-green-600" /> Patient Portal
            </span>
          )}
        </header>
        <section className="px-6 py-8 text-white" style={{ background: `linear-gradient(120deg, #0F172A 0%, ${accent} 100%)` }}>
          <h2 className="text-2xl font-extrabold">{brandName}</h2>
          <p className="mt-1.5 text-xs text-white/85">{tagline}</p>
        </section>
        <div className="space-y-4 px-5 py-6">
          <div className="space-y-2">
            {doctors.map((dr) => (
              <div key={dr.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
                <div>
                  <div className="text-sm font-bold">{dr.name}</div>
                  <div className="text-[11px] text-slate-500">{dr.spec} · Next slot {dr.slot} · {dr.fee}</div>
                </div>
                {has('appointment_booking') && (
                  <button
                    onClick={() => setBookedDoctor(dr.name)}
                    className="rounded-lg px-3 py-1.5 text-[11px] font-bold text-white"
                    style={{ backgroundColor: accent }}
                  >
                    Book Slot
                  </button>
                )}
              </div>
            ))}
          </div>
          {bookedDoctor && (
            <div className="rounded-lg bg-green-50 p-3 text-xs font-medium text-green-700">
              ✓ Demo appointment request created for {bookedDoctor}.
            </div>
          )}
          {has('lab_reports') && (
            <div className="rounded-xl border border-cyan-200 bg-cyan-50/40 p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <FileText className="h-4 w-4 text-cyan-600" /> Encrypted Lab Reports &amp; Prescriptions
              </div>
              <p className="mt-1 text-slate-600">Protected behind OTP/password authentication for patient privacy.</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderBusinessOrCustom = () => (
    <div className="bg-white text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
        <div className="flex items-center gap-2 text-sm font-bold">
          <Briefcase className="h-4 w-4" style={{ color: accent }} /> {brandName}
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
          {project?.category}
        </span>
      </header>
      <section className="px-6 py-10 text-white" style={{ background: `linear-gradient(130deg, #0F172A 0%, ${accent} 100%)` }}>
        <h2 className="text-2xl font-extrabold">{brandName}</h2>
        <p className="mt-2 max-w-md text-sm text-white/85">{tagline}</p>
        <button className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900">
          {ctaLabel} <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </section>
      <section className="px-5 py-6">
        <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
          Accepted Modules in This Prototype ({acceptedFeatures.length})
        </h3>
        {acceptedFeatures.length === 0 ? (
          <p className="mt-3 rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
            Accept features on Screen 2 to dynamically populate this demo layout.
          </p>
        ) : (
          <div className={`mt-3 grid gap-3 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {acceptedFeatures.map((feat) => (
              <div key={feat.id} className="rounded-xl border border-slate-200 p-3.5">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg text-white" style={{ backgroundColor: accent }}>
                    {feat.key?.includes('report') ? <BarChart3 className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900">{feat.name}</h4>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{feat.description}</p>
              </div>
            ))}
          </div>
        )}
      </section>
      <footer className="border-t border-slate-100 bg-slate-50 px-5 py-4 text-xs text-slate-500">
        {config.contactEmail || 'contact@example.com'} · {config.location || 'Bengaluru, India'}
      </footer>
    </div>
  );

  const renderPortfolio = () => (
    <div className="bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-800 px-5 py-3">
        <div className="text-sm font-bold tracking-tight text-white">{brandName}</div>
        <div className="flex items-center gap-3 text-[11px] font-medium text-slate-400">
          <span>Work</span>
          {has('skills_tools') && <span>Process</span>}
          {has('resume_download') && <span className="text-cyan-400">Resume PDF</span>}
          {has('contact_form') && (
            <span className="rounded-full px-2.5 py-1 font-semibold text-white" style={{ backgroundColor: accent }}>
              Hire Me
            </span>
          )}
        </div>
      </header>
      <section className="px-6 py-10">
        <span className="text-[11px] font-semibold uppercase tracking-widest" style={{ color: accent }}>
          Portfolio Showcase · Demo
        </span>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white">{brandName}</h2>
        <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-400">{tagline}</p>
      </section>
      <section className="px-5 pb-6">
        <div className={`grid gap-3 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'}`}>
          {[
            { title: 'Fintech Mobile Redesign', tag: 'Product Design', grad: 'from-blue-600 to-cyan-500' },
            { title: 'Design System v3', tag: 'UI Engineering', grad: 'from-purple-600 to-indigo-500' },
            { title: 'E-learning Web App', tag: 'Case Study', grad: 'from-emerald-600 to-teal-500' },
            { title: 'Analytics Dashboard', tag: has('nda_gate') ? 'NDA Protected' : 'Exploration', grad: 'from-orange-500 to-rose-500' },
          ].map((work) => (
            <div key={work.title} className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
              <div className={`flex h-20 items-end bg-gradient-to-br p-3 ${work.grad}`}>
                <span className="rounded bg-black/35 px-2 py-0.5 text-[10px] font-semibold text-white">
                  {work.tag}
                </span>
              </div>
              <div className="p-3 text-xs font-bold text-white">{work.title}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );

  const CORE_RENDERED_KEYS = useMemo(
    () =>
      new Set([
        'online_ordering',
        'table_reservations',
        'customer_login',
        'online_payments',
        'order_tracking',
        'admin_dashboard',
        'menu_management',
        'customer_feedback',
        'product_catalog',
        'shopping_cart',
        'payment_gateway',
        'wishlist',
        'attendance_tracker',
        'exam_results',
        'timetable',
        'notice_board',
        'student_profiles',
        'emergency_banner',
        'patient_login',
        'appointment_booking',
        'lab_reports',
        'skills_tools',
        'resume_download',
        'contact_form',
        'nda_gate',
      ]),
    []
  );

  const extraAcceptedFeatures = useMemo(
    () =>
      acceptedFeatures.filter(
        (feat) => feat.isCustom || !CORE_RENDERED_KEYS.has(feat.key)
      ),
    [acceptedFeatures, CORE_RENDERED_KEYS]
  );

  const renderExtraModules = () => {
    if (
      project?.category === 'Business Website' ||
      project?.category === 'Custom Project' ||
      extraAcceptedFeatures.length === 0
    ) {
      return null;
    }

    const isDark = project?.category === 'Portfolio Website';

    return (
      <section
        className={`border-t px-5 py-5 ${
          isDark
            ? 'border-slate-800 bg-slate-900/70'
            : 'border-slate-200/80 bg-slate-50/80'
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h4
            className={`text-xs font-bold uppercase tracking-wide ${
              isDark ? 'text-cyan-400' : 'text-slate-700'
            }`}
          >
            Additional Accepted Modules ({extraAcceptedFeatures.length})
          </h4>
          <span
            className={`text-[10px] font-medium ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            Synced dynamically from Screen 2
          </span>
        </div>
        <div className={`grid gap-2.5 ${device === 'mobile' ? 'grid-cols-1' : 'grid-cols-2'}`}>
          {extraAcceptedFeatures.map((feat) => (
            <div
              key={feat.id}
              className={`rounded-xl border p-3 ${
                isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-100'
                  : 'border-slate-200 bg-white text-slate-900'
              }`}
            >
              <div className="flex items-start gap-2">
                <span
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: accent }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h5 className="text-xs font-bold">{feat.name}</h5>
                    {feat.category && (
                      <span
                        className={`rounded px-1.5 py-px text-[9px] font-semibold ${
                          isDark
                            ? 'bg-slate-800 text-slate-300'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {feat.category}
                      </span>
                    )}
                  </div>
                  <p
                    className={`mt-1 text-[11px] leading-relaxed ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    {feat.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderBody = () => {
    switch (project?.category) {
      case 'Restaurant Website':
        return (
          <>
            {renderRestaurant()}
            {renderExtraModules()}
          </>
        );
      case 'E-commerce Website':
        return (
          <>
            {renderEcommerce()}
            {renderExtraModules()}
          </>
        );
      case 'College Management System':
        return (
          <>
            {renderCollege()}
            {renderExtraModules()}
          </>
        );
      case 'Hospital Management System':
        return (
          <>
            {renderHospital()}
            {renderExtraModules()}
          </>
        );
      case 'Portfolio Website':
        return (
          <>
            {renderPortfolio()}
            {renderExtraModules()}
          </>
        );
      default:
        return renderBusinessOrCustom();
    }
  };

  return (
    <div className="card flex h-full flex-col overflow-hidden">
      {/* Browser preview chrome + controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/70 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
        <div className="flex min-w-0 items-center gap-2">
          <div className="hidden items-center gap-1.5 sm:flex">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-green-400" />
          </div>
          <div className="truncate rounded-md border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[11px] text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            preview.local/{(brandName || 'demo').toLowerCase().replace(/[^a-z0-9]+/g, '-')}
          </div>
          <span className="hidden rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 md:inline-block">
            Demo Only · Not Deployed
          </span>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge status={project?.demoStatus || 'Draft'} size="xs" />
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
            {[
              { id: 'desktop', icon: Monitor, label: 'Desktop' },
              { id: 'tablet', icon: Tablet, label: 'Tablet' },
              { id: 'mobile', icon: Smartphone, label: 'Mobile' },
            ].map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.id}
                  onClick={() => setDevice(btn.id)}
                  title={`${btn.label} viewport`}
                  className={`rounded-md p-1.5 transition-colors ${
                    device === btn.id
                      ? 'bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Rendered Viewport Frame */}
      <div className={`flex-1 overflow-y-auto bg-slate-100 p-3 dark:bg-slate-950 ${compact ? 'max-h-[680px]' : ''}`}>
        <div
          className={`mx-auto overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card transition-all duration-300 dark:border-slate-700 ${widthClass}`}
        >
          {renderBody()}
        </div>
      </div>

      {/* Bottom feature count strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-white px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-2">
          <span>
            Showing <strong className="text-slate-800 dark:text-white">{acceptedFeatures.length}</strong> accepted feature module{acceptedFeatures.length === 1 ? '' : 's'} · Revision <strong className="font-mono">v{config.revision || 1}</strong>
          </span>
          <StatusBadge status={project?.demoReviewStatus || 'Pending Review'} size="xs" />
        </div>
        <span className="font-medium text-amber-600 dark:text-amber-400">
          Pre-development prototype — not production code
        </span>
      </div>
    </div>
  );
}
