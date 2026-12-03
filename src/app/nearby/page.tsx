import { db } from "@/db";
import { categories, resources } from "@/db/schema";
import { asc, desc, eq } from "drizzle-orm";
import { ensureSeeded } from "@/db/seed";
import MarketplaceBrowser from "@/components/MarketplaceBrowser";
import { PRESET_LOCATIONS, calculateDistanceKm } from "@/lib/geo";

export const dynamic = "force-dynamic";

export default async function NearbyPage() {
  let categoryList: (typeof categories.$inferSelect)[] = [];
  let allResources: Awaited<ReturnType<typeof db.query.resources.findMany>> = [];

  try {
    await ensureSeeded();
    const [cats, res] = await Promise.all([
      db.query.categories.findMany({
        where: eq(categories.isActive, true),
        orderBy: [asc(categories.sortOrder), asc(categories.id)],
      }),
      db.query.resources.findMany({
        where: eq(resources.isActive, true),
        with: { provider: true },
        orderBy: [desc(resources.id)],
      }),
    ]);
    categoryList = cats;
    allResources = res;
  } catch (err) {
    console.error("NearbyPage DB error:", err);
  }

  const defaultLoc = PRESET_LOCATIONS[0];
  const initialWithDistance = allResources
    .map((r) => ({
      ...r,
      distanceKm: calculateDistanceKm(
        defaultLoc.latitude,
        defaultLoc.longitude,
        r.latitude,
        r.longitude
      ),
    }))
    .filter((r) => r.distanceKm <= 35)
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Nearby Services
        </h1>
        <p className="text-sm text-slate-500">
          Find available vehicles, workers, and tools closest to your project
          location.
        </p>
      </div>

      <MarketplaceBrowser
        initialCategories={categoryList}
        initialResources={initialWithDistance}
        nearbyMode
      />
    </div>
  );
}
