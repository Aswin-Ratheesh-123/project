"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ShieldAlert,
  Users,
  Layers,
  Calendar,
  MessageSquareWarning,
  Star,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Plus,
} from "lucide-react";
import {
  BOOKING_STATUS_META,
  COMPLAINT_STATUS_META,
  VERIFICATION_META,
  formatCurrency,
} from "@/lib/format";

interface AdminDataPayload {
  metrics: {
    totalCustomers: number;
    totalProviders: number;
    pendingVerifications: number;
    totalResources: number;
    totalBookings: number;
    activeBookings: number;
    completedBookings: number;
    openComplaints: number;
    totalReviews: number;
  };
  users: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    isActive: boolean;
    city: string | null;
  }[];
  providers: {
    id: number;
    companyName: string;
    contactName: string;
    contactPhone: string;
    contactEmail: string;
    city: string;
    area: string;
    yearsExperience: number;
    verificationStatus: string;
    verificationNotes: string | null;
    avgRating: number;
    totalReviews: number;
  }[];
  categories: {
    id: number;
    slug: string;
    name: string;
    description: string;
    icon: string;
    subcategories: string[];
    isActive: boolean;
  }[];
  resources: {
    id: number;
    title: string;
    categorySlug: string;
    subcategory: string;
    priceRate: number;
    priceUnit: string;
    availabilityStatus: string;
    city: string;
    isActive: boolean;
    provider: {
      id: number;
      companyName: string;
      verificationStatus: string;
    };
  }[];
  bookings: {
    id: number;
    bookingCode: string;
    workLocation: string;
    workCity: string;
    scheduledDate: string;
    scheduledTime: string;
    estimatedTotal: number;
    status: string;
    customer: { id: number; name: string; email: string };
    provider: { id: number; companyName: string };
    resource: { id: number; title: string; subcategory: string };
  }[];
  reviews: {
    id: number;
    rating: number;
    comment: string;
    isVisible: boolean;
    customer: { id: number; name: string };
    provider: { id: number; companyName: string };
    resource: { id: number; title: string };
  }[];
  complaints: {
    id: number;
    complaintCode: string;
    category: string;
    subject: string;
    description: string;
    status: string;
    adminResponse: string | null;
    customer: { id: number; name: string; email: string };
    provider: { id: number; companyName: string } | null;
    booking: { id: number; bookingCode: string } | null;
  }[];
}

