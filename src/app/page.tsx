import Link from "next/link";
import { db } from "@/db";
import {
  categories,
  resources,
  providerProfiles,
  bookings,
  reviews,
} from "@/db/schema";
import { asc, desc, eq, count } from "drizzle-orm";
import { ensureSeeded } from "@/db/seed";
import ResourceCard from "@/components/ResourceCard";
import { PRESET_LOCATIONS } from "@/lib/geo";
import {
  Truck,
  HardHat,
  Wrench,
  MapPin,
  Search,
  ArrowRight,
  CalendarClock,
  Star,
  MessageSquareWarning,
  ShieldCheck,
  CheckCircle2,
  User,
  Building2,
  SlidersHorizontal,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let dbUnavailable = false;
  let categoryList: (typeof categories.$inferSelect)[] = [];
  let featuredResources: Awaited<
    ReturnType<typeof db.query.resources.findMany>
  > &
    { provider: typeof providerProfiles.$inferSelect }[] = [];
  let topProviders: (typeof providerProfiles.$inferSelect)[] = [];
  let recentReviews: {
    id: number;
    rating: number;
    comment: string;
    customer: { id: number; name: string; city: string | null } | null;
    resource: { id: number; title: string; subcategory: string } | null;
  }[] = [];
  let resTotal = 0;
  let provTotal = 0;
  let bookTotal = 0;

  try {
    await ensureSeeded();

    const [
      cats,
      featRes,
      topProvs,
      recRevs,
      [resCount],
      [provCount],
      [bookCount],
    ] = await Promise.all([
      db.query.categories.findMany({
        where: eq(categories.isActive, true),
        orderBy: [asc(categories.sortOrder), asc(categories.id)],
      }),
      db.query.resources.findMany({
        where: eq(resources.isActive, true),
        with: { provider: true },
        orderBy: [desc(resources.id)],
        limit: 6,
      }),
      db.query.providerProfiles.findMany({
        where: eq(providerProfiles.verificationStatus, "verified"),
        orderBy: [
          desc(providerProfiles.avgRating),
          desc(providerProfiles.totalReviews),
        ],
        limit: 4,
      }),
      db.query.reviews.findMany({
        where: eq(reviews.isVisible, true),
        with: {
          customer: { columns: { id: true, name: true, city: true } },
          provider: { columns: { id: true, companyName: true } },
          resource: { columns: { id: true, title: true, subcategory: true } },
        },
        orderBy: [desc(reviews.createdAt)],
        limit: 3,
      }),
      db.select({ value: count() }).from(resources),
      db.select({ value: count() }).from(providerProfiles),
      db.select({ value: count() }).from(bookings),
    ]);

    categoryList = cats;
    featuredResources = featRes;
    topProviders = topProvs;
    recentReviews = recRevs;
    resTotal = resCount.value;
    provTotal = provCount.value;
    bookTotal = bookCount.value;
  } catch (err) {
    console.error("HomePage DB load error:", err);
    dbUnavailable = true;
  }

  const quickTags = ["JCB", "Hitachi Machine", "Plumber", "Electrician", "Drilling Machine"];

  return (
    <div className="bg-white text-slate-900">
      {dbUnavailable && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-center text-xs text-amber-900">
          <strong>Database setup required:</strong> Configure{" "}
          <code className="font-mono font-bold">DATABASE_URL</code> and{" "}
          <code className="font-mono font-bold">AUTH_SECRET</code> in Vercel
          Project Settings → Environment Variables and redeploy.
        </div>
      )}
      {/* 1. Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                Verified Construction Vehicles, Workers &amp; Tool Rentals
              </span>

              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl leading-[1.12]">
                Every Construction Resource,{" "}
                <span className="text-amber-600">Booked On Time.</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-600 max-w-xl leading-relaxed">
                Connect directly with nearby JCB &amp; Hitachi operators, skilled
                plumbers, electricians, masons, and commercial tool rental
                providers for residential and commercial sites.
              </p>

              {/* Search Bar */}
              <form
                action="/browse"
                method="GET"
                className="flex flex-col sm:flex-row gap-2 max-w-xl"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    name="q"
                    placeholder="Search JCB, Hitachi, Plumber, Drilling Machine..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400 transition"
                >
                  Search
                </button>
                <Link
                  href="/nearby"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <MapPin className="h-4 w-4 text-amber-600" />
                  Nearby
                </Link>
              </form>

              {/* Quick Searches */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-xs font-medium text-slate-400 mr-1">
                  Popular:
                </span>
                {quickTags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/browse?q=${encodeURIComponent(tag)}`}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 transition"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            </div>

            {/* Right Clean Metrics Panel */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold text-slate-500">
                  Listed Resources
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-slate-900">
                  {resTotal}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Vehicles, workers &amp; tools
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold text-slate-500">
                  Service Providers
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-amber-600">
                  {provTotal}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Verified fleet &amp; trade pros
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold text-slate-500">
                  Scheduled Jobs
                </p>
                <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-600">
                  {bookTotal}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Date &amp; time coordinated
                </p>
              </div>
              <Link
                href="/login"
                className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex flex-col justify-between hover:border-amber-400 transition"
              >
                <p className="text-xs font-bold text-amber-900">
                  Try Role Portals
                </p>
                <p className="text-[11px] text-slate-600 mt-1">
                  One-click Customer, Provider &amp; Admin demo login →
                </p>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Three Major Categories */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
              3 Major Categories
            </span>
            <h2 className="mt-0.5 text-xl sm:text-2xl font-extrabold text-slate-900">
              Explore by Resource Type
            </h2>
          </div>
          <Link
            href="/browse"
            className="text-xs font-bold text-amber-700 hover:underline inline-flex items-center gap-1"
          >
            View full catalog <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {categoryList.map((cat) => {
            const Icon =
              cat.slug === "vehicles"
                ? Truck
                : cat.slug === "workers"
                ? HardHat
                : Wrench;

            const iconBg =
              cat.slug === "vehicles"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : cat.slug === "workers"
                ? "bg-sky-50 text-sky-700 border-sky-200"
                : "bg-violet-50 text-violet-700 border-violet-200";

            return (
              <div
                key={cat.id}
                className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4 hover:border-amber-300 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {cat.name}
                    </h3>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {cat.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {cat.subcategories.map((sub) => (
                      <Link
                        key={sub}
                        href={`/browse?category=${cat.slug}&subcategory=${encodeURIComponent(
                          sub
                        )}`}
                        className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:border-amber-400 hover:text-amber-800 transition"
                      >
                        {sub}
                      </Link>
                    ))}
                  </div>
                </div>

                <Link
                  href={`/browse?category=${cat.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:underline"
                >
                  Browse {cat.name}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Nearby Services Spotlight */}
      <section className="border-y border-slate-200 bg-slate-50/50">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700">
              <MapPin className="h-3.5 w-3.5" />
              Nearby Services Finder
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Find Available Vehicles, Workers &amp; Tools Close to Your Site
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Pick a project zone or use live GPS to sort providers by distance
              and cut mobilization delays.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PRESET_LOCATIONS.slice(0, 4).map((loc) => (
              <Link
                key={`${loc.name}-${loc.area}`}
                href="/nearby"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-amber-400 hover:text-amber-800 transition"
              >
                {loc.area.split("&")[0].trim()}, {loc.name}
              </Link>
            ))}
            <Link
              href="/nearby"
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition"
            >
              Open Nearby Finder
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Available Resources Grid */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
              Ready for Dispatch
            </span>
            <h2 className="mt-0.5 text-xl sm:text-2xl font-extrabold text-slate-900">
              Popular Site Resources
            </h2>
          </div>
          <Link
            href="/browse"
            className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 hover:underline"
          >
            See all listings <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featuredResources.map((res) => (
            <ResourceCard key={res.id} item={res} />
          ))}
        </div>
      </section>

      {/* 5. How WorkMate Works */}
      <section className="border-y border-slate-200 bg-slate-50/40">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
              Simple 3-Step Workflow
            </span>
            <h2 className="mt-0.5 text-xl sm:text-2xl font-extrabold text-slate-900">
              How WorkMate Coordinates Your Project
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                  01
                </span>
                <MapPin className="h-4 w-4 text-amber-600" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                Select Resource &amp; Nearby Provider
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Browse JCBs, skilled trades, or rental tools, compare rates and
                customer ratings, and check distance from your site.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                  02
                </span>
                <CalendarClock className="h-4 w-4 text-amber-600" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                Schedule Date, Time &amp; Location
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Enter your work address, preferred arrival slot, and duration.
                Providers confirm requests and update live service status.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                  03
                </span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                Rate Service or Use Complaint Box
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Rate completed jobs with stars and reviews, or raise service
                issues in the Complaint Box for admin resolution.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Verified Providers & Recent Customer Reviews */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Verified Providers */}
          <div className="lg:col-span-6 space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Trusted Network
              </span>
              <h2 className="mt-0.5 text-lg font-extrabold text-slate-900">
                Verified Service Providers
              </h2>
            </div>

            <div className="space-y-2.5">
              {topProviders.map((prov) => (
                <div
                  key={prov.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                      <h3 className="text-sm font-bold text-slate-900 truncate">
                        {prov.companyName}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {prov.area}, {prov.city} • {prov.yearsExperience} yrs exp
                    </p>
                  </div>

                  <div className="shrink-0 flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-slate-900">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {prov.avgRating > 0 ? prov.avgRating.toFixed(1) : "New"}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Customer Reviews */}
          <div className="lg:col-span-6 space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                Verified Feedback
              </span>
              <h2 className="mt-0.5 text-lg font-extrabold text-slate-900">
                Recent Customer Reviews
              </h2>
            </div>

            <div className="space-y-2.5">
              {recentReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">
                      {rev.customer?.name}{" "}
                      <span className="font-normal text-slate-500">
                        on {rev.resource?.title}
                      </span>
                    </p>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Three Platform Modules + Complaint Box CTA */}
      <section className="border-t border-slate-200 bg-slate-50/40">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                Platform Modules
              </span>
              <h2 className="mt-0.5 text-xl font-extrabold text-slate-900">
                Built for Customers, Service Providers &amp; Admins
              </h2>
            </div>
            <Link
              href="/complaints"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 hover:underline"
            >
              <MessageSquareWarning className="h-3.5 w-3.5" />
              Open Complaint Box
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <User className="h-4 w-4 text-amber-600" />
                Customer Module
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Search vehicles, workers &amp; tools, find nearby services,
                schedule work site bookings, track live status, rate providers,
                and file complaints.
              </p>
              <Link
                href="/register"
                className="inline-block text-xs font-bold text-amber-700 hover:underline"
              >
                Register as Customer →
              </Link>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Building2 className="h-4 w-4 text-amber-600" />
                Service Provider Module
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                List machinery, skilled crew &amp; rental tools, set hourly or
                daily charges, manage availability, accept/reject bookings, and
                update job status.
              </p>
              <Link
                href="/register?role=provider"
                className="inline-block text-xs font-bold text-amber-700 hover:underline"
              >
                Join as Service Provider →
              </Link>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <SlidersHorizontal className="h-4 w-4 text-amber-600" />
                Admin Module
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Verify providers, manage categories &amp; resource listings,
                monitor all bookings, moderate reviews, and resolve Complaint
                Box tickets.
              </p>
              <Link
                href="/login"
                className="inline-block text-xs font-bold text-amber-700 hover:underline"
              >
                Access Demo Portals →
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
