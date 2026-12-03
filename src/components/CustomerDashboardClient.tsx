"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  MapPin,
  Phone,
  Star,
  MessageSquareWarning,
  XCircle,
  Loader2,
  Search,
  CheckCircle2,
} from "lucide-react";
import { BOOKING_STATUS_META, formatCurrency } from "@/lib/format";

export interface CustomerBookingItem {
  id: number;
  bookingCode: string;
  workLocation: string;
  workCity: string;
  scheduledDate: string;
  scheduledTime: string;
  durationUnits: number;
  estimatedTotal: number;
  customerNotes: string | null;
  providerNotes: string | null;
  status: string;
  resource: {
    id: number;
    title: string;
    subcategory: string;
    priceUnit: string;
  };
  provider: {
    id: number;
    companyName: string;
    contactPhone: string;
    avgRating: number;
  };
  review: {
    id: number;
    rating: number;
    comment: string;
  } | null;
}

export default function CustomerDashboardClient({
  user,
  initialBookings,
  openComplaintsCount,
}: {
  user: { id: number; name: string; email: string; city: string | null };
  initialBookings: CustomerBookingItem[];
  openComplaintsCount: number;
}) {
  const router = useRouter();
  const [bookingsList, setBookingsList] =
    useState<CustomerBookingItem[]>(initialBookings);
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState<number | null>(null);

  // Review state
  const [reviewingBookingId, setReviewingBookingId] = useState<number | null>(
    null
  );
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const filtered =
    statusFilter === "all"
      ? bookingsList
      : bookingsList.filter((b) => b.status === statusFilter);

  const stats = {
    total: bookingsList.length,
    active: bookingsList.filter((b) =>
      ["pending", "accepted", "in_progress"].includes(b.status)
    ).length,
    completed: bookingsList.filter((b) => b.status === "completed").length,
  };

  async function handleCancel(bookingId: number) {
    setBusyId(bookingId);
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });
      if (res.ok) {
        setBookingsList((prev) =>
          prev.map((b) =>
            b.id === bookingId ? { ...b, status: "cancelled" } : b
          )
        );
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent, bookingId: number) {
    e.preventDefault();
    setReviewError("");
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId, rating, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(data.error || "Could not submit review.");
        return;
      }
      setBookingsList((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                review: {
                  id: data.review.id,
                  rating: data.review.rating,
                  comment: data.review.comment,
                },
              }
            : b
        )
      );
      setReviewingBookingId(null);
      setComment("");
      setRating(5);
      router.refresh();
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
            Customer Module
          </span>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
            Welcome, {user.name}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track bookings, rate completed services, or report issues to the
            Complaint Box.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/browse"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 transition"
          >
            <Search className="h-4 w-4" />
            Book New Resource
          </Link>
          <Link
            href="/nearby"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition"
          >
            <MapPin className="h-4 w-4 text-amber-600" />
            Nearby Services
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Bookings
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
            {stats.total}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Active / Scheduled
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-amber-600">
            {stats.active}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Completed Services
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-emerald-600">
            {stats.completed}
          </p>
        </div>
        <Link
          href="/complaints"
          className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-rose-300 transition block"
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Complaint Box Tickets
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-rose-600">
            {openComplaintsCount}
          </p>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "all", label: "All Bookings" },
          { key: "pending", label: "Pending" },
          { key: "accepted", label: "Accepted" },
          { key: "in_progress", label: "In Progress" },
          { key: "completed", label: "Completed" },
          { key: "cancelled", label: "Cancelled / Rejected" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              statusFilter === tab.key
                ? "bg-amber-500 text-slate-950"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Bookings List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
          <p className="text-base font-bold text-slate-800">
            No bookings found in this view
          </p>
          <Link
            href="/browse"
            className="inline-block rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950"
          >
            Explore Vehicles, Workers &amp; Tools
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => {
            const meta =
              BOOKING_STATUS_META[b.status] || BOOKING_STATUS_META.pending;

            return (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded">
                        {b.bookingCode}
                      </span>
                      <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full">
                        {b.resource.subcategory}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${meta.bg} ${meta.text} ${meta.border}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <Link
                      href={`/resources/${b.resource.id}`}
                      className="mt-2 block text-lg font-bold text-slate-900 hover:text-amber-700"
                    >
                      {b.resource.title}
                    </Link>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Provider: <strong>{b.provider.companyName}</strong> •{" "}
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3" /> {b.provider.contactPhone}
                      </span>
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-mono text-xl font-extrabold text-slate-900">
                      {formatCurrency(b.estimatedTotal)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {b.durationUnits}{" "}
                      {b.resource.priceUnit.includes("hour") ? "hr(s)" : "day(s)"}
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>Date: {b.scheduledDate}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>Time: {b.scheduledTime}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-amber-600 shrink-0" />
                    <span className="truncate">
                      {b.workLocation}, {b.workCity}
                    </span>
                  </div>
                </div>

                {b.providerNotes && (
                  <p className="rounded-xl bg-blue-50 border border-blue-100 px-3.5 py-2.5 text-xs text-blue-900">
                    <strong>Provider Update:</strong> {b.providerNotes}
                  </p>
                )}

                {/* Existing Review Display */}
                {b.review && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        Your Review ({b.review.rating}/5)
                      </p>
                      <p className="mt-1 text-xs text-emerald-800">
                        {b.review.comment}
                      </p>
                    </div>
                  </div>
                )}

                {/* Inline Review Form */}
                {reviewingBookingId === b.id && !b.review && (
                  <form
                    onSubmit={(e) => handleReviewSubmit(e, b.id)}
                    className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-3"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
                      Rate &amp; Review Service
                    </p>
                    {reviewError && (
                      <p className="text-xs text-rose-700">{reviewError}</p>
                    )}
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setRating(starVal)}
                          className="p-1"
                        >
                          <Star
                            className={`h-6 w-6 ${
                              starVal <= rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-300"
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-xs font-bold text-slate-700">
                        {rating} / 5
                      </span>
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Share punctuality, equipment/skill quality, and overall experience..."
                      className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                      >
                        {submittingReview ? "Saving..." : "Submit Review"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewingBookingId(null)}
                        className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {(b.status === "pending" || b.status === "accepted") && (
                    <button
                      type="button"
                      disabled={busyId === b.id}
                      onClick={() => handleCancel(b.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition"
                    >
                      {busyId === b.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      Cancel Booking
                    </button>
                  )}

                  {b.status === "completed" && !b.review && (
                    <button
                      type="button"
                      onClick={() => setReviewingBookingId(b.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition"
                    >
                      <Star className="h-3.5 w-3.5" />
                      Rate &amp; Review
                    </button>
                  )}

                  <Link
                    href={`/complaints?bookingId=${b.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                  >
                    <MessageSquareWarning className="h-3.5 w-3.5 text-rose-600" />
                    Report Issue
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
