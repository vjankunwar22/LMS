import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import {
  BookOpen,
  LayoutDashboard,
  Library,
  BookMarked,
  Bookmark,
  Receipt,
  Settings,
  LogOut,
  Users,
  BookCopy,
  ArrowLeftRight,
  CircleDollarSign,
  FileText,
  History,
  Bell,
  Search,
  PlusCircle,
  Menu,
  X,
  ChevronRight,
  Mail,
} from "lucide-react";
import { useMemo, useState } from "react";
import { trpc } from "@/providers/trpc";

function SidebarItem({
  to,
  icon: Icon,
  label,
  active,
  onClick,
}: {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-all duration-200 rounded-lg mx-2
        ${active
          ? "bg-zinc-900 text-white shadow-sm"
          : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
        }`}
    >
      <Icon className="w-4 h-4 flex-shrink-0" />
      <span className="truncate">{label}</span>
      {active && <ChevronRight className="w-3.5 h-3.5 ml-auto flex-shrink-0" />}
    </Link>
  );
}

function SidebarGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-5">
      <div className="px-6 py-2 text-[10px] font-bold uppercase tracking-widest text-zinc-400">
        {label}
      </div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout, isStaffOrAdmin } = useAuth();
  const { data: notifData } = trpc.notifications.list.useQuery({ isRead: "unread", limit: 1 }, { staleTime: 30_000 });
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState("");
  const [quickSearchOpen, setQuickSearchOpen] = useState(false);

  const isActive = (path: string) => {
    if (path === "/users") return location.pathname === "/users" || location.pathname.startsWith("/users/");
    if (path === "/catalog") return location.pathname === "/catalog" || location.pathname.startsWith("/book/");
    return location.pathname === path;
  };

  const breadcrumbs = useMemo(() => {
    const parts = location.pathname.split("/").filter(Boolean);
    const trail: Array<{ label: string; to: string }> = [{ label: "Dashboard", to: "/" }];

    const toLabel = (segment: string, fullPath: string) => {
      if (fullPath.startsWith("/book/")) return "Book Details";
      if (fullPath.startsWith("/users/")) return "User Profile";

      const labels: Record<string, string> = {
        catalog: "Library Catalog",
        "my-borrows": "My Borrowed Books",
        "my-reservations": "My Reservations",
        "my-fines": "My Fines",
        notifications: "Notifications",
        "manage-books": "Manage Books",
        "manage-copies": "Manage Copies",
        "issue-book": "Issue Book",
        "return-book": "Return Book",
        fines: "Fine Management",
        "manual-fine": "Manual Fine Entry",
        "book-history": "Book History",
        users: "All Users",
        reports: "Reports & Analytics",
        settings: "Settings",
      };

      return labels[segment] ?? segment.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    };

    let full = "";
    for (const part of parts) {
      full += `/${part}`;
      trail.push({ label: toLabel(part, full), to: full });
    }

    if (location.pathname === "/") return [trail[0]];
    return trail;
  }, [location.pathname]);

  const quickSearchQuery = quickSearch.trim();
  const shouldRunSearch = quickSearchQuery.length >= 2;
  const { data: quickSearchData } = trpc.books.list.useQuery(
    { search: quickSearchQuery, page: 1, limit: 6 },
    { enabled: shouldRunSearch },
  );
  const { data: quickUserSearchData } = trpc.users.search.useQuery(
    { query: quickSearchQuery, limit: 5 },
    { enabled: shouldRunSearch && isStaffOrAdmin },
  );
  const quickSearchResults = useMemo(() => quickSearchData?.books ?? [], [quickSearchData]);
  const quickUserResults = useMemo(() => quickUserSearchData?.users ?? [], [quickUserSearchData]);

  const goToCatalogSearch = () => {
    const q = quickSearch.trim();
    if (!q) return;
    navigate(`/catalog?q=${encodeURIComponent(q)}`);
    setQuickSearchOpen(false);
  };

  return (
    <div className="flex h-screen bg-zinc-50 overflow-hidden">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-zinc-200 flex flex-col transform transition-transform duration-300 lg:transform-none
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Logo */}
        <div className="px-6 py-5 border-b border-zinc-100">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-8 h-8 bg-zinc-900 rounded-lg flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-zinc-900 tracking-tight leading-tight">
                Central Library
              </h1>
              <p className="text-[10px] text-zinc-400 font-medium tracking-wide uppercase">
                Management System
              </p>
            </div>
          </Link>
        </div>

        {/* Close button for mobile */}
        <button
          onClick={() => setSidebarOpen(false)}
          className="absolute top-4 right-4 lg:hidden p-1.5 rounded-lg hover:bg-zinc-100"
        >
          <X className="w-4 h-4 text-zinc-600" />
        </button>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-5">
          <SidebarGroup label="Overview">
            <SidebarItem
              to="/"
              icon={LayoutDashboard}
              label="Dashboard"
              active={isActive("/")}
              onClick={() => setSidebarOpen(false)}
            />
            <SidebarItem
              to="/catalog"
              icon={Library}
              label="Library Catalog"
              active={isActive("/catalog")}
              onClick={() => setSidebarOpen(false)}
            />
          </SidebarGroup>

          <SidebarGroup label="My Account">
            <SidebarItem
              to="/my-borrows"
              icon={BookMarked}
              label="My Borrowed Books"
              active={isActive("/my-borrows")}
              onClick={() => setSidebarOpen(false)}
            />
            <SidebarItem
              to="/my-reservations"
              icon={Bookmark}
              label="My Reservations"
              active={isActive("/my-reservations")}
              onClick={() => setSidebarOpen(false)}
            />
            <SidebarItem
              to="/my-fines"
              icon={Receipt}
              label="My Fines"
              active={isActive("/my-fines")}
              onClick={() => setSidebarOpen(false)}
            />
          </SidebarGroup>

          {isStaffOrAdmin && (
            <SidebarGroup label="Management">
              <SidebarItem
                to="/manage-books"
                icon={BookOpen}
                label="Manage Books"
                active={isActive("/manage-books")}
                onClick={() => setSidebarOpen(false)}
              />
              <SidebarItem
                to="/manage-copies"
                icon={BookCopy}
                label="Manage Copies"
                active={isActive("/manage-copies")}
                onClick={() => setSidebarOpen(false)}
              />
              <SidebarItem
                to="/issue-book"
                icon={PlusCircle}
                label="Issue Book"
                active={isActive("/issue-book")}
                onClick={() => setSidebarOpen(false)}
              />
              <SidebarItem
                to="/return-book"
                icon={ArrowLeftRight}
                label="Return Book"
                active={isActive("/return-book")}
                onClick={() => setSidebarOpen(false)}
              />
              <SidebarItem
                to="/fines"
                icon={CircleDollarSign}
                label="Fine Management"
                active={isActive("/fines")}
                onClick={() => setSidebarOpen(false)}
              />
              <SidebarItem
                to="/manual-fine"
                icon={Receipt}
                label="Manual Fine Entry"
                active={isActive("/manual-fine")}
                onClick={() => setSidebarOpen(false)}
              />
              <SidebarItem
                to="/book-history"
                icon={History}
                label="Book History"
                active={isActive("/book-history")}
                onClick={() => setSidebarOpen(false)}
              />
              <SidebarItem
                to="/users"
                icon={Users}
                label="All Users"
                active={isActive("/users")}
                onClick={() => setSidebarOpen(false)}
              />
            </SidebarGroup>
          )}

          {isStaffOrAdmin && (
            <SidebarGroup label="Reports">
              <SidebarItem
                to="/reports"
                icon={FileText}
                label="Reports & Analytics"
                active={isActive("/reports")}
                onClick={() => setSidebarOpen(false)}
              />
              <SidebarItem
                to="/settings"
                icon={Settings}
                label="Settings"
                active={isActive("/settings")}
                onClick={() => setSidebarOpen(false)}
              />
            </SidebarGroup>
          )}
        </nav>

        {/* User info */}
        <div className="px-4 py-4 border-t border-zinc-100">
          <div className="flex items-center gap-3 px-2">
            <Link
              to={user?.id ? `/users/${user.id}` : "/"}
              className="flex items-center gap-3 flex-1 min-w-0 rounded-lg p-1 -m-1 hover:bg-zinc-100 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-zinc-200 flex items-center justify-center flex-shrink-0">
                <Users className="w-3.5 h-3.5 text-zinc-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-zinc-900 truncate">
                  {user?.name ?? "User"}
                </p>
                <p className="text-[10px] text-zinc-400 capitalize truncate">
                  {user?.role}
                </p>
              </div>
            </Link>
            <button
              onClick={logout}
              className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-400 hover:text-zinc-600 transition-colors"
              title="Logout"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="h-14 bg-white border-b border-zinc-200 flex items-center justify-between px-4 lg:px-6 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg hover:bg-zinc-100"
            >
              <Menu className="w-4 h-4 text-zinc-600" />
            </button>
            <nav className="hidden sm:flex items-center gap-1 text-xs text-zinc-400">
              {breadcrumbs.map((crumb, idx) => {
                const last = idx === breadcrumbs.length - 1;
                return (
                  <div key={crumb.to} className="flex items-center gap-1">
                    {last ? (
                      <span className="text-zinc-700 font-medium">{crumb.label}</span>
                    ) : (
                      <Link to={crumb.to} className="hover:text-zinc-600 transition-colors">
                        {crumb.label}
                      </Link>
                    )}
                    {!last && <span>/</span>}
                  </div>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-100 rounded-lg text-xs text-zinc-500 border border-transparent focus-within:border-zinc-300">
                <Search className="w-3 h-3" />
                <input
                  value={quickSearch}
                  onChange={(e) => {
                    setQuickSearch(e.target.value);
                    setQuickSearchOpen(true);
                  }}
                  onFocus={() => setQuickSearchOpen(true)}
                  onBlur={() => setTimeout(() => setQuickSearchOpen(false), 120)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      goToCatalogSearch();
                    }
                  }}
                  placeholder="Quick search books..."
                  className="w-40 sm:w-56 bg-transparent outline-none placeholder:text-zinc-500 text-zinc-700"
                />
              </div>

              {quickSearchOpen && quickSearchQuery.length > 0 && (
                <div className="absolute right-0 mt-1 w-[min(90vw,26rem)] bg-white border border-zinc-200 rounded-lg shadow-lg z-50 overflow-hidden">
                  {shouldRunSearch && (quickSearchResults.length > 0 || (isStaffOrAdmin && quickUserResults.length > 0)) ? (
                    <div className="max-h-72 overflow-y-auto">
                      <div className="px-3 py-1.5 text-[10px] font-semibold tracking-wide uppercase text-zinc-500 bg-zinc-50 border-b border-zinc-200">
                        Books
                      </div>
                      {quickSearchResults.map((book) => (
                        <button
                          key={book.id}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            navigate(`/book/${book.id}`);
                            setQuickSearchOpen(false);
                          }}
                          className="w-full text-left px-3 py-2.5 hover:bg-zinc-50 border-b border-zinc-100"
                        >
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-10 bg-zinc-100 rounded border border-zinc-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                              {book.coverImage ? (
                                <img src={book.coverImage} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <BookOpen className="w-3.5 h-3.5 text-zinc-400" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-zinc-900 line-clamp-1">{book.title}</p>
                              <p className="text-[11px] text-zinc-500 line-clamp-1">{book.author} • {book.isbn}</p>
                            </div>
                          </div>
                        </button>
                      ))}

                      {isStaffOrAdmin && (
                        <>
                          <div className="px-3 py-1.5 text-[10px] font-semibold tracking-wide uppercase text-zinc-500 bg-zinc-50 border-y border-zinc-200">
                            Users
                          </div>
                          {quickUserResults.map((member) => (
                            <button
                              key={member.id}
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                navigate(`/users/${member.id}`);
                                setQuickSearchOpen(false);
                              }}
                              className="w-full text-left px-3 py-2.5 hover:bg-zinc-50 border-b border-zinc-100"
                            >
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center flex-shrink-0">
                                  <Users className="w-3.5 h-3.5 text-zinc-500" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-medium text-zinc-900 line-clamp-1">{member.name ?? "Unknown user"}</p>
                                  <p className="text-[11px] text-zinc-500 line-clamp-1 flex items-center gap-1">
                                    <Mail className="w-3 h-3" />
                                    {member.email ?? "No email"} • {member.role}
                                  </p>
                                </div>
                              </div>
                            </button>
                          ))}
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="px-3 py-2.5 text-xs text-zinc-500">No results</div>
                  )}
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={goToCatalogSearch}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-zinc-700 bg-zinc-50 hover:bg-zinc-100 border-t border-zinc-200"
                  >
                    View all results in catalog
                  </button>
                </div>
              )}
            </div>
            <Link
              to="/notifications"
              className="relative p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500 hover:text-zinc-700 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {(notifData?.unreadCount ?? 0) > 0 && (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-red-500 rounded-full" />
              )}
            </Link>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
