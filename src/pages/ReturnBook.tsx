import { useState } from "react";
import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import {
  ArrowLeftRight,
  Search,
  BookOpen,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

type BorrowListRecord = {
  id: number;
  issueDate: string | Date;
  dueDate: string | Date;
  barcode: string;
  bookTitle: string;
  borrowerName?: string | null;
  borrowerEmail?: string | null;
};

export default function ReturnBook() {
  const [search, setSearch] = useState("");
  const [selectedRecord, setSelectedRecord] = useState<BorrowListRecord | null>(null);
  const [condition, setCondition] = useState<"good" | "damaged" | "lost">("good");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.borrow.list.useQuery({
    status: "borrowed",
    limit: 50,
  });

  const returnMutation = trpc.borrow.return.useMutation({
    onSuccess: (result) => {
      let msg = `Book returned successfully`;
      if (result.fineAmount > 0) {
        msg += `. A fine of $${result.fineAmount.toFixed(2)} has been applied.`;
      }
      setSuccess(msg);
      setSelectedRecord(null);
      setCondition("good");
      setSearch("");
      utils.borrow.list.invalidate();
      utils.copies.list.invalidate();
    },
    onError: (err) => setError(err.message),
  });

  const filteredRecords = (data?.records as BorrowListRecord[] | undefined)?.filter(
    (r) =>
      r.bookTitle.toLowerCase().includes(search.toLowerCase()) ||
      r.barcode.toLowerCase().includes(search.toLowerCase()) ||
      (r.borrowerName ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (r.borrowerEmail ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const handleReturn = () => {
    setSuccess("");
    setError("");
    if (!selectedRecord) {
      setError("Please select a borrow record");
      return;
    }
    returnMutation.mutate({
      borrowId: selectedRecord.id,
      condition,
    });
  };

  const overdueRecords = filteredRecords?.filter((r) => {
    const dueDate = new Date(r.dueDate);
    return dueDate < new Date();
  });

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Return Book</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Process book returns and assess condition
          </p>
        </div>

        {success && (
          <div className="mb-4 flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-700">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            {success}
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {!selectedRecord ? (
          <>
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by borrower, book title or barcode..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
            <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50 text-xs font-bold text-zinc-600 uppercase tracking-wider">
                Borrowed Books ({filteredRecords?.length ?? 0}) {overdueRecords && overdueRecords.length > 0 ? `• ${overdueRecords.length} overdue` : ""}
              </div>
              {isLoading ? (
                <div className="p-4 text-sm text-zinc-500">Loading...</div>
              ) : filteredRecords && filteredRecords.length > 0 ? (
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-zinc-100">
                      <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Borrower</th>
                      <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Book</th>
                      <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3 hidden sm:table-cell">Barcode</th>
                      <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Due</th>
                      <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filteredRecords.map((record) => {
                      const isOverdue = new Date(record.dueDate) < new Date();
                      return (
                        <tr key={record.id} className={isOverdue ? "bg-red-50/50" : ""}>
                          <td className="px-4 py-3">
                            <p className="text-xs font-medium text-zinc-900">{record.borrowerName ?? "Unknown"}</p>
                            <p className="text-[10px] text-zinc-500">{record.borrowerEmail ?? ""}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-zinc-900">{record.bookTitle}</td>
                          <td className="px-4 py-3 text-xs text-zinc-500 hidden sm:table-cell">{record.barcode}</td>
                          <td className="px-4 py-3">
                            <p className={`text-xs ${isOverdue ? "text-red-600 font-medium" : "text-zinc-600"}`}>
                              {new Date(record.dueDate).toLocaleDateString()}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => {
                                setSelectedRecord(record);
                                setCondition("good");
                              }}
                              className="px-3 py-1.5 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800"
                            >
                              Return
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="text-center py-12">
                  <ArrowLeftRight className="w-10 h-10 text-zinc-300 mx-auto mb-2" />
                  <p className="text-sm text-zinc-500">No borrowed books to return</p>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Return confirmation */
          <div className="bg-white border border-zinc-200 rounded-xl p-6">
            <h2 className="text-sm font-bold text-zinc-900 mb-4">Return Details</h2>

            <div className="p-4 bg-zinc-50 rounded-lg mb-5">
              <div className="flex items-center gap-3">
                <BookOpen className="w-5 h-5 text-zinc-600" />
                <div>
                  <p className="text-sm font-semibold text-zinc-900">{selectedRecord.bookTitle}</p>
                  <p className="text-xs text-zinc-500">{selectedRecord.barcode}</p>
                  <p className="text-xs text-zinc-500">Borrowed: {new Date(selectedRecord.issueDate).toLocaleDateString()}</p>
                  <p className="text-xs text-zinc-500">Due: {new Date(selectedRecord.dueDate).toLocaleDateString()}</p>
                </div>
              </div>
            </div>

            <div className="mb-5">
              <label className="block text-xs font-medium text-zinc-700 mb-2">Book Condition</label>
              <div className="grid grid-cols-3 gap-2">
                {(["good", "damaged", "lost"] as const).map((c) => (
                  <button
                    key={c}
                    onClick={() => setCondition(c)}
                    className={`px-4 py-2.5 rounded-lg text-xs font-medium capitalize transition-colors border
                      ${condition === c
                        ? c === "good" ? "bg-emerald-100 border-emerald-300 text-emerald-700"
                          : c === "damaged" ? "bg-orange-100 border-orange-300 text-orange-700"
                          : "bg-red-100 border-red-300 text-red-700"
                        : "bg-white border-zinc-200 text-zinc-600 hover:border-zinc-300"
                      }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {condition !== "good" && (
              <div className="mb-5 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700">
                <AlertCircle className="w-3.5 h-3.5 inline mr-1" />
                A fine will be automatically applied for {condition} book condition.
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                onClick={handleReturn}
                disabled={returnMutation.isPending}
                className="flex-1 px-4 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 disabled:opacity-50"
              >
                {returnMutation.isPending ? "Processing..." : "Confirm Return"}
              </button>
              <button
                onClick={() => setSelectedRecord(null)}
                className="px-4 py-2.5 border border-zinc-200 text-sm font-medium rounded-lg hover:bg-zinc-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
