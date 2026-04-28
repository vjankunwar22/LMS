import { useState } from "react";
import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import {
  Receipt,
  User,
  CheckCircle,
  AlertCircle,
  DollarSign,
} from "lucide-react";
import { toast } from "sonner";

const fineTypes = [
  { value: "manual_fine", label: "Manual Fine" },
  { value: "library_card_lost", label: "Library Card Lost" },
  { value: "library_misconduct", label: "Library Misconduct" },
  { value: "admin_penalty", label: "Admin Penalty" },
  { value: "book_accessory_missing", label: "Book Accessory Missing" },
  { value: "other", label: "Other" },
];

export default function ManualFine() {
  const [formData, setFormData] = useState({
    userId: 0,
    userType: "local" as const,
    fineType: "manual_fine" as string,
    title: "",
    description: "",
    amount: "",
    reason: "",
    dueDate: "",
    remarks: "",
    paymentStatus: "unpaid" as "paid" | "unpaid",
  });

  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const utils = trpc.useUtils();

  const createMutation = trpc.fines.createManual.useMutation({
    onSuccess: () => {
      setSuccess("Fine created successfully");
      toast.success("Fine created successfully");
      setFormData({
        userId: 0,
        userType: "local",
        fineType: "manual_fine",
        title: "",
        description: "",
        amount: "",
        reason: "",
        dueDate: "",
        remarks: "",
        paymentStatus: "unpaid",
      });
      utils.fines.list.invalidate();
    },
    onError: (err) => {
      setError(err.message);
      toast.error(err.message);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess("");
    setError("");

    if (!formData.userId || !formData.title || !formData.amount) {
      setError("Please fill in all required fields");
      return;
    }

    createMutation.mutate({
      ...formData,
      userId: formData.userId,
      fineType: formData.fineType as "late_return" | "lost_book" | "damaged_book" | "manual_fine" | "library_card_lost" | "library_misconduct" | "admin_penalty" | "book_accessory_missing" | "other",
    });
  };

  const demoUsers = [
    { id: 1, name: "Alice Student", email: "student@library.edu", role: "student" },
    { id: 2, name: "Bob Teacher", email: "teacher@library.edu", role: "teacher" },
    { id: 3, name: "Carol Staff", email: "staff@library.edu", role: "staff" },
    { id: 4, name: "David Admin", email: "admin@library.edu", role: "admin" },
  ];

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Manual Fine Entry</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Create a manual fine for a library member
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

        <form onSubmit={handleSubmit} className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
          {/* User Selection */}
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-2 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              Member *
            </label>
            <select
              value={formData.userId}
              onChange={(e) => setFormData({ ...formData, userId: parseInt(e.target.value) })}
              required
              className="w-full px-3 py-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            >
              <option value={0}>Select a member...</option>
              {demoUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>

          {/* Fine Type */}
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-2 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5" />
              Fine Type *
            </label>
            <select
              value={formData.fineType}
              onChange={(e) => setFormData({ ...formData, fineType: e.target.value })}
              required
              className="w-full px-3 py-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            >
              {fineTypes.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-2">Title *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              placeholder="e.g., Noise Violation Fine"
              className="w-full px-3 py-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-2">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
              placeholder="Details about the fine..."
              className="w-full px-3 py-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none"
            />
          </div>

          {/* Amount & Due Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-2 flex items-center gap-1.5">
                <DollarSign className="w-3.5 h-3.5" />
                Amount ($) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                required
                placeholder="0.00"
                className="w-full px-3 py-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-2">Due Date</label>
              <input
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                className="w-full px-3 py-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
          </div>

          {/* Reason & Payment Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-2">Reason</label>
              <input
                type="text"
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                placeholder="Optional reason code"
                className="w-full px-3 py-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-2">Payment Status</label>
              <select
                value={formData.paymentStatus}
                onChange={(e) => setFormData({ ...formData, paymentStatus: e.target.value as "paid" | "unpaid" })}
                className="w-full px-3 py-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
              >
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
              </select>
            </div>
          </div>

          {/* Remarks */}
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-2">Remarks</label>
            <textarea
              value={formData.remarks}
              onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
              rows={2}
              placeholder="Internal notes..."
              className="w-full px-3 py-2.5 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900 resize-none"
            />
          </div>

          {/* Submit */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="w-full px-4 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 disabled:opacity-50 transition-colors"
            >
              {createMutation.isPending ? "Creating Fine..." : "Create Fine"}
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
