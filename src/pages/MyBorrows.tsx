import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import {
  BookOpen,
  Clock,
  AlertCircle,
  ArrowRight,
  CheckCircle,
} from "lucide-react";

export default function MyBorrows() {
  const { data, isLoading } = trpc.borrow.myBorrows.useQuery({ limit: 50 });

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-5xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">My Borrowed Books</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Track your borrowed books and their due dates
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 bg-zinc-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : data?.records && data.records.length > 0 ? (
          <div className="space-y-3">
            {data.records.map((record) => {
              const isOverdue = record.status === "overdue";
              const isReturned = record.status === "returned";

              return (
                <div
                  key={record.id}
                  className={`bg-white border rounded-xl p-4 flex items-center gap-4 transition-colors
                    ${isOverdue ? "border-red-200" : isReturned ? "border-zinc-200 opacity-60" : "border-zinc-200"}`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0
                    ${isOverdue ? "bg-red-100" : isReturned ? "bg-zinc-100" : "bg-blue-100"}`}>
                    {isReturned ? (
                      <CheckCircle className="w-5 h-5 text-zinc-600" />
                    ) : isOverdue ? (
                      <AlertCircle className="w-5 h-5 text-red-600" />
                    ) : (
                      <BookOpen className="w-5 h-5 text-blue-600" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-zinc-900 truncate">
                      {record.bookTitle}
                    </h3>
                    <p className="text-xs text-zinc-500">{record.bookAuthor}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        Borrowed: {new Date(record.issueDate).toLocaleDateString()}
                      </span>
                      {!isReturned && (
                        <span className={`text-[10px] flex items-center gap-1 font-medium
                          ${isOverdue ? "text-red-600" : "text-zinc-500"}`}>
                          <ArrowRight className="w-3 h-3" />
                          Due: {new Date(record.dueDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium capitalize flex-shrink-0
                    ${isOverdue ? "bg-red-100 text-red-700" : isReturned ? "bg-zinc-100 text-zinc-600" : "bg-blue-100 text-blue-700"}`}>
                    {record.status}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 bg-white border border-zinc-200 rounded-xl">
            <BookOpen className="w-12 h-12 text-zinc-300 mx-auto mb-3" />
            <p className="text-sm text-zinc-500">No borrowed books</p>
            <p className="text-xs text-zinc-400 mt-1">
              Books you borrow will appear here
            </p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
