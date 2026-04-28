import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import {
  Bookmark,
  Clock,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

export default function MyReservations() {
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const utils = trpc.useUtils();
  const { isAdmin } = useAuth();

  const myReservationsQuery = trpc.reservations.myReservations.useQuery(
    { limit: 50 },
    { enabled: !isAdmin },
  );

  const allReservationsQuery = trpc.reservations.list.useQuery(
    { limit: 100 },
    { enabled: isAdmin },
  );

  const data = isAdmin ? allReservationsQuery.data : myReservationsQuery.data;
  const isLoading = isAdmin ? allReservationsQuery.isLoading : myReservationsQuery.isLoading;
  const rows = data?.reservations as
    | Array<{
        id: number;
        userId: number;
        status: "active" | "fulfilled" | "cancelled" | "expired";
        reservationDate: string | Date;
        expiryDate: string | Date;
        bookTitle: string;
        bookAuthor: string;
        userName?: string;
        userEmail?: string;
      }>
    | undefined;

  const cancelMutation = trpc.reservations.cancel.useMutation({
    onSuccess: () => {
      utils.reservations.myReservations.invalidate();
      utils.reservations.list.invalidate();
      setCancellingId(null);
      toast.success("Reservation cancelled");
    },
    onError: (err) => {
      setCancellingId(null);
      toast.error(err.message);
    },
  });

  const handleCancel = (id: number) => {
    setCancellingId(id);
    cancelMutation.mutate({ id });
  };

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">
            {isAdmin ? "All Reservations" : "My Reservations"}
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            {isAdmin ? "View reservation table for all members" : "View and manage your book reservations"}
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-16 bg-zinc-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : rows && rows.length > 0 ? (
          <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50">
                    {isAdmin && (
                      <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">User</th>
                    )}
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Book</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Reserved</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Expires</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Status</th>
                    <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {rows.map((res) => {
                    const isActive = res.status === "active";
                    const isFulfilled = res.status === "fulfilled";

                    return (
                      <tr key={res.id} className="hover:bg-zinc-50">
                        {isAdmin && (
                          <td className="px-4 py-3">
                            <p className="text-xs font-medium text-zinc-900">{res.userName ?? `User #${res.userId}`}</p>
                            <p className="text-[10px] text-zinc-500">{res.userEmail ?? ""}</p>
                          </td>
                        )}
                        <td className="px-4 py-3">
                          <p className="text-sm font-semibold text-zinc-900 truncate">{res.bookTitle}</p>
                          <p className="text-xs text-zinc-500">{res.bookAuthor}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-zinc-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(res.reservationDate).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-zinc-500">
                          {new Date(res.expiryDate).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-[10px] px-2.5 py-1 rounded-full font-medium capitalize ${
                              isActive
                                ? "bg-blue-100 text-blue-700"
                                : isFulfilled
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-zinc-100 text-zinc-600"
                            }`}
                          >
                            {res.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {!isAdmin && isActive ? (
                            <button
                              onClick={() => handleCancel(res.id)}
                              disabled={cancellingId === res.id}
                              className="inline-flex items-center gap-1.5 p-1.5 rounded-lg hover:bg-red-50 text-zinc-400 hover:text-red-600 transition-colors"
                              title="Cancel reservation"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span className="text-zinc-300 text-xs">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="text-center py-16 bg-white border border-zinc-200 rounded-xl">
            <Bookmark className="w-12 h-12 text-zinc-300 mx-auto mb-3" />
            <p className="text-sm text-zinc-500">No reservations</p>
            <p className="text-xs text-zinc-400 mt-1">
              Reserve books from the catalog to see them here
            </p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