export default function AdminDashboardClient({
  initialData,
  initialTab = "providers",
}: {
  initialData: AdminDataPayload;
  initialTab?: string;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [tab, setTab] = useState<string>(initialTab);

  // Complaint responses
  const [complaintDrafts, setComplaintDrafts] = useState<
    Record<number, string>
  >({});

  // New Category Form
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [newCatSubs, setNewCatSubs] = useState("");

  async function verifyProvider(
    providerId: number,
    verificationStatus: "verified" | "pending" | "rejected"
  ) {
    const notes =
      verificationStatus === "verified"
        ? "Verified by WorkMate Admin."
        : verificationStatus === "rejected"
        ? "Verification rejected. Please update documents/details."
        : "Pending admin verification.";
    const res = await fetch(`/api/admin/providers/${providerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verificationStatus, verificationNotes: notes }),
    });
    if (res.ok) {
      setData((prev) => ({
        ...prev,
        providers: prev.providers.map((p) =>
          p.id === providerId
            ? { ...p, verificationStatus, verificationNotes: notes }
            : p
        ),
      }));
      router.refresh();
    }
  }

  async function updateComplaint(
    complaintId: number,
    status: "open" | "in_review" | "resolved" | "dismissed"
  ) {
    const adminResponse = complaintDrafts[complaintId];
    const res = await fetch(`/api/complaints/${complaintId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        ...(typeof adminResponse === "string" ? { adminResponse } : {}),
      }),
    });
    if (res.ok) {
      setData((prev) => ({
        ...prev,
        complaints: prev.complaints.map((c) =>
          c.id === complaintId
            ? {
                ...c,
                status,
                adminResponse:
                  typeof adminResponse === "string"
                    ? adminResponse
                    : c.adminResponse,
              }
            : c
        ),
      }));
      router.refresh();
    }
  }

  async function updateBookingStatus(bookingId: number, status: string) {
    const res = await fetch(`/api/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setData((prev) => ({
        ...prev,
        bookings: prev.bookings.map((b) =>
          b.id === bookingId ? { ...b, status } : b
        ),
      }));
      router.refresh();
    }
  }

  async function toggleUserActive(userId: number, isActive: boolean) {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive }),
    });
    if (res.ok) {
      setData((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === userId ? { ...u, isActive } : u
        ),
      }));
      router.refresh();
    }
  }

  async function toggleResourceActive(resourceId: number, isActive: boolean) {
    const res = await fetch(`/api/resources/${resourceId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive }),
    });
    if (res.ok) {
      setData((prev) => ({
        ...prev,
        resources: prev.resources.map((r) =>
          r.id === resourceId ? { ...r, isActive } : r
        ),
      }));
      router.refresh();
    }
  }

  async function deleteResource(resourceId: number) {
    const res = await fetch(`/api/resources/${resourceId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setData((prev) => ({
        ...prev,
        resources: prev.resources.filter((r) => r.id !== resourceId),
      }));
      router.refresh();
    }
  }

  async function toggleReviewVisibility(reviewId: number, isVisible: boolean) {
    const res = await fetch(`/api/reviews/${reviewId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isVisible }),
    });
    if (res.ok) {
      setData((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId ? { ...r, isVisible } : r
        ),
      }));
      router.refresh();
    }
  }

  async function deleteReview(reviewId: number) {
    const res = await fetch(`/api/reviews/${reviewId}`, { method: "DELETE" });
    if (res.ok) {
      setData((prev) => ({
        ...prev,
        reviews: prev.reviews.filter((r) => r.id !== reviewId),
      }));
      router.refresh();
    }
  }

  async function toggleCategoryActive(categoryId: number, isActive: boolean) {
    const res = await fetch(`/api/categories/${categoryId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive }),
    });
    if (res.ok) {
      setData((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === categoryId ? { ...c, isActive } : c
        ),
      }));
      router.refresh();
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    const subcategories = newCatSubs
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newCatName,
        description: newCatDesc,
        subcategories,
      }),
    });
    const out = await res.json();
    if (res.ok && out.category) {
      setData((prev) => ({
        ...prev,
        categories: [...prev.categories, out.category],
      }));
      setNewCatName("");
      setNewCatDesc("");
      setNewCatSubs("");
      router.refresh();
    }
  }

  const tabs = [
    { key: "providers", label: `Providers (${data.providers.length})`, icon: ShieldCheck },
    { key: "complaints", label: `Complaint Box (${data.complaints.length})`, icon: MessageSquareWarning },
    { key: "bookings", label: `Bookings (${data.bookings.length})`, icon: Calendar },
    { key: "categories", label: `Categories (${data.categories.length})`, icon: Layers },
    { key: "resources", label: `Resources (${data.resources.length})`, icon: ShieldAlert },
    { key: "users", label: `Users & Reviews`, icon: Users },
  ];

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
          Admin Module
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">
          WorkMate Administrative Dashboard
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Verify service providers, manage categories and resources, monitor
          bookings, moderate reviews, and resolve Complaint Box tickets.
        </p>
      </div>

      {/* Overview KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Customers</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900">
            {data.metrics.totalCustomers}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">
            Providers (Pending)
          </p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900">
            {data.metrics.totalProviders}{" "}
            <span className="text-sm text-amber-600">
              ({data.metrics.pendingVerifications})
            </span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Total Resources</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900">
            {data.metrics.totalResources}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">
            Bookings (Active)
          </p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-600">
            {data.metrics.totalBookings}{" "}
            <span className="text-sm text-slate-500">
              ({data.metrics.activeBookings})
            </span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Open Complaints</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-rose-600">
            {data.metrics.openComplaints}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition ${
                tab === t.key
                  ? "bg-amber-500 text-slate-950"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. PROVIDERS VERIFICATION */}
      {tab === "providers" && (
        <div className="space-y-4">
          {data.providers.map((p) => {
            const verif =
              VERIFICATION_META[p.verificationStatus] ||
              VERIFICATION_META.pending;
            return (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-slate-900">
                      {p.companyName}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${verif.bg} ${verif.text}`}
                    >
                      {verif.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {p.contactName} • {p.contactPhone} • {p.contactEmail}
                  </p>
                  <p className="text-xs text-slate-500">
                    {p.area}, {p.city} • {p.yearsExperience} yrs experience •
                    Rating: {p.avgRating > 0 ? p.avgRating.toFixed(1) : "New"} (
                    {p.totalReviews})
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => verifyProvider(p.id, "verified")}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => verifyProvider(p.id, "rejected")}
                    className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. COMPLAINT BOX MANAGER */}
      {tab === "complaints" && (
        <div className="space-y-4">
          {data.complaints.map((c) => {
            const cMeta =
              COMPLAINT_STATUS_META[c.status] || COMPLAINT_STATUS_META.open;
            return (
              <div
                key={c.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold bg-slate-100 px-2 py-0.5 rounded">
                      {c.complaintCode}
                    </span>
                    <span className="text-xs font-semibold bg-amber-50 text-amber-800 px-2.5 py-0.5 rounded-full">
                      {c.category}
                    </span>
                    <span className="text-xs text-slate-500">
                      by {c.customer.name}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${cMeta.bg} ${cMeta.text}`}
                  >
                    {cMeta.label}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {c.subject}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">{c.description}</p>
                  {(c.booking || c.provider) && (
                    <p className="text-xs text-slate-500 mt-1">
                      {c.booking ? `Booking: ${c.booking.bookingCode}` : ""}{" "}
                      {c.provider ? `• Provider: ${c.provider.companyName}` : ""}
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-2">
                  <input
                    type="text"
                    value={complaintDrafts[c.id] ?? c.adminResponse ?? ""}
                    onChange={(e) =>
                      setComplaintDrafts((prev) => ({
                        ...prev,
                        [c.id]: e.target.value,
                      }))
                    }
                    placeholder="Write official resolution note..."
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {(["in_review", "resolved", "dismissed"] as const).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateComplaint(c.id, st)}
                          className={`rounded-xl px-3 py-2 text-xs font-bold ${
                            st === "resolved"
                              ? "bg-emerald-600 text-white"
                              : st === "in_review"
                              ? "bg-amber-500 text-slate-950"
                              : "bg-slate-200 text-slate-800"
                          }`}
                        >
                          Mark {st.replace("_", " ")}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. BOOKINGS */}
      {tab === "bookings" && (
        <div className="space-y-3">
          {data.bookings.map((b) => {
            const meta =
              BOOKING_STATUS_META[b.status] || BOOKING_STATUS_META.pending;
            return (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold bg-slate-100 px-2 py-0.5 rounded">
                      {b.bookingCode}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${meta.bg} ${meta.text} ${meta.border}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {b.resource.title} ({formatCurrency(b.estimatedTotal)})
                  </p>
                  <p className="text-xs text-slate-600">
                    Customer: {b.customer.name} → Provider:{" "}
                    {b.provider.companyName} • {b.scheduledDate} at{" "}
                    {b.scheduledTime} ({b.workCity})
                  </p>
                </div>

                <select
                  value={b.status}
                  onChange={(e) => updateBookingStatus(b.id, e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
                >
                  <option value="pending">pending</option>
                  <option value="accepted">accepted</option>
                  <option value="in_progress">in_progress</option>
                  <option value="completed">completed</option>
                  <option value="rejected">rejected</option>
                  <option value="cancelled">cancelled</option>
                </select>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. CATEGORIES */}
      {tab === "categories" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            {data.categories.map((cat) => (
              <div
                key={cat.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {cat.name}
                    </h3>
                    <p className="text-xs font-mono text-slate-400">
                      slug: {cat.slug}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCategoryActive(cat.id, !cat.isActive)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                      cat.isActive
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {cat.isActive ? "Active" : "Disabled"}
                  </button>
                </div>
                <p className="text-xs text-slate-600">{cat.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {cat.subcategories.map((sub) => (
                    <span
                      key={sub}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                    >
                      {sub}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddCategory}
            className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 h-fit"
          >
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Plus className="h-4 w-4 text-amber-600" />
              Add New Category
            </h3>
            <input
              type="text"
              required
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Category Name (e.g., Building Materials)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              required
              value={newCatDesc}
              onChange={(e) => setNewCatDesc(e.target.value)}
              placeholder="Description..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={newCatSubs}
              onChange={(e) => setNewCatSubs(e.target.value)}
              placeholder="Subcategories (comma-separated)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              Create Category
            </button>
          </form>
        </div>
      )}

      {/* 5. RESOURCES */}
      {tab === "resources" && (
        <div className="space-y-3">
          {data.resources.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {r.title}{" "}
                  <span className="text-xs font-normal text-slate-500">
                    ({r.subcategory})
                  </span>
                </p>
                <p className="text-xs text-slate-500">
                  {r.provider.companyName} • {r.city} •{" "}
                  {formatCurrency(r.priceRate)} {r.priceUnit}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleResourceActive(r.id, !r.isActive)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                    r.isActive
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {r.isActive ? "Listed" : "Hidden"}
                </button>
                <button
                  type="button"
                  onClick={() => deleteResource(r.id)}
                  className="rounded-xl p-2 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 6. USERS & REVIEWS */}
      {tab === "users" && (
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-3">
            <h3 className="text-base font-bold text-slate-900">
              Platform Accounts ({data.users.length})
            </h3>
            {data.users.map((u) => (
              <div
                key={u.id}
                className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {u.name}{" "}
                    <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase">
                      {u.role}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {u.email} • {u.city || "India"}
                  </p>
                </div>
                {u.role !== "admin" && (
                  <button
                    type="button"
                    onClick={() => toggleUserActive(u.id, !u.isActive)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      u.isActive
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {u.isActive ? "Active" : "Suspended"}
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h3 className="text-base font-bold text-slate-900">
              Ratings &amp; Reviews ({data.reviews.length})
            </h3>
            {data.reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-900">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {rev.rating}.0
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      {rev.customer.name} → {rev.provider.companyName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        toggleReviewVisibility(rev.id, !rev.isVisible)
                      }
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                      title={rev.isVisible ? "Hide review" : "Show review"}
                    >
                      {rev.isVisible ? (
                        <Eye className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <EyeOff className="h-4 w-4 text-slate-400" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteReview(rev.id)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      title="Delete review"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-600">{rev.comment}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
