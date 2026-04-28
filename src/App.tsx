import { Routes, Route, Navigate } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Dashboard from "./pages/Dashboard";
import Catalog from "./pages/Catalog";
import BookDetail from "./pages/BookDetail";
import MyBorrows from "./pages/MyBorrows";
import MyReservations from "./pages/MyReservations";
import MyFines from "./pages/MyFines";
import ManageBooks from "./pages/ManageBooks";
import ManageCopies from "./pages/ManageCopies";
import IssueBook from "./pages/IssueBook";
import ReturnBook from "./pages/ReturnBook";
import FineManagement from "./pages/FineManagement";
import ManualFine from "./pages/ManualFine";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Notifications from "./pages/Notifications";
import BookHistory from "./pages/BookHistory";
import UserProfile from "./pages/UserProfile";
import AllUsers from "./pages/AllUsers";

function ProtectedRoute({ children, requireStaff = false }: { children: React.ReactNode; requireStaff?: boolean }) {
  const { isAuthenticated, isLoading, isStaffOrAdmin } = useAuth();

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-zinc-50">
        <div className="animate-spin w-6 h-6 border-2 border-zinc-900 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireStaff && !isStaffOrAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Public routes (require auth) */}
      <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/catalog" element={<ProtectedRoute><Catalog /></ProtectedRoute>} />
      <Route path="/book/:id" element={<ProtectedRoute><BookDetail /></ProtectedRoute>} />
      <Route path="/my-borrows" element={<ProtectedRoute><MyBorrows /></ProtectedRoute>} />
      <Route path="/my-reservations" element={<ProtectedRoute><MyReservations /></ProtectedRoute>} />
      <Route path="/my-fines" element={<ProtectedRoute><MyFines /></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
      <Route path="/users/:id" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />

      {/* Staff/Admin routes */}
      <Route path="/manage-books" element={<ProtectedRoute requireStaff><ManageBooks /></ProtectedRoute>} />
      <Route path="/manage-copies" element={<ProtectedRoute requireStaff><ManageCopies /></ProtectedRoute>} />
      <Route path="/issue-book" element={<ProtectedRoute requireStaff><IssueBook /></ProtectedRoute>} />
      <Route path="/return-book" element={<ProtectedRoute requireStaff><ReturnBook /></ProtectedRoute>} />
      <Route path="/fines" element={<ProtectedRoute requireStaff><FineManagement /></ProtectedRoute>} />
      <Route path="/manual-fine" element={<ProtectedRoute requireStaff><ManualFine /></ProtectedRoute>} />
      <Route path="/book-history" element={<ProtectedRoute requireStaff><BookHistory /></ProtectedRoute>} />
      <Route path="/users" element={<ProtectedRoute requireStaff><AllUsers /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute requireStaff><Reports /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute requireStaff><Settings /></ProtectedRoute>} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
