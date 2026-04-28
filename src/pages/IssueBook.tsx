import { useState } from "react";
import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import {
  PlusCircle,
  Search,
  User,
  BookOpen,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

export default function IssueBook() {
  const [userSearch, setUserSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [copySearch, setCopySearch] = useState("");
  const [selectedCopy, setSelectedCopy] = useState<any>(null);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const utils = trpc.useUtils();

  // Get available copies
  const { data: copiesData } = trpc.copies.list.useQuery({
    status: "available",
    limit: 50,
  });

  // Get books for copy names
  const { data: booksData } = trpc.books.list.useQuery({ limit: 100 });

  const issueMutation = trpc.borrow.issue.useMutation({
    onSuccess: (data) => {
      setSuccess(`Book issued successfully. Due date: ${new Date(data.dueDate).toLocaleDateString()}`);
      toast.success("Book issued successfully");
      setSelectedUser(null);
      setSelectedCopy(null);
      setUserSearch("");
      setCopySearch("");
      utils.borrow.list.invalidate();
      utils.copies.list.invalidate();
    },
    onError: (err) => {
      setError(err.message);
      toast.error(err.message);
    },
  });

  const handleIssue = () => {
    setSuccess("");
    setError("");
    if (!selectedUser || !selectedCopy) {
      setError("Please select both a user and a book copy");
      return;
    }
    issueMutation.mutate({
      userId: selectedUser.id,
      userType: "local",
      copyId: selectedCopy.id,
    });
  };

  // Filter users (mock since we don't have a direct user list endpoint)
  // For demo, we'll use the known user emails
  const demoUsers = [
    { id: 1, name: "Alice Student", email: "student@library.edu", role: "student" },
    { id: 2, name: "Bob Teacher", email: "teacher@library.edu", role: "teacher" },
    { id: 3, name: "Carol Staff", email: "staff@library.edu", role: "staff" },
    { id: 4, name: "David Admin", email: "admin@library.edu", role: "admin" },
  ];

  const filteredUsers = demoUsers.filter(
    (u) =>
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const getBookName = (bookId: number) => {
    return booksData?.books.find((b) => b.id === bookId)?.title ?? `Book #${bookId}`;
  };

  const filteredCopies = copiesData?.copies.filter(
    (c) =>
      c.barcode.toLowerCase().includes(copySearch.toLowerCase()) ||
      getBookName(c.bookId).toLowerCase().includes(copySearch.toLowerCase())
  );

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Issue Book</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Issue a book copy to a library member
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

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Select User */}
          <div className="bg-white border border-zinc-200 rounded-xl p-5">
            <h2 className="text-sm font-bold text-zinc-900 mb-3 flex items-center gap-2">
              <User className="w-4 h-4" />
              Step 1: Select Member
            </h2>

            {selectedUser ? (
              <div className="p-3 bg-zinc-50 rounded-lg flex items-center gap-3">
                <div className="w-9 h-9 bg-zinc-200 rounded-full flex items-center justify-center">
                  <User className="w-4 h-4 text-zinc-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-zinc-900">{selectedUser.name}</p>
                  <p className="text-xs text-zinc-500">{selectedUser.email} - {selectedUser.role}</p>
                </div>
                <button
                  onClick={() => setSelectedUser(null)}
                  className="text-xs text-zinc-400 hover:text-red-600"
                >
                  Change
                </button>
              </div>
            ) : (
              <>
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search members..."
                    className="w-full pl-10 pr-4 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {filteredUsers.map((u) => (
                    <button
                      key={u.id}
                      onClick={() => setSelectedUser(u)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-zinc-50 transition-colors text-left"
                    >
                      <div className="w-7 h-7 bg-zinc-200 rounded-full flex items-center justify-center flex-shrink-0">
                        <User className="w-3 h-3 text-zinc-600" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-zinc-900">{u.name}</p>
                        <p className="text-[10px] text-zinc-500">{u.email} - {u.role}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Select Copy */}
          <div className="bg-white border border-zinc-200 rounded-xl p-5">
            <h2 className="text-sm font-bold text-zinc-900 mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Step 2: Select Book Copy
            </h2>

            {selectedCopy ? (
              <div className="p-3 bg-zinc-50 rounded-lg flex items-center gap-3">
                <div className="w-9 h-9 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-zinc-900">{getBookName(selectedCopy.bookId)}</p>
                  <p className="text-xs text-zinc-500">{selectedCopy.barcode}</p>
                </div>
                <button
                  onClick={() => setSelectedCopy(null)}
                  className="text-xs text-zinc-400 hover:text-red-600"
                >
                  Change
                </button>
              </div>
            ) : (
              <>
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                  <input
                    type="text"
                    value={copySearch}
                    onChange={(e) => setCopySearch(e.target.value)}
                    placeholder="Search available copies..."
                    className="w-full pl-10 pr-4 py-2 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {filteredCopies?.map((copy) => (
                    <button
                      key={copy.id}
                      onClick={() => setSelectedCopy(copy)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-zinc-50 transition-colors text-left"
                    >
                      <div className="w-7 h-7 bg-emerald-100 rounded flex items-center justify-center flex-shrink-0">
                        <BookOpen className="w-3 h-3 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-zinc-900">{getBookName(copy.bookId)}</p>
                        <p className="text-[10px] text-zinc-500">{copy.barcode} - {copy.shelfLocation}</p>
                      </div>
                    </button>
                  ))}
                  {filteredCopies?.length === 0 && (
                    <p className="text-xs text-zinc-400 text-center py-4">No available copies</p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Issue Button */}
        <div className="mt-6 flex justify-center">
          <button
            onClick={handleIssue}
            disabled={!selectedUser || !selectedCopy || issueMutation.isPending}
            className="flex items-center gap-2 px-8 py-3 bg-zinc-900 text-white text-sm font-medium rounded-xl hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-lg"
          >
            <PlusCircle className="w-4 h-4" />
            {issueMutation.isPending ? "Issuing..." : "Issue Book"}
          </button>
        </div>
      </div>
    </AppLayout>
  );
}
