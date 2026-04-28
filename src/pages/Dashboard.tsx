import { useAuth } from "@/hooks/useAuth";
import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import {
  BookOpen,
  BookCopy,
  Users,
  CircleDollarSign,
  BookMarked,
  Clock,
  AlertCircle,
  TrendingUp,
  ArrowRight,
  Bookmark,
} from "lucide-react";
import { Link } from "react-router";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  href,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
}) {
  return (
    <Link
      to={href}
      className="group bg-white border border-zinc-200 rounded-xl p-5 hover:shadow-md hover:border-zinc-300 transition-all duration-200"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="w-9 h-9 bg-zinc-100 rounded-lg flex items-center justify-center group-hover:bg-zinc-900 transition-colors">
          <Icon className="w-4 h-4 text-zinc-600 group-hover:text-white transition-colors" />
        </div>
        <ArrowRight className="w-4 h-4 text-zinc-300 group-hover:text-zinc-600 transition-colors" />
      </div>
      <p className="text-2xl font-bold text-zinc-900 mb-0.5">{value}</p>
      <p className="text-xs text-zinc-500">{title}</p>
      <p className="text-[10px] text-zinc-400 mt-1">{subtitle}</p>
    </Link>
  );
}

export default function Dashboard() {
  const { user, isStaffOrAdmin } = useAuth();

  const { data: dashboard } = trpc.reports.dashboard.useQuery(undefined, {
    enabled: isStaffOrAdmin,
  });

  const { data: myBorrows } = trpc.borrow.myBorrows.useQuery(
    { status: "borrowed", limit: 5 },
    { enabled: !isStaffOrAdmin }
  );

  const { data: myReservations } = trpc.reservations.myReservations.useQuery(
    { limit: 5 },
    { enabled: !!user }
  );

  const { data: myFines } = trpc.fines.myFines.useQuery(
    { paymentStatus: "unpaid", limit: 5 },
    { enabled: !isStaffOrAdmin }
  );

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-7xl mx-auto">
        {/* Welcome */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">
            Welcome back, {user?.name?.split(" ")[0] ?? "User"}
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            {isStaffOrAdmin
              ? "Here's what's happening in your library today"
              : "Here's your library activity overview"}
          </p>
        </div>

        {isStaffOrAdmin && dashboard ? (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <StatCard
                title="Total Books"
                value={dashboard.stats.totalBooks}
                subtitle={`${dashboard.stats.totalCopies} copies in collection`}
                icon={BookOpen}
                href="/manage-books"
              />
              <StatCard
                title="Currently Borrowed"
                value={dashboard.stats.borrowedBooks}
                subtitle={`${dashboard.stats.availableBooks} copies available`}
                icon={BookCopy}
                href="/return-book"
              />
              <StatCard
                title="Active Members"
                value={dashboard.stats.totalUsers}
                subtitle="Registered library users"
                icon={Users}
                href="/reports"
              />
              <StatCard
                title="Total Fines"
                value={`$${dashboard.stats.totalFines.toFixed(2)}`}
                subtitle={`$${dashboard.stats.unpaidFines.toFixed(2)} unpaid`}
                icon={CircleDollarSign}
                href="/fines"
              />
            </div>

            {/* Additional stats row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center gap-3">
                <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                </div>
                <div>
                  <p className="text-lg font-bold text-zinc-900">{dashboard.stats.overdueBooks}</p>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wide">Overdue</p>
                </div>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
                  <Bookmark className="w-3.5 h-3.5 text-blue-600" />
                </div>
                <div>
                  <p className="text-lg font-bold text-zinc-900">{dashboard.stats.activeReservations}</p>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wide">Reservations</p>
                </div>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center gap-3">
                <div className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-lg font-bold text-zinc-900">${dashboard.stats.paidFines.toFixed(2)}</p>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wide">Collected</p>
                </div>
              </div>
              <div className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center gap-3">
                <div className="w-8 h-8 bg-purple-50 rounded-lg flex items-center justify-center">
                  <Clock className="w-3.5 h-3.5 text-purple-600" />
                </div>
                <div>
                  <p className="text-lg font-bold text-zinc-900">{dashboard.recentActivity.length}</p>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-wide">Recent Activity</p>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid lg:grid-cols-2 gap-6 mb-8">
              <div className="bg-white border border-zinc-200 rounded-xl p-6">
                <h3 className="text-sm font-bold text-zinc-900 mb-4">Most Borrowed Books</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={dashboard.mostBorrowed}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                    <XAxis dataKey="title" tick={{ fontSize: 10, fill: "#71717a" }} angle={-20} textAnchor="end" height={60} />
                    <YAxis tick={{ fontSize: 10, fill: "#71717a" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#18181b",
                        border: "none",
                        borderRadius: "8px",
                        fontSize: "12px",
                        color: "#fff",
                      }}
                    />
                    <Bar dataKey="borrowCount" fill="#18181b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white border border-zinc-200 rounded-xl p-6">
                <h3 className="text-sm font-bold text-zinc-900 mb-4">Recent Activity</h3>
                <div className="space-y-3">
                  {dashboard.recentActivity.slice(0, 5).map((activity) => (
                    <div
                      key={activity.id}
                      className="flex items-center gap-3 p-2.5 bg-zinc-50 rounded-lg"
                    >
                      <div className="w-7 h-7 bg-zinc-200 rounded-full flex items-center justify-center flex-shrink-0">
                        <BookMarked className="w-3 h-3 text-zinc-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-zinc-900 truncate">
                          {activity.bookTitle}
                        </p>
                        <p className="text-[10px] text-zinc-500 capitalize">
                          {activity.userName} - {activity.action}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Staff/Admin Personal Reservations */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-zinc-900">My Reservations</h3>
                <Link to="/my-reservations" className="text-xs text-zinc-500 hover:text-zinc-900 flex items-center gap-1">
                  View all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              {myReservations?.reservations && myReservations.reservations.length > 0 ? (
                <div className="space-y-3">
                  {myReservations.reservations.map((res) => (
                    <div key={res.id} className="flex items-center gap-3 p-2.5 bg-zinc-50 rounded-lg">
                      <Bookmark className="w-4 h-4 text-zinc-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-zinc-900 truncate">{res.bookTitle}</p>
                        <p className="text-[10px] text-zinc-500">
                          Expires: {new Date(res.expiryDate).toLocaleDateString()}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-medium capitalize ${
                          res.status === "active"
                            ? "bg-blue-100 text-blue-700"
                            : res.status === "fulfilled"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-zinc-100 text-zinc-600"
                        }`}
                      >
                        {res.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-400 text-center py-6">No reservations</p>
              )}
            </div>
          </>
        ) : (
          /* Student/Teacher Dashboard */
          <div className="grid lg:grid-cols-3 gap-6">
            {/* My Borrows */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-zinc-900">My Borrowed Books</h3>
                <Link to="/my-borrows" className="text-xs text-zinc-500 hover:text-zinc-900 flex items-center gap-1">
                  View all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              {myBorrows?.records && myBorrows.records.length > 0 ? (
                <div className="space-y-3">
                  {myBorrows.records.map((record) => (
                    <div key={record.id} className="flex items-center gap-3 p-2.5 bg-zinc-50 rounded-lg">
                      <BookOpen className="w-4 h-4 text-zinc-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-zinc-900 truncate">{record.bookTitle}</p>
                        <p className="text-[10px] text-zinc-500">
                          Due: {new Date(record.dueDate).toLocaleDateString()}
                        </p>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium capitalize
                        ${record.status === "overdue" ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"}`}>
                        {record.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-400 text-center py-6">No borrowed books</p>
              )}
            </div>

            {/* My Reservations */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-zinc-900">My Reservations</h3>
                <Link to="/my-reservations" className="text-xs text-zinc-500 hover:text-zinc-900 flex items-center gap-1">
                  View all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              {myReservations?.reservations && myReservations.reservations.length > 0 ? (
                <div className="space-y-3">
                  {myReservations.reservations.map((res) => (
                    <div key={res.id} className="flex items-center gap-3 p-2.5 bg-zinc-50 rounded-lg">
                      <Bookmark className="w-4 h-4 text-zinc-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-zinc-900 truncate">{res.bookTitle}</p>
                        <p className="text-[10px] text-zinc-500">
                          Expires: {new Date(res.expiryDate).toLocaleDateString()}
                        </p>
                      </div>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium capitalize
                        ${res.status === "active" ? "bg-blue-100 text-blue-700" : "bg-zinc-100 text-zinc-700"}`}>
                        {res.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-400 text-center py-6">No reservations</p>
              )}
            </div>

            {/* My Fines */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-zinc-900">My Fines</h3>
                <Link to="/my-fines" className="text-xs text-zinc-500 hover:text-zinc-900 flex items-center gap-1">
                  View all <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              {myFines?.fines && myFines.fines.length > 0 ? (
                <div className="space-y-3">
                  {myFines.fines.map((fine) => (
                    <div key={fine.id} className="flex items-center gap-3 p-2.5 bg-zinc-50 rounded-lg">
                      <CircleDollarSign className="w-4 h-4 text-red-500 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-zinc-900 truncate">{fine.title}</p>
                        <p className="text-[10px] text-zinc-500">
                          Amount: ${Number(fine.amount).toFixed(2)}
                        </p>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-red-100 text-red-700">
                        Unpaid
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-400 text-center py-6">No unpaid fines</p>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
