import { useState } from "react";
import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import { BookOpen, Bookmark, Clock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export default function BookHistory() {
  const [tab, setTab] = useState<"reservations" | "borrowed">("reservations");
  const { isAdmin } = useAuth();
  const utils = trpc.useUtils();

  const reservationsQuery = trpc.reservations.list.useQuery(
    { limit: 100 },
    { enabled: tab === "reservations" },
  );

  const borrowedQuery = trpc.borrow.list.useQuery(
    { limit: 100 },
    { enabled: tab === "borrowed" },
  );

  const updateBorrowStatus = trpc.borrow.updateStatus.useMutation({
    onSuccess: async () => {
      await utils.borrow.list.invalidate();
      await utils.copies.list.invalidate();
      toast.success("Borrow status updated");
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Book History</h1>
          <p className="text-sm text-zinc-500 mt-1">Track all reservations and borrowed books</p>
        </div>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setTab("reservations")}
            className={`px-4 py-2 rounded-lg text-xs font-medium ${
              tab === "reservations" ? "bg-zinc-900 text-white" : "bg-white border border-zinc-200 text-zinc-600"
            }`}
          >
            All Reservations
          </button>
          <button
            onClick={() => setTab("borrowed")}
            className={`px-4 py-2 rounded-lg text-xs font-medium ${
              tab === "borrowed" ? "bg-zinc-900 text-white" : "bg-white border border-zinc-200 text-zinc-600"
            }`}
          >
            All Borrowed
          </button>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
          {tab === "reservations" ? (
            reservationsQuery.isLoading ? (
              <div className="p-4 text-sm text-zinc-500">Loading reservations...</div>
            ) : reservationsQuery.data?.reservations?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50">
                      <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">User</th>
                      <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Book</th>
                      <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Reserved</th>
                      <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Expires</th>
                      <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {reservationsQuery.data.reservations.map((res) => (
                      <tr key={res.id} className="hover:bg-zinc-50">
                        <td className="px-4 py-3">
                          <p className="text-xs font-medium text-zinc-900">{res.userName ?? `User #${res.userId}`}</p>
                          <p className="text-[10px] text-zinc-500">{res.userEmail ?? ""}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium text-zinc-900">{res.bookTitle}</p>
                          <p className="text-xs text-zinc-500">{res.bookAuthor}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-zinc-500">{new Date(res.reservationDate).toLocaleDateString()}</td>
                        <td className="px-4 py-3 text-xs text-zinc-500">{new Date(res.expiryDate).toLocaleDateString()}</td>
                        <td className="px-4 py-3">
                          <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium capitalize ${
                            res.status === "active"
                              ? "bg-blue-100 text-blue-700"
                              : res.status === "fulfilled"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-zinc-100 text-zinc-600"
                          }`}>
                            {res.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-12">
                <Bookmark className="w-10 h-10 text-zinc-300 mx-auto mb-2" />
                <p className="text-sm text-zinc-500">No reservations found</p>
              </div>
            )
          ) : borrowedQuery.isLoading ? (
            <div className="p-4 text-sm text-zinc-500">Loading borrowed records...</div>
          ) : borrowedQuery.data?.records?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50">
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Borrower</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Book</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Barcode</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Issued</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Due</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Status</th>
                    {isAdmin && (
                      <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Change</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {borrowedQuery.data.records.map((record) => (
                    <tr key={record.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-zinc-900">{record.borrowerName ?? "Unknown"}</p>
                        <p className="text-[10px] text-zinc-500">{record.borrowerEmail ?? ""}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium text-zinc-900">{record.bookTitle}</p>
                        <p className="text-xs text-zinc-500">{record.bookAuthor}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500">{record.barcode}</td>
                      <td className="px-4 py-3 text-xs text-zinc-500">
                        <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(record.issueDate).toLocaleDateString()}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500">{new Date(record.dueDate).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium capitalize ${
                          record.status === "borrowed"
                            ? "bg-blue-100 text-blue-700"
                            : record.status === "returned"
                              ? "bg-emerald-100 text-emerald-700"
                              : record.status === "overdue"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-zinc-100 text-zinc-600"
                        }`}>
                          {record.status}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3 text-right">
                          <select
                            value={record.status}
                            onChange={(e) =>
                              updateBorrowStatus.mutate({
                                borrowId: record.id,
                                status: e.target.value as "borrowed" | "returned" | "overdue" | "lost" | "damaged",
                              })
                            }
                            className="text-xs border border-zinc-200 rounded-lg px-2 py-1 bg-white"
                            disabled={updateBorrowStatus.isPending}
                          >
                            <option value="borrowed">borrowed</option>
                            <option value="returned">returned</option>
                            <option value="overdue">overdue</option>
                            <option value="lost">lost</option>
                            <option value="damaged">damaged</option>
                          </select>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <BookOpen className="w-10 h-10 text-zinc-300 mx-auto mb-2" />
              <p className="text-sm text-zinc-500">No borrowed records found</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
