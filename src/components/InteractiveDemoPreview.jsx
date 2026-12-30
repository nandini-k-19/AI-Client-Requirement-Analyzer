import React, { useState } from 'react';
import { CalendarDays, CheckCircle2, MapPin, Phone, Clock, UtensilsCrossed } from 'lucide-react';

/**
 * Interactive, safe JSX demo preview component (never executes raw AI-generated scripts).
 */
export default function InteractiveDemoPreview({ demo }) {
  const [activeNav, setActiveNav] = useState(demo.nav_items?.[0] || 'Home');
  const [reservation, setReservation] = useState({
    guestName: '',
    date: '',
    time: '19:30',
    partySize: '2',
    notes: '',
  });
  const [reservationConfirmed, setReservationConfirmed] = useState(null);

  const isRestaurant = (demo.category || '').toLowerCase().includes('restaurant') ||
    (demo.category || '').toLowerCase().includes('food') ||
    (demo.category || '').toLowerCase().includes('bakery');

  const handleReserve = (e) => {
    e.preventDefault();
    if (!reservation.guestName.trim() || !reservation.date) return;
    setReservationConfirmed({
      ...reservation,
      reference: `DB-${Math.floor(1000 + Math.random() * 9000)}`,
    });
  };

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-slate-300 shadow-sm">
      {/* Interactive Navbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-5 py-3 text-white">
        <span className="inline-flex items-center gap-2 text-sm font-bold">
          {isRestaurant && <UtensilsCrossed className="h-4 w-4 text-amber-400" />}
          {demo.title}
        </span>
        <nav className="flex flex-wrap gap-2 text-xs">
          {demo.nav_items.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setActiveNav(item)}
              className={`rounded-md px-2.5 py-1 transition ${
                activeNav === item
                  ? 'bg-white/20 font-semibold text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item}
            </button>
          ))}
        </nav>
      </div>

      {/* Hero Section */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 px-6 py-10 text-center text-white">
        <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide">
          Preview Mode · {activeNav}
        </span>
        <h3 className="mt-3 text-2xl font-extrabold">{demo.title}</h3>
        <p className="mx-auto mt-2 max-w-xl text-sm text-blue-100">{demo.tagline}</p>
        <button
          type="button"
          onClick={() =>
            setActiveNav(isRestaurant ? 'Reservations' : demo.nav_items?.[1] || 'Features')
          }
          className="mt-5 inline-block rounded-lg bg-white px-5 py-2 text-xs font-bold text-blue-700 shadow hover:bg-blue-50"
        >
          {demo.hero_cta}
        </button>
      </div>

      {/* Interactive Sections */}
      <div className="space-y-6 bg-white p-6">
        {demo.sections.map((sec) => {
          if (sec.kind === 'reservation_form') {
            return (
              <div
                key={sec.id}
                className={`rounded-xl border p-5 transition ${
                  activeNav === 'Reservations'
                    ? 'border-blue-400 bg-blue-50/40 ring-1 ring-blue-200'
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <CalendarDays className="h-4 w-4 text-blue-600" /> {sec.title} (Interactive Test Form)
                </h4>

                {reservationConfirmed ? (
                  <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
                    <p className="flex items-center gap-1.5 font-bold">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Demo Booking Confirmed ({reservationConfirmed.reference})
                    </p>
                    <p className="mt-1">
                      Table for <strong>{reservationConfirmed.partySize}</strong> under{' '}
                      <strong>{reservationConfirmed.guestName}</strong> on{' '}
                      <strong>{reservationConfirmed.date}</strong> at{' '}
                      <strong>{reservationConfirmed.time}</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() => setReservationConfirmed(null)}
                      className="mt-2 font-semibold text-emerald-700 underline"
                    >
                      Make another test booking
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleReserve} className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input
                      required
                      value={reservation.guestName}
                      onChange={(e) => setReservation((r) => ({ ...r, guestName: e.target.value }))}
                      placeholder="Guest Name"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                    <input
                      required
                      type="date"
                      value={reservation.date}
                      onChange={(e) => setReservation((r) => ({ ...r, date: e.target.value }))}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                    <input
                      type="time"
                      value={reservation.time}
                      onChange={(e) => setReservation((r) => ({ ...r, time: e.target.value }))}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                    <select
                      value={reservation.partySize}
                      onChange={(e) => setReservation((r) => ({ ...r, partySize: e.target.value }))}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    >
                      {['1', '2', '3', '4', '5', '6', '8+'].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === '1' ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                    <input
                      value={reservation.notes}
                      onChange={(e) => setReservation((r) => ({ ...r, notes: e.target.value }))}
                      placeholder="Special requests (optional)"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:col-span-2"
                    />
                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        Test Table Reservation
                      </button>
                      <span className="ml-3 text-[11px] text-slate-500">
                        Simulated preview only — no real booking is sent.
                      </span>
                    </div>
                  </form>
                )}
              </div>
            );
          }

          if (sec.kind === 'contact') {
            return (
              <div
                key={sec.id}
                className={`rounded-xl border p-4 ${
                  activeNav === 'Contact' ? 'border-blue-400 bg-blue-50/40' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <h4 className="text-sm font-bold text-slate-900">{sec.title}</h4>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {(sec.items || []).map((it, idx) => (
                    <div key={idx} className="flex items-start gap-2 rounded-lg bg-white p-3 text-xs">
                      {it.label === 'Hours' ? (
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                      ) : it.label === 'Phone' ? (
                        <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                      ) : (
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                      )}
                      <div>
                        <p className="font-semibold text-slate-800">{it.label}</p>
                        <p className="text-slate-600">{it.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          }

          return (
            <div key={sec.id}>
              <h4 className="text-sm font-bold text-slate-900">{sec.title}</h4>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                {(sec.items || []).map((it, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs transition hover:border-blue-300"
                  >
                    <p className="font-semibold text-slate-800">{it.title || it.label}</p>
                    {(it.description || it.value) && (
                      <p className="mt-1 text-slate-600">{it.description || it.value}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
