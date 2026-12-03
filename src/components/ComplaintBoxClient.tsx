"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MessageSquareWarning,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { COMPLAINT_STATUS_META } from "@/lib/format";

interface BookingOption {
  id: number;
  bookingCode: string;
  providerId: number;
  resourceTitle: string;
  providerName: string;
}

interface ComplaintItem {
  id: number;
  complaintCode: string;
  category: string;
  subject: string;
  description: string;
  status: string;
  adminResponse: string | null;
  createdAt: string | Date;
  provider?: { id: number; companyName: string } | null;
  booking?: { id: number; bookingCode: string } | null;
}

interface ComplaintBoxClientProps {
  user: { id: number; name: string; role: string } | null;
  bookings: BookingOption[];
  initialComplaints: ComplaintItem[];
  preselectedBookingId?: number;
}

const COMPLAINT_CATEGORIES = [
  "Delay / No-Show",
  "Pricing Dispute",
  "Equipment Condition",
  "Service Quality",
  "Safety Concern",
  "Other",
];

export default function ComplaintBoxClient({
  user,
  bookings,
  initialComplaints,
  preselectedBookingId,
}: ComplaintBoxClientProps) {
  const router = useRouter();
  const [complaints, setComplaints] =
    useState<ComplaintItem[]>(initialComplaints);
  const [bookingId, setBookingId] = useState(
    preselectedBookingId ? String(preselectedBookingId) : ""
  );
  const [category, setCategory] = useState("Service Quality");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successCode, setSuccessCode] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccessCode("");
    setSubmitting(true);

    try {
      const selectedBooking = bookings.find((b) => String(b.id) === bookingId);
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: bookingId ? Number(bookingId) : null,
          providerId: selectedBooking?.providerId ?? null,
          category,
          subject,
          description,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit complaint.");
        return;
      }

      setSuccessCode(data.complaint.complaintCode);
      setSubject("");
      setDescription("");
      setBookingId("");

      const refreshed = await fetch("/api/complaints");
      const refData = await refreshed.json();
      if (refreshed.ok && Array.isArray(refData.complaints)) {
        setComplaints(refData.complaints);
      }
      router.refresh();
    } catch {
      setError("Network error while submitting complaint.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left: Submit Form */}
      <div className="lg:col-span-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
              <MessageSquareWarning className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Submit a Complaint
              </h2>
              <p className="text-xs text-slate-500">
                Reviewed directly by WorkMate administrators
              </p>
            </div>
          </div>

          {!user ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-3">
              <p className="text-sm font-semibold text-amber-950">
                Sign in to file a complaint or track resolution
              </p>
              <Link
                href="/login"
                className="inline-block rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Sign In
              </Link>
            </div>
          ) : user.role === "admin" ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-900 text-sm font-bold">
                <ShieldAlert className="h-4 w-4 text-amber-700" />
                Administrator View
              </div>
              <p className="text-xs text-slate-700">
                Use the Admin Console to update complaint statuses and write
                official responses.
              </p>
              <Link
                href="/dashboard/admin?tab=complaints"
                className="inline-block rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
              >
                Open Complaint Manager
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {successCode && (
                <div className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span>
                    Complaint logged under ticket{" "}
                    <strong className="font-mono">{successCode}</strong>. An
                    administrator will review it shortly.
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Related Booking (Optional)
                </label>
                <select
                  value={bookingId}
                  onChange={(e) => setBookingId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-amber-500 focus:bg-white focus:outline-none"
                >
                  <option value="">General platform / no specific booking</option>
                  {bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bookingCode} — {b.resourceTitle} ({b.providerName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Issue Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-amber-500 focus:bg-white focus:outline-none"
                >
                  {COMPLAINT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of the issue"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Detailed Description *
                </label>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Explain what happened, dates/times, and expected resolution..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-amber-500 focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50 transition"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit to Complaint Box
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Right: Complaint History */}
      <div className="lg:col-span-7 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          {user?.role === "admin"
            ? `All Platform Complaints (${complaints.length})`
            : `Your Complaint Tickets (${complaints.length})`}
        </h2>

        {!user ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            Sign in to view your submitted complaints and administrator replies.
          </div>
        ) : complaints.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No complaints filed yet.
          </div>
        ) : (
          <div className="space-y-4">
            {complaints.map((c) => {
              const statusMeta =
                COMPLAINT_STATUS_META[c.status] || COMPLAINT_STATUS_META.open;
              return (
                <div
                  key={c.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        {c.complaintCode}
                      </span>
                      <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full">
                        {c.category}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${statusMeta.bg} ${statusMeta.text}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {c.subject}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">{c.description}</p>
                  </div>

                  {(c.booking || c.provider) && (
                    <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                      {c.booking && (
                        <span>Booking: {c.booking.bookingCode}</span>
                      )}
                      {c.provider && (
                        <span>Provider: {c.provider.companyName}</span>
                      )}
                    </div>
                  )}

                  {c.adminResponse && (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
                      <p className="font-bold uppercase tracking-wider text-[10px] text-emerald-700 mb-1">
                        Administrator Response
                      </p>
                      <p>{c.adminResponse}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
