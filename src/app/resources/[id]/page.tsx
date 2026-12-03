import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { resources, reviews } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { ensureSeeded } from "@/db/seed";
import { getSessionUser } from "@/lib/auth";
import BookingPanel from "@/components/BookingPanel";
import { AVAILABILITY_META, VERIFICATION_META } from "@/lib/format";
import {
  ArrowLeft,
  MapPin,
  ShieldCheck,
  Star,
  Phone,
  Mail,
  Building2,
  Clock,
  Truck,
  HardHat,
  Wrench,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ResourceDetailPage({
  params,
}: PageProps<"/resources/[id]">) {
  await ensureSeeded();
  const { id } = await params;
  const resourceId = Number(id);
  if (!Number.isInteger(resourceId)) {
    notFound();
  }

  const [resource, currentUser] = await Promise.all([
    db.query.resources.findFirst({
      where: eq(resources.id, resourceId),
      with: {
        provider: true,
        category: true,
      },
    }),
    getSessionUser(),
  ]);

  if (!resource) {
    notFound();
  }

  const providerReviews = await db.query.reviews.findMany({
    where: and(
      eq(reviews.providerId, resource.providerId),
      eq(reviews.isVisible, true)
    ),
    with: {
      customer: { columns: { id: true, name: true, city: true } },
      resource: { columns: { id: true, title: true } },
    },
    orderBy: [desc(reviews.createdAt)],
    limit: 15,
  });

  const avail =
    AVAILABILITY_META[resource.availabilityStatus] ||
    AVAILABILITY_META.available;
  const verif =
    VERIFICATION_META[resource.provider.verificationStatus] ||
    VERIFICATION_META.pending;

  const CategoryIcon =
    resource.categorySlug === "vehicles"
      ? Truck
      : resource.categorySlug === "workers"
      ? HardHat
      : Wrench;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <Link
        href="/browse"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Resources
      </Link>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Details Column */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                  <CategoryIcon className="h-3.5 w-3.5" />
                  {resource.category?.name} • {resource.subcategory}
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${avail.bg} ${avail.text}`}
              >
                <span className={`h-2 w-2 rounded-full ${avail.dot}`} />
                {avail.label}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {resource.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-amber-600" />
                {resource.area}, {resource.city} (Serves {resource.serviceRadiusKm} km radius)
              </span>
            </div>

            {resource.specifications && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Specifications &amp; Capability
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">
                  {resource.specifications}
                </p>
              </div>
            )}

            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2">
                Service Description
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                {resource.description}
              </p>
            </div>
          </div>

          {/* Provider Profile Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-bold text-slate-900">
                      {resource.provider.companyName}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${verif.bg} ${verif.text}`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {verif.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Contact Person: {resource.provider.contactName} •{" "}
                    {resource.provider.yearsExperience} years experience
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="font-bold text-slate-900">
                  {resource.provider.avgRating > 0
                    ? resource.provider.avgRating.toFixed(1)
                    : "New"}
                </span>
                <span className="text-xs text-slate-600">
                  ({resource.provider.totalReviews} reviews)
                </span>
              </div>
            </div>

            {resource.provider.bio && (
              <p className="text-sm text-slate-600 leading-relaxed">
                {resource.provider.bio}
              </p>
            )}

            <div className="grid gap-3 sm:grid-cols-3 pt-2 border-t border-slate-100 text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-amber-600 shrink-0" />
                <span>{resource.provider.contactPhone}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-amber-600 shrink-0" />
                <span className="truncate">{resource.provider.contactEmail}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                <span>{resource.provider.area}, {resource.provider.city}</span>
              </div>
            </div>
          </div>

          {/* Customer Ratings & Reviews */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Customer Ratings &amp; Reviews ({providerReviews.length})
            </h2>

            {providerReviews.length === 0 ? (
              <p className="text-sm text-slate-500">
                No reviews yet for this provider. Completed bookings can be rated
                directly from the Customer Dashboard.
              </p>
            ) : (
              <div className="space-y-4">
                {providerReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {rev.customer?.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          Booked: {rev.resource?.title}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 border border-slate-200">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        <span className="text-xs font-bold text-slate-900">
                          {rev.rating}.0
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-slate-700">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Booking Form Column */}
        <div className="lg:col-span-5">
          <div className="sticky top-24">
            <BookingPanel
              resourceId={resource.id}
              resourceTitle={resource.title}
              priceRate={resource.priceRate}
              priceUnit={resource.priceUnit}
              availabilityStatus={resource.availabilityStatus}
              defaultCity={resource.city}
              currentUser={
                currentUser
                  ? {
                      id: currentUser.id,
                      name: currentUser.name,
                      role: currentUser.role,
                      city: currentUser.city,
                      address: currentUser.address,
                    }
                  : null
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
