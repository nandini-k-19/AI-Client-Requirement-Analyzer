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

  const isRestaurant =
    (demo.category || '').toLowerCase().includes('restaurant') ||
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
    <div className="mt-4 overflow-hidden rounded-2xl border border-[#DFE6DD] shadow-soft">
      {/* Interactive Navbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#26332C] px-5 py-3 text-white">
        <span className="inline-flex items-center gap-2 text-sm font-bold">
          {isRestaurant && <UtensilsCrossed className="h-4 w-4 text-[#A8BFA8]" />}
          {demo.title}
        </span>
        <nav className="flex flex-wrap gap-1.5 text-xs">
          {demo.nav_items.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setActiveNav(item)}
              className={`rounded-lg px-2.5 py-1 transition ${
                activeNav === item
                  ? 'bg-[#789B82] font-semibold text-white'
                  : 'text-[#EEF2EB]/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item}
            </button>
          ))}
        </nav>
      </div>

      {/* Hero Section */}
      <div
        className="px-6 py-10 text-center text-white"
        style={{
          background: 'linear-gradient(135deg, #285943 0%, #4E7A61 55%, #789B82 100%)',
        }}
      >
        <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide">
          Preview Mode · {activeNav}
        </span>
        <h3 className="mt-3 text-2xl font-extrabold">{demo.title}</h3>
        <p className="mx-auto mt-2 max-w-xl text-sm text-[#EEF2EB]">{demo.tagline}</p>
        <button
          type="button"
          onClick={() =>
            setActiveNav(isRestaurant ? 'Reservations' : demo.nav_items?.[1] || 'Features')
          }
          className="mt-5 inline-block rounded-xl bg-[#F6F5EF] px-5 py-2 text-xs font-bold text-[#285943] shadow transition hover:bg-white"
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
                    ? 'border-[#789B82] bg-[#EEF2EB] ring-1 ring-[#A8BFA8]'
                    : 'border-[#DFE6DD] bg-[#F6F5EF]/70'
                }`}
              >
                <h4 className="flex items-center gap-2 text-sm font-bold text-[#26332C]">
                  <CalendarDays className="h-4 w-4 text-[#285943]" /> {sec.title} (Interactive Test Form)
                </h4>

                {reservationConfirmed ? (
                  <div className="mt-3 rounded-xl border border-[#A8BFA8] bg-[#EEF2EB] p-4 text-xs text-[#285943]">
                    <p className="flex items-center gap-1.5 font-bold">
                      <CheckCircle2 className="h-4 w-4 text-[#285943]" />
                      Demo Booking Confirmed ({reservationConfirmed.reference})
                    </p>
                    <p className="mt-1 text-[#26332C]">
                      Table for <strong>{reservationConfirmed.partySize}</strong> under{' '}
                      <strong>{reservationConfirmed.guestName}</strong> on{' '}
                      <strong>{reservationConfirmed.date}</strong> at{' '}
                      <strong>{reservationConfirmed.time}</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() => setReservationConfirmed(null)}
                      className="mt-2 font-semibold text-[#285943] underline"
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
                      className="db-input px-3 py-2 text-xs"
                    />
                    <input
                      required
                      type="date"
                      value={reservation.date}
                      onChange={(e) => setReservation((r) => ({ ...r, date: e.target.value }))}
                      className="db-input px-3 py-2 text-xs"
                    />
                    <input
                      type="time"
                      value={reservation.time}
                      onChange={(e) => setReservation((r) => ({ ...r, time: e.target.value }))}
                      className="db-input px-3 py-2 text-xs"
                    />
                    <select
                      value={reservation.partySize}
                      onChange={(e) => setReservation((r) => ({ ...r, partySize: e.target.value }))}
                      className="db-input px-3 py-2 text-xs"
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
                      className="db-input px-3 py-2 text-xs sm:col-span-2"
                    />
                    <div className="sm:col-span-2">
                      <button
                        type="submit"
                        className="rounded-xl bg-[#285943] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1F4634]"
                      >
                        Test Table Reservation
                      </button>
                      <span className="ml-3 text-[11px] text-[#68766C]">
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
                  activeNav === 'Contact'
                    ? 'border-[#789B82] bg-[#EEF2EB]'
                    : 'border-[#DFE6DD] bg-[#F6F5EF]/60'
                }`}
              >
                <h4 className="text-sm font-bold text-[#26332C]">{sec.title}</h4>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {(sec.items || []).map((it, idx) => (
                    <div key={idx} className="flex items-start gap-2 rounded-lg border border-[#DFE6DD] bg-white p-3 text-xs">
                      {it.label === 'Hours' ? (
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#789B82]" />
                      ) : it.label === 'Phone' ? (
                        <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#789B82]" />
                      ) : (
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#789B82]" />
                      )}
                      <div>
                        <p className="font-semibold text-[#26332C]">{it.label}</p>
                        <p className="text-[#68766C]">{it.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          }

          return (
            <div key={sec.id}>
              <h4 className="text-sm font-bold text-[#26332C]">{sec.title}</h4>
              <div className="mt-2 grid gap-3 sm:grid-cols-3">
                {(sec.items || []).map((it, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#DFE6DD] bg-[#F6F5EF]/60 p-3 text-xs transition hover:border-[#A8BFA8] hover:bg-[#EEF2EB]/60"
                  >
                    <p className="font-semibold text-[#26332C]">{it.title || it.label}</p>
                    {(it.description || it.value) && (
                      <p className="mt-1 text-[#68766C]">{it.description || it.value}</p>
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
