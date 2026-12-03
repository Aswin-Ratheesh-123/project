"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Star,
  Plus,
  CheckCircle2,
  XCircle,
  Play,
  Trash2,
  Loader2,
  Building2,
  Calendar,
  MapPin,
  Phone,
} from "lucide-react";
import {
  AVAILABILITY_META,
  BOOKING_STATUS_META,
  VERIFICATION_META,
  formatCurrency,
} from "@/lib/format";

interface CategoryOption {
  id: number;
  slug: string;
  name: string;
  subcategories: string[];
}

interface ProviderProfileData {
  id: number;
  companyName: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  address: string;
  city: string;
  area: string;
  bio: string | null;
  yearsExperience: number;
  verificationStatus: string;
  verificationNotes: string | null;
  avgRating: number;
  totalReviews: number;
}

interface ProviderResourceItem {
  id: number;
  title: string;
  categorySlug: string;
  subcategory: string;
  description: string;
  specifications: string | null;
  priceRate: number;
  priceUnit: string;
  availabilityStatus: string;
  city: string;
  area: string;
  serviceRadiusKm: number;
  isActive: boolean;
}

interface ProviderBookingItem {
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
  customer: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
  };
  resource: {
    id: number;
    title: string;
    subcategory: string;
    priceUnit: string;
  };
}

interface ProviderReviewItem {
  id: number;
  rating: number;
  comment: string;
  createdAt: string | Date;
  customer: { id: number; name: string };
  resource: { id: number; title: string };
}

