import { NextResponse } from "next/server";
import { db } from "@/db";
import { resources, categories, providerProfiles } from "@/db/schema";
import { and, desc, eq, ilike, lte, or } from "drizzle-orm";
import { getSessionUser } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";
import { calculateDistanceKm, getCityCoordinates } from "@/lib/geo";

export async function GET(request: Request) {
  try {
    await ensureSeeded();
    const { searchParams } = new URL(request.url);

    const category = searchParams.get("category")?.trim() || "";
    const subcategory = searchParams.get("subcategory")?.trim() || "";
    const q = searchParams.get("q")?.trim() || "";
    const city = searchParams.get("city")?.trim() || "";
    const availability = searchParams.get("availability")?.trim() || "";
    const maxPriceStr = searchParams.get("maxPrice")?.trim() || "";
    const latStr = searchParams.get("lat")?.trim() || "";
    const lngStr = searchParams.get("lng")?.trim() || "";
    const radiusStr = searchParams.get("radiusKm")?.trim() || "";
    const sort = searchParams.get("sort")?.trim() || "rating";
    const providerIdStr = searchParams.get("providerId")?.trim() || "";
    const includeInactive = searchParams.get("includeInactive") === "true";

    const conditions = [];

    if (!includeInactive) {
      conditions.push(eq(resources.isActive, true));
    }
    if (category && category !== "all") {
      conditions.push(eq(resources.categorySlug, category));
    }
    if (subcategory && subcategory !== "all") {
      conditions.push(eq(resources.subcategory, subcategory));
    }
    if (city && city !== "all") {
      conditions.push(ilike(resources.city, `%${city}%`));
    }
    if (availability && availability !== "all") {
      conditions.push(
        eq(
          resources.availabilityStatus,
          availability as "available" | "busy" | "unavailable"
        )
      );
    }
    if (maxPriceStr && !Number.isNaN(Number(maxPriceStr))) {
      conditions.push(lte(resources.priceRate, Number(maxPriceStr)));
    }
    if (providerIdStr && Number.isInteger(Number(providerIdStr))) {
      conditions.push(eq(resources.providerId, Number(providerIdStr)));
    }
    if (q) {
      const pattern = `%${q}%`;
      conditions.push(
        or(
          ilike(resources.title, pattern),
          ilike(resources.description, pattern),
          ilike(resources.subcategory, pattern),
          ilike(resources.specifications, pattern),
          ilike(resources.area, pattern),
          ilike(resources.city, pattern)
        )!
      );
    }

    const rows = await db.query.resources.findMany({
      where: conditions.length > 0 ? and(...conditions) : undefined,
      with: {
        provider: true,
        category: true,
      },
      orderBy: [desc(resources.createdAt)],
    });

    const hasCoords =
      latStr !== "" &&
      lngStr !== "" &&
      !Number.isNaN(Number(latStr)) &&
      !Number.isNaN(Number(lngStr));

    const userLat = hasCoords ? Number(latStr) : null;
    const userLng = hasCoords ? Number(lngStr) : null;
    const radiusKm =
      radiusStr !== "" && !Number.isNaN(Number(radiusStr))
        ? Number(radiusStr)
        : null;

    let enriched = rows.map((item) => {
      const distanceKm =
        userLat !== null && userLng !== null
          ? calculateDistanceKm(userLat, userLng, item.latitude, item.longitude)
          : null;
      return {
        ...item,
        distanceKm,
      };
    });

    if (radiusKm !== null && userLat !== null && userLng !== null) {
      enriched = enriched.filter(
        (item) => item.distanceKm !== null && item.distanceKm <= radiusKm
      );
    }

    if (sort === "nearest" && userLat !== null && userLng !== null) {
      enriched.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    } else if (sort === "price_asc") {
      enriched.sort((a, b) => a.priceRate - b.priceRate);
    } else if (sort === "price_desc") {
      enriched.sort((a, b) => b.priceRate - a.priceRate);
    } else {
      enriched.sort((a, b) => {
        const ratingDiff = (b.provider?.avgRating ?? 0) - (a.provider?.avgRating ?? 0);
        if (ratingDiff !== 0) return ratingDiff;
        return b.id - a.id;
      });
    }

    return NextResponse.json({ resources: enriched });
  } catch (error) {
    console.error("GET resources error:", error);
    return NextResponse.json(
      { error: "Failed to load resources." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user || (user.role !== "provider" && user.role !== "admin")) {
      return NextResponse.json(
        { error: "Provider authentication required." },
        { status: 403 }
      );
    }

    const body = await request.json();

    let providerProfile = user.providerProfile;
    if (!providerProfile && user.role === "admin" && body.providerId) {
      providerProfile = await db.query.providerProfiles.findFirst({
        where: eq(providerProfiles.id, Number(body.providerId)),
      });
    }

    if (!providerProfile) {
      return NextResponse.json(
        { error: "Provider profile not found." },
        { status: 400 }
      );
    }

    const categorySlug = String(body.categorySlug || "").trim();
    const categoryRow = await db.query.categories.findFirst({
      where: eq(categories.slug, categorySlug),
    });

    if (!categoryRow) {
      return NextResponse.json(
        { error: "Valid category is required." },
        { status: 400 }
      );
    }

    const title = String(body.title || "").trim();
    const subcategory = String(body.subcategory || "").trim();
    const description = String(body.description || "").trim();
    const priceRate = Number(body.priceRate);
    const priceUnit = String(body.priceUnit || "per day").trim();

    if (!title || !subcategory || !description || !Number.isFinite(priceRate) || priceRate <= 0) {
      return NextResponse.json(
        { error: "Title, subcategory, description, and valid price rate are required." },
        { status: 400 }
      );
    }

    const city = String(body.city || providerProfile.city).trim();
    const area = String(body.area || providerProfile.area).trim();
    const fallbackCoords = getCityCoordinates(city);
    const latitude =
      typeof body.latitude === "number"
        ? body.latitude
        : providerProfile.latitude || fallbackCoords.latitude;
    const longitude =
      typeof body.longitude === "number"
        ? body.longitude
        : providerProfile.longitude || fallbackCoords.longitude;

    const [created] = await db
      .insert(resources)
      .values({
        providerId: providerProfile.id,
        categoryId: categoryRow.id,
        categorySlug: categoryRow.slug,
        subcategory,
        title,
        description,
        specifications: body.specifications ? String(body.specifications).trim() : null,
        priceRate: Math.round(priceRate),
        priceUnit,
        availabilityStatus:
          body.availabilityStatus === "busy" || body.availabilityStatus === "unavailable"
            ? body.availabilityStatus
            : "available",
        city,
        area,
        latitude,
        longitude,
        serviceRadiusKm: Number(body.serviceRadiusKm) || 35,
        isActive: true,
      })
      .returning();

    return NextResponse.json({ resource: created }, { status: 201 });
  } catch (error) {
    console.error("POST resource error:", error);
    return NextResponse.json(
      { error: "Failed to create resource." },
      { status: 500 }
    );
  }
}
