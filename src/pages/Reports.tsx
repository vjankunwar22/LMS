import { trpc } from "@/providers/trpc";
import AppLayout from "@/components/AppLayout";
import {
  FileText,
  BookOpen,
  Users,
  CircleDollarSign,
  BookCopy,
  Clock,
  TrendingUp,
  BarChart3,
  PieChart as PieChartIcon,
  Download,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const COLORS = ["#18181b", "#52525b", "#a1a1aa", "#d4d4d8", "#e4e4e7", "#71717a", "#3f3f46", "#27272a"];

function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return "";
  const str = String(value).replace(/"/g, '""');
  return /[",\n]/.test(str) ? `"${str}"` : str;
}

function downloadCsv(filename: string, rows: Array<Record<string, unknown>>) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((row) => headers.map((h) => csvEscape(row[h])).join(",")),
  ].join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Reports() {
  const { data: dashboard, isLoading } = trpc.reports.dashboard.useQuery();
  const { data: categoryData } = trpc.reports.categoryDistribution.useQuery();
  const { data: borrowTrends } = trpc.reports.borrowTrends.useQuery();

  const handleExportStats = () => {
    if (!dashboard) return;
    downloadCsv("report_stats.csv", [
      {
        totalBooks: dashboard.stats.totalBooks,
        totalCopies: dashboard.stats.totalCopies,
        availableBooks: dashboard.stats.availableBooks,
        borrowedBooks: dashboard.stats.borrowedBooks,
        overdueBooks: dashboard.stats.overdueBooks,
        activeReservations: dashboard.stats.activeReservations,
        totalUsers: dashboard.stats.totalUsers,
        totalFines: dashboard.stats.totalFines,
        unpaidFines: dashboard.stats.unpaidFines,
        paidFines: dashboard.stats.paidFines,
      },
    ]);
  };

  const handleExportMostBorrowed = () => {
    if (!dashboard?.mostBorrowed?.length) return;
    downloadCsv("report_most_borrowed.csv", dashboard.mostBorrowed);
  };

  const handleExportCategories = () => {
    if (!categoryData?.length) return;
    const total = categoryData.reduce((sum, c) => sum + c.count, 0);
    downloadCsv(
      "report_categories.csv",
      categoryData.map((cat) => ({
        category: cat.category,
        count: cat.count,
        percentage: ((cat.count / total) * 100).toFixed(1),
      })),
    );
  };

  const handleExportRecentActivity = () => {
    if (!dashboard?.recentActivity?.length) return;
    downloadCsv(
      "report_recent_activity.csv",
      dashboard.recentActivity.map((a) => ({
        id: a.id,
        userName: a.userName,
        bookTitle: a.bookTitle,
        action: a.action,
        date: new Date(a.date).toISOString(),
      })),
    );
  };

  const handleExportBorrowTrends = () => {
    if (!borrowTrends?.length) return;
    downloadCsv("report_borrow_trends.csv", borrowTrends);
  };

  const handleExportAll = () => {
    handleExportStats();
    handleExportMostBorrowed();
    handleExportCategories();
    handleExportRecentActivity();
    handleExportBorrowTrends();
  };

  return (
    <AppLayout>
      <div className="p-4 lg:p-8 max-w-7xl mx-auto">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900 tracking-tight">Reports & Analytics</h1>
            <p className="text-sm text-zinc-500 mt-1">
              Comprehensive library statistics and trends
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleExportAll} className="inline-flex items-center gap-1.5 px-3 py-2 bg-zinc-900 text-white rounded-lg text-xs font-medium hover:bg-zinc-800">
              <Download className="w-3.5 h-3.5" />
              Export All
            </button>
            <button onClick={handleExportStats} className="px-3 py-2 border border-zinc-200 rounded-lg text-xs font-medium hover:bg-zinc-50">Stats</button>
            <button onClick={handleExportMostBorrowed} className="px-3 py-2 border border-zinc-200 rounded-lg text-xs font-medium hover:bg-zinc-50">Most Borrowed</button>
            <button onClick={handleExportCategories} className="px-3 py-2 border border-zinc-200 rounded-lg text-xs font-medium hover:bg-zinc-50">Categories</button>
            <button onClick={handleExportBorrowTrends} className="px-3 py-2 border border-zinc-200 rounded-lg text-xs font-medium hover:bg-zinc-50">Trends</button>
            <button onClick={handleExportRecentActivity} className="px-3 py-2 border border-zinc-200 rounded-lg text-xs font-medium hover:bg-zinc-50">Activity</button>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-24 bg-zinc-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : dashboard ? (
          <>
            {/* Key Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 bg-zinc-100 rounded-lg flex items-center justify-center">
                    <BookOpen className="w-4 h-4 text-zinc-600" />
                  </div>
                  <span className="text-[10px] text-zinc-400 uppercase tracking-wide font-medium">Total Books</span>
                </div>
                <p className="text-2xl font-bold text-zinc-900">{dashboard.stats.totalBooks}</p>
                <p className="text-xs text-zinc-500 mt-1">{dashboard.stats.totalCopies} total copies</p>
              </div>

              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <BookCopy className="w-4 h-4 text-blue-600" />
                  </div>
                  <span className="text-[10px] text-zinc-400 uppercase tracking-wide font-medium">Available</span>
                </div>
                <p className="text-2xl font-bold text-zinc-900">{dashboard.stats.availableBooks}</p>
                <p className="text-xs text-zinc-500 mt-1">{dashboard.stats.borrowedBooks} currently borrowed</p>
              </div>

              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <Users className="w-4 h-4 text-emerald-600" />
                  </div>
                  <span className="text-[10px] text-zinc-400 uppercase tracking-wide font-medium">Members</span>
                </div>
                <p className="text-2xl font-bold text-zinc-900">{dashboard.stats.totalUsers}</p>
                <p className="text-xs text-zinc-500 mt-1">Active library users</p>
              </div>

              <div className="bg-white border border-zinc-200 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                    <CircleDollarSign className="w-4 h-4 text-amber-600" />
                  </div>
                  <span className="text-[10px] text-zinc-400 uppercase tracking-wide font-medium">Fine Revenue</span>
                </div>
                <p className="text-2xl font-bold text-zinc-900">${dashboard.stats.paidFines.toFixed(2)}</p>
                <p className="text-xs text-zinc-500 mt-1">${dashboard.stats.unpaidFines.toFixed(2)} outstanding</p>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid lg:grid-cols-2 gap-6 mb-8">
              {/* Most Borrowed */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-5">
                  <BarChart3 className="w-4 h-4 text-zinc-600" />
                  <h3 className="text-sm font-bold text-zinc-900">Most Borrowed Books</h3>
                </div>
                {dashboard.mostBorrowed.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={dashboard.mostBorrowed}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                      <XAxis dataKey="title" tick={{ fontSize: 10, fill: "#71717a" }} angle={-25} textAnchor="end" height={60} />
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
                ) : (
                  <div className="h-[250px] flex items-center justify-center">
                    <p className="text-sm text-zinc-400">No borrowing data yet</p>
                  </div>
                )}
              </div>

              {/* Category Distribution */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-5">
                  <PieChartIcon className="w-4 h-4 text-zinc-600" />
                  <h3 className="text-sm font-bold text-zinc-900">Books by Category</h3>
                </div>
                {categoryData && categoryData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={90}
                        paddingAngle={3}
                        dataKey="count"
                        nameKey="category"
                      >
                        {categoryData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#18181b",
                          border: "none",
                          borderRadius: "8px",
                          fontSize: "12px",
                          color: "#fff",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[250px] flex items-center justify-center">
                    <p className="text-sm text-zinc-400">No category data</p>
                  </div>
                )}
              </div>
            </div>

            {/* Category Breakdown Table */}
            {categoryData && categoryData.length > 0 && (
              <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden mb-8">
                <div className="px-6 py-4 border-b border-zinc-200">
                  <h3 className="text-sm font-bold text-zinc-900">Category Breakdown</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-zinc-100 bg-zinc-50">
                        <th className="text-left text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Category</th>
                        <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Book Count</th>
                        <th className="text-right text-[10px] font-bold text-zinc-500 uppercase tracking-wider px-6 py-3">Percentage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {categoryData.map((cat) => {
                        const total = categoryData.reduce((sum, c) => sum + c.count, 0);
                        const pct = ((cat.count / total) * 100).toFixed(1);
                        return (
                          <tr key={cat.category} className="hover:bg-zinc-50">
                            <td className="px-6 py-3 text-sm text-zinc-900">{cat.category}</td>
                            <td className="px-6 py-3 text-sm text-zinc-600 text-right">{cat.count}</td>
                            <td className="px-6 py-3 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <div className="w-20 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-zinc-900 rounded-full"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <span className="text-xs text-zinc-500 w-10 text-right">{pct}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Recent Activity */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6">
              <div className="flex items-center gap-2 mb-5">
                <TrendingUp className="w-4 h-4 text-zinc-600" />
                <h3 className="text-sm font-bold text-zinc-900">Recent Activity</h3>
              </div>
              <div className="space-y-3">
                {dashboard.recentActivity.map((activity) => (
                  <div key={activity.id} className="flex items-center gap-3 p-3 bg-zinc-50 rounded-lg">
                    <div className="w-8 h-8 bg-zinc-200 rounded-full flex items-center justify-center flex-shrink-0">
                      <Clock className="w-3.5 h-3.5 text-zinc-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-zinc-900">
                        {activity.userName} - <span className="capitalize">{activity.action}</span>
                      </p>
                      <p className="text-[10px] text-zinc-500 truncate">{activity.bookTitle}</p>
                    </div>
                    <span className="text-[10px] text-zinc-400 flex-shrink-0">
                      {new Date(activity.date).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-16">
            <FileText className="w-12 h-12 text-zinc-300 mx-auto mb-3" />
            <p className="text-sm text-zinc-500">Unable to load reports</p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