export default function ProviderDashboardClient({
  initialProfile,
  initialResources,
  initialBookings,
  initialReviews,
  categories,
}: {
  initialProfile: ProviderProfileData;
  initialResources: ProviderResourceItem[];
  initialBookings: ProviderBookingItem[];
  initialReviews: ProviderReviewItem[];
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"bookings" | "resources" | "profile" | "reviews">(
    "bookings"
  );
  const [profile, setProfile] = useState(initialProfile);
  const [resourcesList, setResourcesList] = useState(initialResources);
  const [bookingsList, setBookingsList] = useState(initialBookings);

  // Booking note / busy state
  const [busyBookingId, setBusyBookingId] = useState<number | null>(null);
  const [bookingNotes, setBookingNotes] = useState<Record<number, string>>({});

  // Add resource state
  const [showAddForm, setShowAddForm] = useState(false);
  const [resCategorySlug, setResCategorySlug] = useState(
    categories[0]?.slug || "vehicles"
  );
  const currentCatObj = categories.find((c) => c.slug === resCategorySlug);
  const [resSubcategory, setResSubcategory] = useState(
    categories[0]?.subcategories[0] || "JCB"
  );
  const [resTitle, setResTitle] = useState("");
  const [resSpecs, setResSpecs] = useState("");
  const [resDesc, setResDesc] = useState("");
  const [resPriceRate, setResPriceRate] = useState("1500");
  const [resPriceUnit, setResPriceUnit] = useState("per day");
  const [resRadius, setResRadius] = useState("35");
  const [creatingRes, setCreatingRes] = useState(false);
  const [resMessage, setResMessage] = useState("");

  // Profile form state
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");

  const verif =
    VERIFICATION_META[profile.verificationStatus] || VERIFICATION_META.pending;

  const pendingCount = bookingsList.filter((b) => b.status === "pending").length;

  async function updateBookingStatus(
    bookingId: number,
    status: "accepted" | "rejected" | "in_progress" | "completed"
  ) {
    setBusyBookingId(bookingId);
    try {
      const note = bookingNotes[bookingId];
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          ...(note ? { providerNotes: note } : {}),
        }),
      });
      if (res.ok) {
        setBookingsList((prev) =>
          prev.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  status,
                  providerNotes: note || b.providerNotes,
                }
              : b
          )
        );
        router.refresh();
      }
    } finally {
      setBusyBookingId(null);
    }
  }

  async function handleCreateResource(e: React.FormEvent) {
    e.preventDefault();
    setCreatingRes(true);
    setResMessage("");
    try {
      const res = await fetch("/api/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categorySlug: resCategorySlug,
          subcategory: resSubcategory,
          title: resTitle,
          specifications: resSpecs,
          description: resDesc,
          priceRate: Number(resPriceRate),
          priceUnit: resPriceUnit,
          serviceRadiusKm: Number(resRadius),
          city: profile.city,
          area: profile.area,
        }),
      });
      const data = await res.json();
      if (res.ok && data.resource) {
        setResourcesList((prev) => [data.resource, ...prev]);
        setResTitle("");
        setResSpecs("");
        setResDesc("");
        setShowAddForm(false);
        setResMessage("Resource added and published to WorkMate marketplace.");
        router.refresh();
      } else {
        setResMessage(data.error || "Failed to add resource.");
      }
    } finally {
      setCreatingRes(false);
    }
  }

  async function updateResourceAvailability(
    resourceId: number,
    availabilityStatus: "available" | "busy" | "unavailable"
  ) {
    const res = await fetch(`/api/resources/${resourceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ availabilityStatus }),
    });
    if (res.ok) {
      setResourcesList((prev) =>
        prev.map((r) =>
          r.id === resourceId ? { ...r, availabilityStatus } : r
        )
      );
      router.refresh();
    }
  }

  async function updateResourcePrice(resourceId: number, newPrice: number) {
    if (!Number.isFinite(newPrice) || newPrice <= 0) return;
    const res = await fetch(`/api/resources/${resourceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priceRate: newPrice }),
    });
    if (res.ok) {
      setResourcesList((prev) =>
        prev.map((r) =>
          r.id === resourceId ? { ...r, priceRate: Math.round(newPrice) } : r
        )
      );
      router.refresh();
    }
  }

  async function deleteResource(resourceId: number) {
    const res = await fetch(`/api/resources/${resourceId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setResourcesList((prev) => prev.filter((r) => r.id !== resourceId));
      router.refresh();
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg("");
    try {
      const res = await fetch("/api/provider/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: profile.companyName,
          contactName: profile.contactName,
          contactPhone: profile.contactPhone,
          contactEmail: profile.contactEmail,
          address: profile.address,
          city: profile.city,
          area: profile.area,
          yearsExperience: profile.yearsExperience,
          bio: profile.bio || "",
        }),
      });
      const data = await res.json();
      if (res.ok && data.profile) {
        setProfile(data.profile);
        setProfileMsg("Company & contact profile updated.");
        router.refresh();
      } else {
        setProfileMsg(data.error || "Could not update profile.");
      }
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
            Service Provider Module
          </span>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-extrabold text-slate-900">
              {profile.companyName}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${verif.bg} ${verif.text}`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {verif.label}
            </span>
          </div>
          {profile.verificationNotes && (
            <p className="mt-1 text-xs text-slate-500">
              Admin Note: {profile.verificationNotes}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setTab("resources");
            setShowAddForm(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 transition"
        >
          <Plus className="h-4 w-4" />
          Add Vehicle / Worker / Tool
        </button>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Pending Requests
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-amber-600">
            {pendingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Bookings
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
            {bookingsList.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Listed Resources
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
            {resourcesList.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Customer Rating
          </p>
          <p className="mt-2 font-mono text-3xl font-extrabold text-emerald-600 flex items-center gap-2">
            {profile.avgRating > 0 ? profile.avgRating.toFixed(1) : "—"}
            <span className="text-xs font-sans font-medium text-slate-500">
              ({profile.totalReviews} reviews)
            </span>
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: "bookings", label: `Booking Requests (${bookingsList.length})` },
          { key: "resources", label: `My Listings (${resourcesList.length})` },
          { key: "profile", label: "Company & Contact Profile" },
          { key: "reviews", label: `Ratings & Reviews (${initialReviews.length})` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() =>
              setTab(
                item.key as "bookings" | "resources" | "profile" | "reviews"
              )
            }
            className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition ${
              tab === item.key
                ? "bg-amber-500 text-slate-950"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: BOOKINGS */}
      {tab === "bookings" && (
        <div className="space-y-4">
          {bookingsList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No booking requests yet.
            </div>
          ) : (
            bookingsList.map((b) => {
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
                        <span className="font-mono text-xs font-bold bg-slate-100 px-2.5 py-0.5 rounded">
                          {b.bookingCode}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${meta.bg} ${meta.text} ${meta.border}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <h3 className="mt-2 text-lg font-bold text-slate-900">
                        {b.resource.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Customer: <strong>{b.customer.name}</strong> •{" "}
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3 w-3" />{" "}
                          {b.customer.phone || b.customer.email}
                        </span>
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="font-mono text-xl font-extrabold text-slate-900">
                        {formatCurrency(b.estimatedTotal)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {b.durationUnits}{" "}
                        {b.resource.priceUnit.includes("hour")
                          ? "hr(s)"
                          : "day(s)"}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-amber-600" />
                      <span>{b.scheduledDate}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span>Arrival: {b.scheduledTime}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-amber-600 shrink-0" />
                      <span className="truncate">
                        {b.workLocation}, {b.workCity}
                      </span>
                    </div>
                  </div>

                  {b.customerNotes && (
                    <p className="text-xs text-slate-700 bg-amber-50/60 border border-amber-200 rounded-xl px-3.5 py-2">
                      <strong>Customer Instructions:</strong> {b.customerNotes}
                    </p>
                  )}

                  {["pending", "accepted", "in_progress"].includes(b.status) && (
                    <div className="flex flex-col sm:flex-row gap-3 pt-1">
                      <input
                        type="text"
                        value={bookingNotes[b.id] ?? b.providerNotes ?? ""}
                        onChange={(e) =>
                          setBookingNotes((prev) => ({
                            ...prev,
                            [b.id]: e.target.value,
                          }))
                        }
                        placeholder="Optional operator/dispatch note for customer..."
                        className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-amber-500 focus:bg-white focus:outline-none"
                      />

                      <div className="flex flex-wrap gap-2">
                        {b.status === "pending" && (
                          <>
                            <button
                              type="button"
                              disabled={busyBookingId === b.id}
                              onClick={() =>
                                updateBookingStatus(b.id, "accepted")
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                            >
                              {busyBookingId === b.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              )}
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={busyBookingId === b.id}
                              onClick={() =>
                                updateBookingStatus(b.id, "rejected")
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </>
                        )}

                        {b.status === "accepted" && (
                          <button
                            type="button"
                            disabled={busyBookingId === b.id}
                            onClick={() =>
                              updateBookingStatus(b.id, "in_progress")
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                          >
                            <Play className="h-3.5 w-3.5" />
                            Start Service
                          </button>
                        )}

                        {b.status === "in_progress" && (
                          <button
                            type="button"
                            disabled={busyBookingId === b.id}
                            onClick={() =>
                              updateBookingStatus(b.id, "completed")
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark Completed
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: RESOURCES */}
      {tab === "resources" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Manage Vehicles, Workers &amp; Tools
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              {showAddForm ? "Close Form" : "+ New Listing"}
            </button>
          </div>

          {resMessage && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-900">
              {resMessage}
            </div>
          )}

          {showAddForm && (
            <form
              onSubmit={handleCreateResource}
              className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm space-y-4"
            >
              <h3 className="text-base font-bold text-slate-900">
                Publish a New Resource
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Category *
                  </label>
                  <select
                    value={resCategorySlug}
                    onChange={(e) => {
                      const nextSlug = e.target.value;
                      setResCategorySlug(nextSlug);
                      const cat = categories.find((c) => c.slug === nextSlug);
                      setResSubcategory(cat?.subcategories[0] || "");
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Resource Type / Subcategory *
                  </label>
                  <select
                    value={resSubcategory}
                    onChange={(e) => setResSubcategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                  >
                    {(currentCatObj?.subcategories || []).map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Listing Title *
                </label>
                <input
                  type="text"
                  required
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  placeholder="e.g., JCB 3DX Backhoe Loader with Operator"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Rate (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={50}
                    value={resPriceRate}
                    onChange={(e) => setResPriceRate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Pricing Unit *
                  </label>
                  <select
                    value={resPriceUnit}
                    onChange={(e) => setResPriceUnit(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm"
                  >
                    <option value="per hour">per hour</option>
                    <option value="per day">per day</option>
                    <option value="per shift">per shift</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Service Radius (km)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={resRadius}
                    onChange={(e) => setResRadius(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Specifications / Experience Highlights
                </label>
                <input
                  type="text"
                  value={resSpecs}
                  onChange={(e) => setResSpecs(e.target.value)}
                  placeholder="e.g., 76 HP • 1.1 cu.m Bucket • Certified Operator"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={resDesc}
                  onChange={(e) => setResDesc(e.target.value)}
                  placeholder="Describe scope of work, attachments, or equipment condition..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={creatingRes}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
              >
                {creatingRes && <Loader2 className="h-4 w-4 animate-spin" />}
                Publish Listing
              </button>
            </form>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {resourcesList.map((r) => {
              const avail =
                AVAILABILITY_META[r.availabilityStatus] ||
                AVAILABILITY_META.available;
              return (
                <div
                  key={r.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                        {r.subcategory}
                      </span>
                      <h3 className="mt-1.5 text-base font-bold text-slate-900">
                        {r.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {r.area}, {r.city} • {r.serviceRadiusKm} km radius
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${avail.bg} ${avail.text}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${avail.dot}`} />
                      {avail.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">Rate ₹:</span>
                      <input
                        type="number"
                        defaultValue={r.priceRate}
                        onBlur={(e) =>
                          updateResourcePrice(r.id, Number(e.target.value))
                        }
                        className="w-24 rounded-lg border border-slate-200 px-2 py-1 font-mono text-sm font-bold"
                      />
                      <span className="text-xs text-slate-500">
                        {r.priceUnit}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={r.availabilityStatus}
                        onChange={(e) =>
                          updateResourceAvailability(
                            r.id,
                            e.target.value as
                              | "available"
                              | "busy"
                              | "unavailable"
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <option value="available">Available</option>
                        <option value="busy">Busy</option>
                        <option value="unavailable">Unavailable</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => deleteResource(r.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete listing"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: COMPANY PROFILE */}
      {tab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5 max-w-3xl"
        >
          <div className="flex items-center gap-2.5">
            <Building2 className="h-5 w-5 text-amber-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Company &amp; Contact Information
            </h2>
          </div>

          {profileMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-900">
              {profileMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Company / Business Name
              </label>
              <input
                type="text"
                required
                value={profile.companyName}
                onChange={(e) =>
                  setProfile({ ...profile, companyName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Primary Contact Person
              </label>
              <input
                type="text"
                required
                value={profile.contactName}
                onChange={(e) =>
                  setProfile({ ...profile, contactName: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Contact Phone
              </label>
              <input
                type="text"
                required
                value={profile.contactPhone}
                onChange={(e) =>
                  setProfile({ ...profile, contactPhone: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                required
                value={profile.contactEmail}
                onChange={(e) =>
                  setProfile({ ...profile, contactEmail: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                City
              </label>
              <input
                type="text"
                required
                value={profile.city}
                onChange={(e) =>
                  setProfile({ ...profile, city: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Area / Industrial Hub
              </label>
              <input
                type="text"
                required
                value={profile.area}
                onChange={(e) =>
                  setProfile({ ...profile, area: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Yard / Office Address
            </label>
            <input
              type="text"
              required
              value={profile.address}
              onChange={(e) =>
                setProfile({ ...profile, address: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              About Your Services
            </label>
            <textarea
              rows={3}
              value={profile.bio || ""}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Profile Changes
          </button>
        </form>
      )}

      {/* TAB 4: REVIEWS */}
      {tab === "reviews" && (
        <div className="space-y-4">
          {initialReviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No customer ratings received yet.
            </div>
          ) : (
            initialReviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {rev.customer.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      Service: {rev.resource.title}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="text-sm font-bold text-slate-900">
                      {rev.rating}.0
                    </span>
                  </div>
                </div>
                <p className="text-sm text-slate-700">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
