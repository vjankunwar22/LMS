import { Link, useParams } from "react-router";
import AppLayout from "@/components/AppLayout";
import { trpc } from "@/providers/trpc";
import { ArrowLeft, Mail, User, Shield, BadgeCheck, BookMarked, Receipt, BookOpen, Clock } from "lucide-react";

export default function UserProfile() {
  const { id } = useParams<{ id: string }>();
  const userId = Number(id ?? "0");
  const { data, isLoading } = trpc.users.getById.useQuery({ id: userId }, { enabled: Number.isFinite(userId) && userId > 0 });
  const historyQuery = trpc.users.history.useQuery(
    { userId, page: 1, limit: 200 },
    { enabled: Number.isFinite(userId) && userId > 0 },
  );

  if (isLoading) {
    return (
      <AppLayout>
        <div className="p-4 lg:p-8 max-w-4xl mx-auto">
          <div className="animate-pulse space-y-3">
            <div className="h-4 w-40 rounded bg-zinc-200" />
            <div className="h-24 rounded-xl bg-zinc-200" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-16 rounded-lg bg-zinc-200" />
              <div className="h-16 rounded-lg bg-zinc-200" />
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!data) {
    return (
      <AppLayout>
        <div className="p-4 lg:p-8 max-w-4xl mx-auto text-center py-16">
          <p className="text-sm text-zinc-500">User not found</p>
          <Link to="/" className="text-xs text-zinc-900 font-medium hover:underline mt-2 inline-block">
            Back to dashboard
          </Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 mb-6 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </Link>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 mb-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center">
              <User className="w-6 h-6 text-zinc-500" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-zinc-900">{data.name ?? "Unknown user"}</h1>
              <p className="text-sm text-zinc-500 flex items-center gap-1 mt-1">
                <Mail className="w-3.5 h-3.5" />
                {data.email ?? "No email"}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700 capitalize">
                  <Shield className="w-3 h-3 inline mr-1" />
                  {data.role}
                </span>
                <span className={`text-[11px] px-2 py-0.5 rounded-full capitalize ${data.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-zinc-100 text-zinc-700"}`}>
                  <BadgeCheck className="w-3 h-3 inline mr-1" />
                  {data.status}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div className="bg-white border border-zinc-200 rounded-lg p-4">
            <p className="text-[11px] uppercase tracking-wide text-zinc-500 mb-1">Borrowed books</p>
            <p className="text-xl font-bold text-zinc-900 flex items-center gap-2">
              <BookMarked className="w-4 h-4 text-zinc-500" />
              {data.borrowedCount}
            </p>
          </div>
          <div className="bg-white border border-zinc-200 rounded-lg p-4">
            <p className="text-[11px] uppercase tracking-wide text-zinc-500 mb-1">Unpaid fines</p>
            <p className="text-xl font-bold text-zinc-900 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-zinc-500" />
              {data.unpaidFinesCount}
            </p>
          </div>
        </div>

        <p className="text-xs text-zinc-500 mt-4">
          Joined on {new Date(data.createdAt).toLocaleDateString()} • Last updated {new Date(data.updatedAt).toLocaleDateString()}
        </p>

        <div className="mt-6 bg-white border border-zinc-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-zinc-200 bg-zinc-50">
            <h2 className="text-sm font-bold text-zinc-900">Book History</h2>
            <p className="text-xs text-zinc-500 mt-0.5">All borrowed books for this user</p>
          </div>

          {historyQuery.isLoading ? (
            <div className="p-4 text-sm text-zinc-500">Loading history...</div>
          ) : historyQuery.data?.records.length ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-zinc-200 bg-zinc-50">
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Book</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Barcode</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Issued</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Due</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Returned</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {historyQuery.data.records.map((record) => (
                    <tr key={record.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-3.5 h-3.5 text-zinc-400" />
                          <div>
                            <p className="text-xs font-medium text-zinc-900">{record.bookTitle}</p>
                            <p className="text-[10px] text-zinc-500">{record.bookAuthor}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500">{record.barcode}</td>
                      <td className="px-4 py-3 text-xs text-zinc-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(record.issueDate).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500">{new Date(record.dueDate).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-xs text-zinc-500">
                        {record.returnDate ? new Date(record.returnDate).toLocaleDateString() : "Not returned"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-[10px] px-2.5 py-1 rounded-full font-medium capitalize
                            ${record.status === "borrowed" ? "bg-blue-100 text-blue-700" : ""}
                            ${record.status === "returned" ? "bg-emerald-100 text-emerald-700" : ""}
                            ${record.status === "overdue" ? "bg-amber-100 text-amber-700" : ""}
                            ${record.status === "lost" ? "bg-red-100 text-red-700" : ""}
                            ${record.status === "damaged" ? "bg-orange-100 text-orange-700" : ""}
                          `}
                        >
                          {record.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <BookOpen className="w-10 h-10 text-zinc-300 mx-auto mb-2" />
              <p className="text-sm text-zinc-500">No borrow history found</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
