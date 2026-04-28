import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import {
  Bookmark,
  Clock,
  X,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function MyReservations() {
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.reservations.myReservations.useQuery({ limit: 50 });

  const cancelMutation = trpc.reservations.cancel.useMutation({
    onSuccess: () => {
      utils.reservations.myReservations.invalidate();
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
      <div className="p-4 lg:p-8 max-w-5xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">My Reservations</h1>
          <p className="text-sm text-zinc-500 mt-1">
            View and manage your book reservations
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 bg-zinc-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : data?.reservations && data.reservations.length > 0 ? (
          <div className="space-y-3">
            {data.reservations.map((res) => {
              const isActive = res.status === "active";
              const isFulfilled = res.status === "fulfilled";

              return (
                <div
                  key={res.id}
                  className={`bg-white border rounded-xl p-4 flex items-center gap-4
                    ${isActive ? "border-blue-200" : "border-zinc-200"}`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0
                    ${isActive ? "bg-blue-100" : isFulfilled ? "bg-emerald-100" : "bg-zinc-100"}`}>
                    {isFulfilled ? (
                      <CheckCircle className="w-5 h-5 text-emerald-600" />
                    ) : isActive ? (
                      <Bookmark className="w-5 h-5 text-blue-600" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-zinc-600" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-zinc-900 truncate">
                      {res.bookTitle}
                    </h3>
                    <p className="text-xs text-zinc-500">{res.bookAuthor}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Reserved: {new Date(res.reservationDate).toLocaleDateString()}
                      </span>
                      {isActive && (
                        <span className="text-[10px] text-blue-600 font-medium">
                          Expires: {new Date(res.expiryDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium capitalize
                      ${isActive ? "bg-blue-100 text-blue-700" : isFulfilled ? "bg-emerald-100 text-emerald-700" : "bg-zinc-100 text-zinc-600"}`}>
                      {res.status}
                    </span>

                    {isActive && (
                      <button
                        onClick={() => handleCancel(res.id)}
                        disabled={cancellingId === res.id}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-zinc-400 hover:text-red-600 transition-colors"
                        title="Cancel reservation"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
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
