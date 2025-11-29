import { useAppSelector } from "@/store/hooks";
import { Navigate, Outlet } from "react-router-dom";

export default function ProtectedRoute({ roles }: { roles?: string[] }) {
  const { accessToken, user } = useAppSelector((s) => s.auth);

  if (!accessToken) return <Navigate to="/login" replace />;

  if (roles?.length && user && !roles.includes(user.role)) {
    // basic redirects by role
    if (user.role === "SUPER_ADMIN")
      return <Navigate to="/dashboard" replace />;
    if (user.role === "HR") return <Navigate to="/dashboard" replace />;
    if (user.role === "BRANCH_MANAGER")
      return <Navigate to="/dashboard" replace />;
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}
