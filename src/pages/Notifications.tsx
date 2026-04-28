import { useState } from "react";
import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import { Bell, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export default function Notifications() {
  const [filter, setFilter] = useState<"" | "read" | "unread">("");
  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.notifications.list.useQuery({
    isRead: filter || undefined,
    limit: 50,
  });

  const markRead = trpc.notifications.markRead.useMutation({
    onSuccess: async () => {
      await utils.notifications.list.invalidate();
      toast.success("Notification marked as read");
    },
    onError: (err) => toast.error(err.message),
  });

  const markAllRead = trpc.notifications.markAllRead.useMutation({
    onSuccess: async () => {
      await utils.notifications.list.invalidate();
      toast.success("All notifications marked as read");
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Notifications</h1>
            <p className="text-sm text-zinc-500 mt-1">Borrow, return, and fine alerts</p>
          </div>
          <button
            onClick={() => markAllRead.mutate()}
            className="px-3 py-2 text-xs font-medium border border-zinc-200 rounded-lg hover:bg-zinc-50"
          >
            Mark all read
          </button>
        </div>

        <div className="flex gap-2 mb-4">
          {(["", "unread", "read"] as const).map((item) => (
            <button
              key={item || "all"}
              onClick={() => setFilter(item)}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                filter === item ? "bg-zinc-900 text-white" : "bg-white border border-zinc-200 text-zinc-600"
              }`}
            >
              {item || "all"}
            </button>
          ))}
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200">
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Title</th>
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3 hidden md:table-cell">Message</th>
                <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Status</th>
                <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}><td colSpan={4} className="px-4 py-4 text-xs text-zinc-400">Loading...</td></tr>
                ))
              ) : data?.notifications.length ? (
                data.notifications.map((n) => (
                  <tr key={n.id} className={n.isRead === "unread" ? "bg-blue-50/40" : ""}>
                    <td className="px-4 py-3 text-xs font-medium text-zinc-900">{n.title}</td>
                    <td className="px-4 py-3 text-xs text-zinc-600 hidden md:table-cell">{n.message}</td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${n.isRead === "unread" ? "bg-amber-100 text-amber-700" : "bg-zinc-100 text-zinc-600"}`}>
                        {n.isRead}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {n.isRead === "unread" ? (
                        <button
                          onClick={() => markRead.mutate({ id: n.id })}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] border border-zinc-200 rounded hover:bg-zinc-50"
                        >
                          <CheckCircle2 className="w-3 h-3" /> read
                        </button>
                      ) : (
                        <span className="text-[10px] text-zinc-400 inline-flex items-center gap-1"><Bell className="w-3 h-3" /> done</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-sm text-zinc-500">No notifications yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}
