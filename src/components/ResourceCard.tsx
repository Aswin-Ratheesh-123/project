import Link from "next/link";
import {
  Truck,
  HardHat,
  Wrench,
  MapPin,
  Star,
  ShieldCheck,
} from "lucide-react";
import { AVAILABILITY_META, formatCurrency } from "@/lib/format";

export interface ResourceCardItem {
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
  distanceKm?: number | null;
  provider?: {
    id: number;
    companyName: string;
    verificationStatus: string;
    avgRating: number;
    totalReviews: number;
  } | null;
}

export default function ResourceCard({ item }: { item: ResourceCardItem }) {
  const avail =
    AVAILABILITY_META[item.availabilityStatus] || AVAILABILITY_META.available;

  const CategoryIcon =
    item.categorySlug === "vehicles"
      ? Truck
      : item.categorySlug === "workers"
      ? HardHat
      : Wrench;

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-amber-400">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
            <CategoryIcon className="h-3 w-3" />
            {item.subcategory}
          </span>

          <div className="flex items-center gap-2">
            {typeof item.distanceKm === "number" && (
              <span className="text-[11px] font-semibold text-amber-700">
                {item.distanceKm} km
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${avail.bg} ${avail.text}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${avail.dot}`} />
              {avail.label}
            </span>
          </div>
        </div>

        <Link href={`/resources/${item.id}`} className="block">
          <h3 className="text-sm font-bold text-slate-900 hover:text-amber-700 transition line-clamp-1">
            {item.title}
          </h3>
        </Link>

        <p className="text-xs text-slate-500 line-clamp-2">{item.description}</p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1">
            <span className="font-mono text-base font-bold text-slate-900">
              {formatCurrency(item.priceRate)}
            </span>
            <span className="text-[11px] text-slate-500">{item.priceUnit}</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
            <span className="inline-flex items-center gap-0.5 truncate">
              <MapPin className="h-3 w-3 shrink-0" />
              {item.area}, {item.city}
            </span>
            {item.provider?.verificationStatus === "verified" && (
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            )}
            <span className="inline-flex items-center gap-0.5 shrink-0 font-semibold text-slate-700">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {item.provider?.avgRating && item.provider.avgRating > 0
                ? item.provider.avgRating.toFixed(1)
                : "New"}
            </span>
          </div>
        </div>

        <Link
          href={`/resources/${item.id}`}
          className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition"
        >
          Book
        </Link>
      </div>
    </div>
  );
}
