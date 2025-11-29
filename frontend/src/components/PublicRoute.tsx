import { useAppSelector } from "@/store/hooks";
import { Navigate } from "react-router-dom";

export default function PublicRoute({ children }: any) {
  const { accessToken } = useAppSelector((s) => s.auth);
  if (accessToken) return <Navigate to="/dashboard" replace />;
  return children;
}
