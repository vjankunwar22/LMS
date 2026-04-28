import { useParams, Link } from "react-router";
import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import {
  BookOpen,
  ArrowLeft,
  Bookmark,
  CheckCircle,
  XCircle,
  User,
  Building2,
  Hash,
  Layers,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export default function BookDetail() {
  const { id } = useParams<{ id: string }>();
  const bookId = parseInt(id ?? "0");
  const { user } = useAuth();
  const [reserving, setReserving] = useState(false);
  const [reserveSuccess, setReserveSuccess] = useState(false);

  const { data: book, isLoading } = trpc.books.getById.useQuery({ id: bookId });

  const reserveMutation = trpc.reservations.create.useMutation({
    onSuccess: () => {
      setReserveSuccess(true);
      setReserving(false);
      toast.success("Book reserved successfully");
    },
    onError: (err) => {
      setReserving(false);
      toast.error(err.message);
    },
  });

  const utils = trpc.useUtils();

  const handleReserve = () => {
    if (!user) return;
    setReserving(true);
    reserveMutation.mutate(
      { bookId },
      {
        onSuccess: () => utils.reservations.myReservations.invalidate(),
      }
    );
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="p-4 lg:p-8 max-w-5xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-zinc-200 rounded w-32" />
            <div className="flex gap-6">
              <div className="w-48 h-64 bg-zinc-200 rounded-xl" />
              <div className="flex-1 space-y-3">
                <div className="h-6 bg-zinc-200 rounded w-3/4" />
                <div className="h-4 bg-zinc-200 rounded w-1/2" />
                <div className="h-4 bg-zinc-200 rounded w-full" />
              </div>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!book) {
    return (
      <AppLayout>
        <div className="p-4 lg:p-8 max-w-5xl mx-auto text-center py-16">
          <BookOpen className="w-12 h-12 text-zinc-300 mx-auto mb-3" />
          <p className="text-sm text-zinc-500">Book not found</p>
          <Link to="/catalog" className="text-xs text-zinc-900 font-medium hover:underline mt-2 inline-block">
            Back to catalog
          </Link>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-5xl mx-auto">
        {/* Breadcrumb */}
        <Link
          to="/catalog"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 mb-6 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Catalog
        </Link>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cover Image */}
          <div className="lg:col-span-1">
            <div className="aspect-[3/4] bg-zinc-100 rounded-xl overflow-hidden border border-zinc-200">
              {book.coverImage ? (
                <img
                  src={book.coverImage}
                  alt={book.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <BookOpen className="w-20 h-20 text-zinc-300" />
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="mt-4 space-y-2">
              {book.availableCopies > 0 ? (
                <div className="flex items-center gap-2 px-4 py-2.5 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-medium">
                  <CheckCircle className="w-4 h-4" />
                  {book.availableCopies} {book.availableCopies === 1 ? "copy" : "copies"} available
                </div>
              ) : (
                <div className="flex items-center gap-2 px-4 py-2.5 bg-red-50 text-red-700 rounded-lg text-xs font-medium">
                  <XCircle className="w-4 h-4" />
                  Currently unavailable
                </div>
              )}

              {user && (
                <button
                  onClick={handleReserve}
                  disabled={reserving || reserveSuccess}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-zinc-900 text-white rounded-lg text-xs font-medium hover:bg-zinc-800 disabled:opacity-50 transition-colors"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  {reserveSuccess ? "Reserved!" : reserving ? "Reserving..." : "Reserve Book"}
                </button>
              )}

              {reserveMutation.error && (
                <p className="text-xs text-red-600 text-center">
                  {reserveMutation.error.message}
                </p>
              )}
            </div>
          </div>

          {/* Book Info */}
          <div className="lg:col-span-2 space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] px-2.5 py-1 bg-zinc-100 text-zinc-600 rounded-full font-medium uppercase tracking-wide">
                  {book.category}
                </span>
                {book.edition && (
                  <span className="text-[10px] px-2.5 py-1 bg-zinc-100 text-zinc-600 rounded-full font-medium">
                    {book.edition} Edition
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">{book.title}</h1>
              <p className="text-sm text-zinc-500 mt-1">by {book.author}</p>
            </div>

            {book.description && (
              <p className="text-sm text-zinc-600 leading-relaxed">{book.description}</p>
            )}

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3 p-3 bg-zinc-50 rounded-lg">
                <Hash className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                <div>
                  <p className="text-[10px] text-zinc-400 uppercase tracking-wide">ISBN</p>
                  <p className="text-xs font-medium text-zinc-900">{book.isbn}</p>
                </div>
              </div>
              {book.publisher && (
                <div className="flex items-center gap-3 p-3 bg-zinc-50 rounded-lg">
                  <Building2 className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                  <div>
                    <p className="text-[10px] text-zinc-400 uppercase tracking-wide">Publisher</p>
                    <p className="text-xs font-medium text-zinc-900">{book.publisher}</p>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3 p-3 bg-zinc-50 rounded-lg">
                <Layers className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                <div>
                  <p className="text-[10px] text-zinc-400 uppercase tracking-wide">Total Copies</p>
                  <p className="text-xs font-medium text-zinc-900">{book.copiesCount}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-zinc-50 rounded-lg">
                <User className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                <div>
                  <p className="text-[10px] text-zinc-400 uppercase tracking-wide">Available</p>
                  <p className="text-xs font-medium text-zinc-900">{book.availableCopies}</p>
                </div>
              </div>
            </div>

            {/* Copies List */}
            <div>
              <h3 className="text-sm font-bold text-zinc-900 mb-3">Copy Details</h3>
              <div className="space-y-2">
                {book.copies.map((copy) => (
                  <div
                    key={copy.id}
                    className="flex items-center justify-between p-3 bg-white border border-zinc-200 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <BookOpen className="w-4 h-4 text-zinc-400" />
                      <div>
                        <p className="text-xs font-medium text-zinc-900">{copy.barcode}</p>
                        {copy.shelfLocation && (
                          <p className="text-[10px] text-zinc-500">
                            Shelf: {copy.shelfLocation}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium capitalize
                      ${copy.status === "available" ? "bg-emerald-100 text-emerald-700" : ""}
                      ${copy.status === "borrowed" ? "bg-amber-100 text-amber-700" : ""}
                      ${copy.status === "reserved" ? "bg-blue-100 text-blue-700" : ""}
                      ${copy.status === "lost" ? "bg-red-100 text-red-700" : ""}
                      ${copy.status === "damaged" ? "bg-orange-100 text-orange-700" : ""}
                    `}>
                      {copy.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
