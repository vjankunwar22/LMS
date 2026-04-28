import { trpc } from "@/providers/trpc";
import { useCallback } from "react";

export type UnifiedUser = {
  id: number;
  name: string | null;
  email: string | null;
  role: string;
  status: string;
  authType: "local";
};

export function useAuth() {
  const utils = trpc.useUtils();

  const { data: user, isLoading } = trpc.localAuth.me.useQuery(undefined, {
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: async () => {
      await utils.invalidate();
    },
  });

  const logout = useCallback(() => {
    localStorage.removeItem("local_auth_token");
    logoutMutation.mutate();
    window.location.reload();
  }, [logoutMutation]);

  const isStudent = user?.role === "student";
  const isTeacher = user?.role === "teacher";
  const isStaff = user?.role === "staff";
  const isAdmin = user?.role === "admin";
  const isStaffOrAdmin = isStaff || isAdmin;

  return {
    user,
    isAuthenticated: !!user,
    isLoading: isLoading || logoutMutation.isPending,
    isStudent,
    isTeacher,
    isStaff,
    isAdmin,
    isStaffOrAdmin,
    logout,
  };
}
