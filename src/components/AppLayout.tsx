import { Link, useLocation } from "react-router";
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
  Bell,
  Search,
  PlusCircle,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import { useState } from "react";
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
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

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
            <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-400">
              <span className="capitalize">{location.pathname.replace("/", "") || "dashboard"}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-100 rounded-lg text-xs text-zinc-500">
              <Search className="w-3 h-3" />
              <span className="hidden sm:inline">Quick search...</span>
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
