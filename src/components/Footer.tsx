import Link from "next/link";
import { HardHat } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500 text-slate-950">
            <HardHat className="h-3.5 w-3.5" />
          </div>
          <span className="font-bold text-slate-900">WorkMate</span>
          <span className="text-slate-400">•</span>
          <span>Construction Vehicles, Workers &amp; Tools</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-medium">
          <Link href="/browse" className="hover:text-amber-700">
            Browse
          </Link>
          <Link href="/nearby" className="hover:text-amber-700">
            Nearby Services
          </Link>
          <Link href="/complaints" className="hover:text-amber-700">
            Complaint Box
          </Link>
          <Link href="/login" className="hover:text-amber-700">
            Portals
          </Link>
        </div>
      </div>
    </footer>
  );
}
