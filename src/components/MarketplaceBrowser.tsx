"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Search,
  MapPin,
  Navigation,
  Loader2,
  RotateCcw,
} from "lucide-react";
import ResourceCard, { type ResourceCardItem } from "@/components/ResourceCard";
import { PRESET_LOCATIONS } from "@/lib/geo";

interface CategoryOption {
  id: number;
  slug: string;
  name: string;
  description: string;
  subcategories: string[];
}

interface MarketplaceBrowserProps {
  initialCategories: CategoryOption[];
  initialResources: ResourceCardItem[];
  defaultCategory?: string;
  defaultSubcategory?: string;
  defaultQuery?: string;
  nearbyMode?: boolean;
}

export default function MarketplaceBrowser({
  initialCategories,
  initialResources,
  defaultCategory = "all",
  defaultSubcategory = "all",
  defaultQuery = "",
  nearbyMode = false,
}: MarketplaceBrowserProps) {
  const [resources, setResources] =
    useState<ResourceCardItem[]>(initialResources);
  const [loading, setLoading] = useState(false);

  const [category, setCategory] = useState(defaultCategory);
  const [subcategory, setSubcategory] = useState(defaultSubcategory);
  const [query, setQuery] = useState(defaultQuery);
  const [availability, setAvailability] = useState("all");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState(nearbyMode ? "nearest" : "rating");

  const [useNearby, setUseNearby] = useState(nearbyMode);
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    nearbyMode
      ? {
          lat: PRESET_LOCATIONS[0].latitude,
          lng: PRESET_LOCATIONS[0].longitude,
        }
      : null
  );
  const [radiusKm, setRadiusKm] = useState(nearbyMode ? "35" : "50");
  const [locating, setLocating] = useState(false);

  const activeCategoryObj = initialCategories.find((c) => c.slug === category);
  const subcategories = activeCategoryObj?.subcategories || [];

  const fetchResources = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== "all") params.set("category", category);
      if (subcategory !== "all") params.set("subcategory", subcategory);
      if (query.trim()) params.set("q", query.trim());
      if (availability !== "all") params.set("availability", availability);
      if (maxPrice.trim()) params.set("maxPrice", maxPrice.trim());
      if (useNearby && coords) {
        params.set("lat", String(coords.lat));
        params.set("lng", String(coords.lng));
        params.set("radiusKm", radiusKm);
        params.set("sort", sort === "rating" ? "nearest" : sort);
      } else {
        params.set("sort", sort);
      }

      const res = await fetch(`/api/resources?${params.toString()}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.resources)) {
        setResources(data.resources);
      }
    } finally {
      setLoading(false);
    }
  }, [
    category,
    subcategory,
    query,
    availability,
    maxPrice,
    sort,
    useNearby,
    coords,
    radiusKm,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchResources();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchResources]);

  function handlePresetChange(idx: number) {
    setSelectedPresetIdx(idx);
    const loc = PRESET_LOCATIONS[idx];
    setUseNearby(true);
    setCoords({ lat: loc.latitude, lng: loc.longitude });
    setSort("nearest");
  }

  function handleUseGps() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUseNearby(true);
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setSort("nearest");
        setLocating(false);
      },
      () => {
        setLocating(false);
        const fallback = PRESET_LOCATIONS[0];
        setUseNearby(true);
        setCoords({ lat: fallback.latitude, lng: fallback.longitude });
      },
      { timeout: 6000 }
    );
  }

  function resetFilters() {
    setCategory("all");
    setSubcategory("all");
    setQuery("");
    setAvailability("all");
    setMaxPrice("");
    if (!nearbyMode) {
      setUseNearby(false);
      setCoords(null);
      setSort("rating");
    } else {
      setSort("nearest");
      setRadiusKm("50");
    }
  }

  return (
    <div className="space-y-4">
      {/* Compact Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setSubcategory("all");
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              category === "all"
                ? "bg-amber-500 text-slate-950"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            All
          </button>
          {initialCategories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => {
                setCategory(cat.slug);
                setSubcategory("all");
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                category === cat.slug
                  ? "bg-amber-500 text-slate-950"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {cat.name}
            </button>
          ))}

          {subcategories.length > 0 && (
            <select
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              className="ml-auto rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="all">All Types</option>
              {subcategories.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4 relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search JCB, plumber, drill..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700"
            >
              <option value="all">Any Status</option>
              <option value="available">Available</option>
              <option value="busy">Busy</option>
            </select>
          </div>

          <div className="lg:col-span-3 flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            <select
              value={useNearby ? String(selectedPresetIdx) : ""}
              onChange={(e) => {
                if (e.target.value === "") {
                  setUseNearby(false);
                  setCoords(null);
                  setSort("rating");
                } else {
                  handlePresetChange(Number(e.target.value));
                }
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-700"
            >
              {!nearbyMode && <option value="">Location (Optional)</option>}
              {PRESET_LOCATIONS.map((loc, idx) => (
                <option key={`${loc.name}-${loc.area}`} value={idx}>
                  {loc.area}, {loc.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleUseGps}
              disabled={locating}
              title="Use GPS"
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50"
            >
              {locating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Navigation className="h-3.5 w-3.5 text-amber-600" />
              )}
            </button>
          </div>

          <div className="lg:col-span-3 flex items-center gap-1.5">
            {useNearby && (
              <select
                value={radiusKm}
                onChange={(e) => setRadiusKm(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-700"
              >
                <option value="10">10 km</option>
                <option value="25">25 km</option>
                <option value="35">35 km</option>
                <option value="50">50 km</option>
                <option value="150">150 km</option>
              </select>
            )}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-700"
            >
              <option value="rating">Top Rated</option>
              {useNearby && <option value="nearest">Nearest</option>}
              <option value="price_asc">Price Low</option>
              <option value="price_desc">Price High</option>
            </select>
            <button
              type="button"
              onClick={resetFilters}
              title="Reset filters"
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          {loading
            ? "Updating..."
            : `${resources.length} ${
                resources.length === 1 ? "resource" : "resources"
              } found`}
        </span>
      </div>

      {/* Grid */}
      {resources.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
          <p className="text-sm font-bold text-slate-800">
            No matching resources found
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((item) => (
            <ResourceCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
