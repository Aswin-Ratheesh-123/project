"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  MapPin,
  Navigation,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { PRESET_LOCATIONS } from "@/lib/geo";

interface BookingPanelProps {
  resourceId: number;
  resourceTitle: string;
  priceRate: number;
  priceUnit: string;
  availabilityStatus: string;
  defaultCity: string;
  currentUser: {
    id: number;
    name: string;
    role: string;
    city: string | null;
    address: string | null;
  } | null;
}

export default function BookingPanel({
  resourceId,
  resourceTitle,
  priceRate,
  priceUnit,
  availabilityStatus,
  defaultCity,
  currentUser,
}: BookingPanelProps) {
  const router = useRouter();
  const today = new Date().toISOString().split("T")[0];

  const [workLocation, setWorkLocation] = useState(currentUser?.address || "");
  const [workCity, setWorkCity] = useState(currentUser?.city || defaultCity);
  const [workLatitude, setWorkLatitude] = useState<number | null>(null);
  const [workLongitude, setWorkLongitude] = useState<number | null>(null);
  const [scheduledDate, setScheduledDate] = useState(today);
  const [scheduledTime, setScheduledTime] = useState("09:00");
  const [durationUnits, setDurationUnits] = useState(
    priceUnit.includes("hour") ? 4 : 1
  );
  const [customerNotes, setCustomerNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdCode, setCreatedCode] = useState("");

  const estimatedTotal = priceRate * Math.max(1, durationUnits);

  function handlePresetSelect(idxStr: string) {
    if (!idxStr) return;
    const loc = PRESET_LOCATIONS[Number(idxStr)];
    if (!loc) return;
    setWorkCity(loc.name);
    if (!workLocation) {
      setWorkLocation(`${loc.area}, ${loc.name}`);
    }
    setWorkLatitude(loc.latitude);
    setWorkLongitude(loc.longitude);
  }

  function handleUseGps() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setWorkLatitude(pos.coords.latitude);
      setWorkLongitude(pos.coords.longitude);
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceId,
          workLocation,
          workCity,
          workLatitude,
          workLongitude,
          scheduledDate,
          scheduledTime,
          durationUnits,
          customerNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit booking request.");
        return;
      }
      setCreatedCode(data.booking.bookingCode);
      router.refresh();
    } catch {
      setError("Network error while submitting booking.");
    } finally {
      setSubmitting(false);
    }
  }

  if (createdCode) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 space-y-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-8 w-8 text-emerald-600 shrink-0" />
          <div>
            <h3 className="text-lg font-bold text-emerald-950">
              Booking Request Sent!
            </h3>
            <p className="text-xs font-mono font-semibold text-emerald-800">
              Reference Code: {createdCode}
            </p>
          </div>
        </div>
        <p className="text-sm text-emerald-900">
          Your request for <strong>{resourceTitle}</strong> has been dispatched to
          the provider for schedule confirmation.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard/customer"
            className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition"
          >
            Track Booking Status
          </Link>
          <button
            type="button"
            onClick={() => setCreatedCode("")}
            className="rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 transition"
          >
            Book Another Slot
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
      <div className="flex items-baseline justify-between border-b border-slate-100 pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Standard Charge
          </span>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="font-mono text-2xl font-extrabold text-slate-900">
              {formatCurrency(priceRate)}
            </span>
            <span className="text-sm text-slate-500">{priceUnit}</span>
          </div>
        </div>
        {availabilityStatus === "unavailable" && (
          <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
            Currently Unavailable
          </span>
        )}
      </div>

      {!currentUser ? (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-3">
          <p className="text-sm font-semibold text-amber-950">
            Sign in to schedule and submit this booking request
          </p>
          <p className="text-xs text-amber-900">
            Use your customer account or try the one-click Customer Demo account
            on the login page.
          </p>
          <div className="flex gap-2">
            <Link
              href={`/login?next=/resources/${resourceId}`}
              className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition"
            >
              Sign In to Book
            </Link>
            <Link
              href="/register"
              className="rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 transition"
            >
              Register Free
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Quick Site Zone (Optional)
            </label>
            <div className="flex gap-2">
              <select
                onChange={(e) => handlePresetSelect(e.target.value)}
                defaultValue=""
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-amber-500 focus:outline-none"
              >
                <option value="">Select nearby preset zone...</option>
                {PRESET_LOCATIONS.map((loc, idx) => (
                  <option key={`${loc.name}-${loc.area}`} value={idx}>
                    {loc.area}, {loc.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleUseGps}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                title="Attach GPS coordinates"
              >
                <Navigation className="h-3.5 w-3.5 text-amber-600" />
                GPS
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Work Site Address *
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                required
                value={workLocation}
                onChange={(e) => setWorkLocation(e.target.value)}
                placeholder="Plot / Gate / Landmark & Street"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              City *
            </label>
            <input
              type="text"
              required
              value={workCity}
              onChange={(e) => setWorkCity(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Preferred Date *
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="date"
                  required
                  min={today}
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-2 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Arrival Time *
              </label>
              <div className="relative">
                <Clock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="time"
                  required
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-2 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Duration ({priceUnit.includes("hour") ? "Hours" : "Days"}) *
            </label>
            <input
              type="number"
              min={1}
              max={60}
              required
              value={durationUnits}
              onChange={(e) =>
                setDurationUnits(Math.max(1, Number(e.target.value) || 1))
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Project Notes / Access Instructions
            </label>
            <textarea
              rows={3}
              value={customerNotes}
              onChange={(e) => setCustomerNotes(e.target.value)}
              placeholder="Mention gate clearance, specific bit sizes, or site contact info..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-slate-900 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-600">Estimated Total</p>
              <p className="text-xs font-medium text-slate-700">
                {formatCurrency(priceRate)} × {durationUnits}{" "}
                {priceUnit.includes("hour") ? "hr(s)" : "day(s)"}
              </p>
            </div>
            <p className="font-mono text-xl font-extrabold text-amber-800">
              {formatCurrency(estimatedTotal)}
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting || availabilityStatus === "unavailable"}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-sm hover:bg-amber-400 disabled:opacity-50 transition"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Submit Booking Request
          </button>
        </form>
      )}
    </div>
  );
}
