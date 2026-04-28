import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import {
  Receipt,
  AlertCircle,
  CheckCircle,
  CreditCard,
  Clock,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export default function MyFines() {
  const [payingId, setPayingId] = useState<number | null>(null);
  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.fines.myFines.useQuery({ limit: 50 });

  const payMutation = trpc.fines.pay.useMutation({
    onSuccess: () => {
      utils.fines.myFines.invalidate();
      setPayingId(null);
      toast.success("Fine paid successfully");
    },
    onError: (err) => {
      setPayingId(null);
      toast.error(err.message);
    },
  });

  const handlePay = (id: number) => {
    setPayingId(id);
    payMutation.mutate({ id });
  };

  const totalUnpaid = data?.fines
    .filter((f) => f.paymentStatus === "unpaid")
    .reduce((sum, f) => sum + Number(f.amount), 0) ?? 0;

  const isProcessing = (remarks: string | null | undefined) =>
    (remarks ?? "").includes("PAYMENT_REQUESTED_AT=");

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">My Fines</h1>
            <p className="text-sm text-zinc-500 mt-1">
              View and pay your library fines
            </p>
          </div>
          {totalUnpaid > 0 && (
            <div className="flex items-center gap-3 px-4 py-2.5 bg-red-50 border border-red-100 rounded-xl">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <div>
                <p className="text-[10px] text-red-500 uppercase tracking-wide font-medium">Total Unpaid</p>
                <p className="text-lg font-bold text-red-700">${totalUnpaid.toFixed(2)}</p>
              </div>
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 bg-zinc-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : data?.fines && data.fines.length > 0 ? (
          <div className="space-y-3">
            {data.fines.map((fine) => {
              const isUnpaid = fine.paymentStatus === "unpaid";
              const processing = isUnpaid && isProcessing(fine.remarks);

              return (
                <div
                  key={fine.id}
                  className={`bg-white border rounded-xl p-4 flex items-center gap-4
                    ${processing ? "border-amber-200" : isUnpaid ? "border-red-200" : "border-zinc-200"}`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0
                    ${processing ? "bg-amber-100" : isUnpaid ? "bg-red-100" : "bg-emerald-100"}`}>
                    {processing ? (
                      <Clock className="w-5 h-5 text-amber-600" />
                    ) : isUnpaid ? (
                      <Receipt className="w-5 h-5 text-red-600" />
                    ) : (
                      <CheckCircle className="w-5 h-5 text-emerald-600" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-zinc-900 truncate">
                      {fine.title}
                    </h3>
                    {fine.bookTitle && fine.bookTitle !== "N/A" && (
                      <p className="text-xs text-zinc-500">{fine.bookTitle}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(fine.createdAt).toLocaleDateString()}
                      </span>
                      {fine.dueDate && isUnpaid && (
                        <span className="text-[10px] text-red-500 font-medium">
                          Due: {new Date(fine.dueDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <p className={`text-sm font-bold ${isUnpaid ? "text-red-700" : "text-emerald-700"}`}>
                      ${Number(fine.amount).toFixed(2)}
                    </p>

                    <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium capitalize
                      ${processing ? "bg-amber-100 text-amber-700" : isUnpaid ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}>
                      {processing ? "processing" : fine.paymentStatus}
                    </span>

                    {isUnpaid && !processing && (
                      <button
                        onClick={() => handlePay(fine.id)}
                        disabled={payingId === fine.id}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 text-white text-xs font-medium rounded-lg hover:bg-zinc-800 disabled:opacity-50 transition-colors"
                      >
                        <CreditCard className="w-3 h-3" />
                        {payingId === fine.id ? "Processing..." : "Pay"}
                      </button>
                    )}
                    {processing && (
                      <span className="text-[10px] text-amber-700 font-medium">
                        Awaiting admin approval
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 bg-white border border-zinc-200 rounded-xl">
            <Receipt className="w-12 h-12 text-zinc-300 mx-auto mb-3" />
            <p className="text-sm text-zinc-500">No fines</p>
            <p className="text-xs text-zinc-400 mt-1">
              Any fines you receive will appear here
            </p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
