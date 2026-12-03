import { db } from "@/db";
import { categories, resources } from "@/db/schema";
import { and, asc, desc, eq, ilike, or } from "drizzle-orm";
import { ensureSeeded } from "@/db/seed";
import MarketplaceBrowser from "@/components/MarketplaceBrowser";

export const dynamic = "force-dynamic";

export default async function BrowsePage({
  searchParams,
}: PageProps<"/browse">) {
  const params = await searchParams;
  const defaultCategory =
    typeof params.category === "string" ? params.category : "all";
  const defaultSubcategory =
    typeof params.subcategory === "string" ? params.subcategory : "all";
  const defaultQuery = typeof params.q === "string" ? params.q : "";

  const conditions = [eq(resources.isActive, true)];
  if (defaultCategory !== "all") {
    conditions.push(eq(resources.categorySlug, defaultCategory));
  }
  if (defaultSubcategory !== "all") {
    conditions.push(eq(resources.subcategory, defaultSubcategory));
  }
  if (defaultQuery.trim()) {
    const pattern = `%${defaultQuery.trim()}%`;
    conditions.push(
      or(
        ilike(resources.title, pattern),
        ilike(resources.description, pattern),
        ilike(resources.subcategory, pattern),
        ilike(resources.area, pattern),
        ilike(resources.city, pattern)
      )!
    );
  }

  let categoryList: (typeof categories.$inferSelect)[] = [];
  let initialResources: Awaited<
    ReturnType<typeof db.query.resources.findMany>
  > = [];

  try {
    await ensureSeeded();
    const [cats, res] = await Promise.all([
      db.query.categories.findMany({
        where: eq(categories.isActive, true),
        orderBy: [asc(categories.sortOrder), asc(categories.id)],
      }),
      db.query.resources.findMany({
        where: and(...conditions),
        with: { provider: true },
        orderBy: [desc(resources.id)],
      }),
    ]);
    categoryList = cats;
    initialResources = res;
  } catch (err) {
    console.error("BrowsePage DB error:", err);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Browse Resources
        </h1>
        <p className="text-sm text-slate-500">
          Vehicles &amp; Machinery, Skilled Workers, and Tools &amp; Equipment.
        </p>
      </div>

      <MarketplaceBrowser
        initialCategories={categoryList}
        initialResources={initialResources}
        defaultCategory={defaultCategory}
        defaultSubcategory={defaultSubcategory}
        defaultQuery={defaultQuery}
      />
    </div>
  );
}
