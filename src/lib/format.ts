export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export const BOOKING_STATUS_META: Record<
  string,
  { label: string; bg: string; text: string; border: string }
> = {
  pending: {
    label: "Pending Approval",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
  },
  accepted: {
    label: "Accepted",
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
  },
  in_progress: {
    label: "In Progress",
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
  },
  completed: {
    label: "Completed",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
  },
  rejected: {
    label: "Rejected",
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
  },
  cancelled: {
    label: "Cancelled",
    bg: "bg-slate-100",
    text: "text-slate-600",
    border: "border-slate-200",
  },
};

export const AVAILABILITY_META: Record<
  string,
  { label: string; dot: string; bg: string; text: string }
> = {
  available: {
    label: "Available Now",
    dot: "bg-emerald-500",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
  },
  busy: {
    label: "Booked / Busy",
    dot: "bg-amber-500",
    bg: "bg-amber-50",
    text: "text-amber-700",
  },
  unavailable: {
    label: "Unavailable",
    dot: "bg-slate-400",
    bg: "bg-slate-100",
    text: "text-slate-600",
  },
};

export const VERIFICATION_META: Record<
  string,
  { label: string; bg: string; text: string }
> = {
  verified: {
    label: "Verified Provider",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
  },
  pending: {
    label: "Verification Pending",
    bg: "bg-amber-50",
    text: "text-amber-700",
  },
  rejected: {
    label: "Verification Rejected",
    bg: "bg-rose-50",
    text: "text-rose-700",
  },
};

export const COMPLAINT_STATUS_META: Record<
  string,
  { label: string; bg: string; text: string }
> = {
  open: {
    label: "Open",
    bg: "bg-rose-50",
    text: "text-rose-700",
  },
  in_review: {
    label: "In Review",
    bg: "bg-amber-50",
    text: "text-amber-700",
  },
  resolved: {
    label: "Resolved",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
  },
  dismissed: {
    label: "Dismissed",
    bg: "bg-slate-100",
    text: "text-slate-600",
  },
};
