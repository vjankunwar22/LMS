import { useState } from "react";
import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import {
  Search,
  Trash2,
  CheckCircle,
  Receipt,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function FineManagement() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [payConfirm, setPayConfirm] = useState<number | null>(null);

  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.fines.list.useQuery({
    paymentStatus: (statusFilter || undefined) as "paid" | "unpaid" | undefined,
    page,
    limit: 15,
  });

  const deleteMutation = trpc.fines.delete.useMutation({
    onSuccess: () => {
      utils.fines.list.invalidate();
      setDeleteConfirm(null);
      toast.success("Fine deleted");
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = trpc.fines.update.useMutation({
    onSuccess: () => {
      utils.fines.list.invalidate();
      setPayConfirm(null);
      toast.success("Fine marked as paid");
    },
    onError: (err) => toast.error(err.message),
  });

  const { data: summary } = trpc.fines.summary.useQuery();

  const statusColors: Record<string, string> = {
    paid: "bg-emerald-100 text-emerald-700",
    unpaid: "bg-red-100 text-red-700",
  };

  const fineTypeLabels: Record<string, string> = {
    late_return: "Late Return",
    lost_book: "Lost Book",
    damaged_book: "Damaged Book",
    manual_fine: "Manual Fine",
    library_card_lost: "Library Card Lost",
    library_misconduct: "Misconduct",
    admin_penalty: "Admin Penalty",
    book_accessory_missing: "Accessory Missing",
    other: "Other",
  };

  const getProcessingInfo = (remarks: string | null | undefined) => {
    const text = remarks ?? "";
    if (!text.includes("PAYMENT_REQUESTED_AT=")) return null;
    const requestedAt = text.match(/PAYMENT_REQUESTED_AT=([^;]+);/)?.[1] ?? "";
    const requestedBy = text.match(/REQUESTED_BY_USER_ID=([^;]+);/)?.[1] ?? "";
    return { requestedAt, requestedBy };
  };

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Fine Management</h1>
          <p className="text-sm text-zinc-500 mt-1">
            View and manage all library fines
          </p>
        </div>

        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white border border-zinc-200 rounded-xl p-4">
              <p className="text-[10px] text-zinc-400 uppercase tracking-wide font-medium">Total Fines</p>
              <p className="text-xl font-bold text-zinc-900">${summary.totalFines.toFixed(2)}</p>
            </div>
            <div className="bg-white border border-zinc-200 rounded-xl p-4">
              <p className="text-[10px] text-zinc-400 uppercase tracking-wide font-medium">Total Paid</p>
              <p className="text-xl font-bold text-emerald-700">${summary.totalPaid.toFixed(2)}</p>
            </div>
            <div className="bg-white border border-zinc-200 rounded-xl p-4">
              <p className="text-[10px] text-zinc-400 uppercase tracking-wide font-medium">Total Unpaid</p>
              <p className="text-xl font-bold text-red-700">${summary.totalUnpaid.toFixed(2)}</p>
            </div>
            <div className="bg-white border border-zinc-200 rounded-xl p-4">
              <p className="text-[10px] text-zinc-400 uppercase tracking-wide font-medium">Fine Types</p>
              <p className="text-xl font-bold text-zinc-900">{summary.byType.length}</p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search fines..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
          </div>
          <div className="flex gap-2">
            {["", "unpaid", "paid"].map((s) => (
              <button
                key={s}
                onClick={() => { setStatusFilter(s); setPage(1); }}
                className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors
                  ${statusFilter === s ? "bg-zinc-900 text-white" : "bg-white border border-zinc-200 text-zinc-600 hover:border-zinc-300"}`}
              >
                {s || "All"}
              </button>
            ))}
          </div>
        </div>

        {/* Fines Table */}
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 bg-zinc-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50">
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Fine</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3 hidden sm:table-cell">Type</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Amount</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Status</th>
                    <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {data?.fines.map((fine) => (
                    <tr key={fine.id} className="hover:bg-zinc-50 transition-colors">
                      <td className="px-4 py-3">
                        <div>
                          <p className="text-sm font-medium text-zinc-900">{fine.title}</p>
                          {fine.bookTitle && fine.bookTitle !== "N/A" && (
                            <p className="text-xs text-zinc-500">{fine.bookTitle}</p>
                          )}
                          {getProcessingInfo(fine.remarks) && fine.paymentStatus === "unpaid" && (
                            <p className="text-[10px] text-amber-700 mt-0.5">
                              Payment request by user #{getProcessingInfo(fine.remarks)?.requestedBy} on{" "}
                              {new Date(getProcessingInfo(fine.remarks)?.requestedAt ?? "").toLocaleString()}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <span className="text-[10px] px-2 py-0.5 bg-zinc-100 text-zinc-600 rounded-full">
                          {fineTypeLabels[fine.fineType] ?? fine.fineType}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-zinc-900">
                        ${Number(fine.amount).toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium capitalize ${statusColors[fine.paymentStatus]}`}>
                          {fine.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {fine.paymentStatus === "unpaid" && (
                            <button
                              onClick={() => setPayConfirm(fine.id)}
                              className="p-1.5 rounded-lg hover:bg-emerald-50 text-zinc-400 hover:text-emerald-600 transition-colors"
                              title="Mark as paid"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => setDeleteConfirm(fine.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-zinc-400 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {data?.fines.length === 0 && (
              <div className="text-center py-12">
                <Receipt className="w-10 h-10 text-zinc-300 mx-auto mb-2" />
                <p className="text-sm text-zinc-500">No fines found</p>
              </div>
            )}

            {data && data.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 p-4 border-t border-zinc-200">
                <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} className="p-1.5 rounded-lg border border-zinc-200 disabled:opacity-40">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs text-zinc-600">Page {page} of {data.totalPages}</span>
                <button onClick={() => setPage(Math.min(data.totalPages, page + 1))} disabled={page === data.totalPages} className="p-1.5 rounded-lg border border-zinc-200 disabled:opacity-40">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Pay Confirmation */}
        <Dialog open={!!payConfirm} onOpenChange={() => setPayConfirm(null)}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">Mark as Paid</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-zinc-600 mt-2">Mark this fine as paid?</p>
            <div className="flex items-center gap-3 mt-4">
              <button
                onClick={() => payConfirm && updateMutation.mutate({ id: payConfirm, paymentStatus: "paid" })}
                disabled={updateMutation.isPending}
                className="flex-1 px-4 py-2.5 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 disabled:opacity-50"
              >
                {updateMutation.isPending ? "Processing..." : "Mark Paid"}
              </button>
              <button onClick={() => setPayConfirm(null)} className="px-4 py-2.5 border border-zinc-200 text-sm font-medium rounded-lg hover:bg-zinc-50">
                Cancel
              </button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">Delete Fine</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-zinc-600 mt-2">This action cannot be undone.</p>
            <div className="flex items-center gap-3 mt-4">
              <button
                onClick={() => deleteConfirm && deleteMutation.mutate({ id: deleteConfirm })}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {deleteMutation.isPending ? "Deleting..." : "Delete"}
              </button>
              <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2.5 border border-zinc-200 text-sm font-medium rounded-lg hover:bg-zinc-50">
                Cancel
              </button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
