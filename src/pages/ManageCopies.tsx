import { useState } from "react";
import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import {
  BookCopy,
  Plus,
  Search,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function ManageCopies() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCopy, setEditingCopy] = useState<any>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    bookId: 0,
    barcode: "",
    shelfLocation: "",
    status: "available" as "available" | "borrowed" | "reserved" | "lost" | "damaged",
  });

  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.copies.list.useQuery({
    status: (statusFilter || undefined) as "available" | "borrowed" | "reserved" | "lost" | "damaged" | undefined,
    page,
    limit: 12,
  });

  const { data: booksList } = trpc.books.list.useQuery({ limit: 100 });

  const createMutation = trpc.copies.create.useMutation({
    onSuccess: () => {
      utils.copies.list.invalidate();
      closeModal();
      toast.success("Copy created");
    },
    onError: (err) => toast.error(err.message),
  });

  const updateMutation = trpc.copies.update.useMutation({
    onSuccess: () => {
      utils.copies.list.invalidate();
      closeModal();
      toast.success("Copy updated");
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = trpc.copies.delete.useMutation({
    onSuccess: () => {
      utils.copies.list.invalidate();
      setDeleteConfirm(null);
      toast.success("Copy deleted");
    },
    onError: (err) => toast.error(err.message),
  });

  const openModal = (copy?: any) => {
    if (copy) {
      setEditingCopy(copy);
      setFormData({
        bookId: copy.bookId,
        barcode: copy.barcode,
        shelfLocation: copy.shelfLocation ?? "",
        status: copy.status,
      });
    } else {
      setEditingCopy(null);
      setFormData({ bookId: 0, barcode: "", shelfLocation: "", status: "available" });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCopy(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCopy) {
      updateMutation.mutate({ id: editingCopy.id, ...formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const statusColors: Record<string, string> = {
    available: "bg-emerald-100 text-emerald-700",
    borrowed: "bg-amber-100 text-amber-700",
    reserved: "bg-blue-100 text-blue-700",
    lost: "bg-red-100 text-red-700",
    damaged: "bg-orange-100 text-orange-700",
  };

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Manage Copies</h1>
            <p className="text-sm text-zinc-500 mt-1">
              Manage individual book copies and their status
            </p>
          </div>
          <button
            onClick={() => openModal()}
            className="flex items-center gap-2 px-4 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 transition-colors self-start"
          >
            <Plus className="w-4 h-4" />
            Add Copy
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by barcode..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
          </div>
          <div className="flex gap-2">
            {["", "available", "borrowed", "reserved", "lost", "damaged"].map((s) => (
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

        {/* Copies Table */}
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
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Barcode</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Book</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3 hidden sm:table-cell">Shelf</th>
                    <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Status</th>
                    <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {data?.copies.map((copy) => (
                    <tr key={copy.id} className="hover:bg-zinc-50 transition-colors">
                      <td className="px-4 py-3 text-sm font-medium text-zinc-900">{copy.barcode}</td>
                      <td className="px-4 py-3 text-sm text-zinc-600">
                        {booksList?.books.find((b) => b.id === copy.bookId)?.title ?? `Book #${copy.bookId}`}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-500 hidden sm:table-cell">{copy.shelfLocation ?? "-"}</td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium capitalize ${statusColors[copy.status] ?? "bg-zinc-100 text-zinc-600"}`}>
                          {copy.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openModal(copy)}
                            className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-400 hover:text-zinc-600 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(copy.id)}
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

            {data?.copies.length === 0 && (
              <div className="text-center py-12">
                <BookCopy className="w-10 h-10 text-zinc-300 mx-auto mb-2" />
                <p className="text-sm text-zinc-500">No copies found</p>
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

        {/* Add/Edit Modal */}
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">
                {editingCopy ? "Edit Copy" : "Add New Copy"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Book *</label>
                <select
                  value={formData.bookId}
                  onChange={(e) => setFormData({ ...formData, bookId: parseInt(e.target.value) })}
                  required
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                >
                  <option value={0}>Select a book...</option>
                  {booksList?.books.map((book) => (
                    <option key={book.id} value={book.id}>{book.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Barcode *</label>
                <input
                  type="text"
                  value={formData.barcode}
                  onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                  required
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Shelf Location</label>
                <input
                  type="text"
                  value={formData.shelfLocation}
                  onChange={(e) => setFormData({ ...formData, shelfLocation: e.target.value })}
                  placeholder="e.g., A-1-1"
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                >
                  <option value="available">Available</option>
                  <option value="borrowed">Borrowed</option>
                  <option value="reserved">Reserved</option>
                  <option value="lost">Lost</option>
                  <option value="damaged">Damaged</option>
                </select>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : editingCopy ? "Update Copy" : "Add Copy"}
                </button>
                <button type="button" onClick={closeModal} className="px-4 py-2.5 border border-zinc-200 text-sm font-medium rounded-lg hover:bg-zinc-50">
                  Cancel
                </button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">Delete Copy</DialogTitle>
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
