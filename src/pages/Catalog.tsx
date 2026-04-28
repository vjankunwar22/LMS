import { useState } from "react";
import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import {
  Search,
  BookOpen,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Link } from "react-router";

export default function Catalog() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const { data, isLoading } = trpc.books.list.useQuery({
    search: search || undefined,
    category: category || undefined,
    page,
    limit: 12,
  });

  const { data: categories } = trpc.books.categories.useQuery();

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Library Catalog</h1>
            <p className="text-sm text-zinc-500 mt-1">
              Browse and search our collection of {data?.total ?? 0} books
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border transition-colors
                ${showFilters ? "bg-zinc-900 text-white border-zinc-900" : "bg-white text-zinc-600 border-zinc-200 hover:border-zinc-300"}`}
            >
              <Filter className="w-3.5 h-3.5" />
              Filters
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="mb-6 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by title, author, or ISBN..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-zinc-200 rounded-lg text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent"
            />
            {search && (
              <button
                onClick={() => { setSearch(""); setPage(1); }}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X className="w-4 h-4 text-zinc-400 hover:text-zinc-600" />
              </button>
            )}
          </div>

          {showFilters && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => { setCategory(""); setPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors
                  ${!category ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"}`}
              >
                All Categories
              </button>
              {categories?.map((cat) => (
                <button
                  key={cat}
                  onClick={() => { setCategory(cat); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors
                    ${category === cat ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Book Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white border border-zinc-200 rounded-xl overflow-hidden animate-pulse">
                <div className="aspect-[3/4] bg-zinc-200" />
                <div className="p-3 space-y-2">
                  <div className="h-3 bg-zinc-200 rounded w-3/4" />
                  <div className="h-2.5 bg-zinc-200 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
              {data?.books.map((book) => (
                <Link
                  key={book.id}
                  to={`/book/${book.id}`}
                  className="group bg-white border border-zinc-200 rounded-xl overflow-hidden hover:shadow-lg hover:border-zinc-300 transition-all duration-200"
                >
                  <div className="aspect-[3/4] bg-zinc-100 relative overflow-hidden">
                    {book.coverImage ? (
                      <img
                        src={book.coverImage}
                        alt={book.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <BookOpen className="w-10 h-10 text-zinc-300" />
                      </div>
                    )}
                    <div className="absolute top-2 right-2">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium
                        ${book.availableCopies > 0
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700"
                        }`}>
                        {book.availableCopies > 0 ? `${book.availableCopies} available` : "Unavailable"}
                      </span>
                    </div>
                  </div>
                  <div className="p-3">
                    <h3 className="text-sm font-semibold text-zinc-900 line-clamp-1 group-hover:text-zinc-700">
                      {book.title}
                    </h3>
                    <p className="text-xs text-zinc-500 mt-0.5">{book.author}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[10px] px-2 py-0.5 bg-zinc-100 text-zinc-600 rounded-full">
                        {book.category}
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {book.copiesCount} {book.copiesCount === 1 ? "copy" : "copies"}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Empty state */}
            {data?.books.length === 0 && (
              <div className="text-center py-16">
                <BookOpen className="w-12 h-12 text-zinc-300 mx-auto mb-3" />
                <p className="text-sm text-zinc-500">No books found matching your criteria</p>
                <button
                  onClick={() => { setSearch(""); setCategory(""); }}
                  className="mt-2 text-xs text-zinc-900 font-medium hover:underline"
                >
                  Clear filters
                </button>
              </div>
            )}

            {/* Pagination */}
            {data && data.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-lg border border-zinc-200 hover:border-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs text-zinc-600">
                  Page {page} of {data.totalPages}
                </span>
                <button
                  onClick={() => setPage(Math.min(data.totalPages, page + 1))}
                  disabled={page === data.totalPages}
                  className="p-2 rounded-lg border border-zinc-200 hover:border-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
