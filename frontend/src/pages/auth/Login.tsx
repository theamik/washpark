// src/pages/auth/Login.tsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { login, messageClear } from "@/store/authSlice";
import Logo from "@/images/logo/logo.svg";

export default function Login() {
  const [email, setEmail] = useState("admin@saas.local");
  const [password, setPassword] = useState("Admin123!");
  const [showPass, setShowPass] = useState(false);
  const [touched, setTouched] = useState(false);

  const { loader, errorMessage, successMessage, accessToken, userInfo } =
    useAppSelector((s) => s.auth);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const canSubmit = useMemo(() => {
    const e = email.trim();
    return e.length > 3 && password.length >= 3;
  }, [email, password]);

  // Redirect after login: SUPER_ADMIN → dashboard
  useEffect(() => {
    if (!accessToken) return;
    const role = userInfo?.role;

    if (role === "SUPER_ADMIN") navigate("/dashboard", { replace: true });
    else if (role === "COMPANY_ADMIN")
      navigate("/dashboard", { replace: true });
    else if (role === "BRANCH_ADMIN") navigate("/dashboard", { replace: true });
    else navigate("/dashboard", { replace: true });
  }, [accessToken, userInfo?.role, navigate]);

  useEffect(() => {
    if (!errorMessage && !successMessage) return;
    const t = setTimeout(() => dispatch(messageClear()), 2000);
    return () => clearTimeout(t);
  }, [errorMessage, successMessage, dispatch]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!canSubmit || loader) return;
    dispatch(login({ email: email.trim(), password }));
  };

  return (
    <div className="mx-auto max-w-5xl p-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 card overflow-hidden">
        {/* Left panel */}
        <div className="hidden xl:flex flex-col items-center justify-center p-10">
          <img src={Logo} alt="SoftMariyam" className="h-24 mb-6 opacity-90" />
          <p className="text-center px-6">
            Sign in to the <b>SoftMariyam HR-Suite</b> console to manage your
            SaaS tenants, companies and branches.
          </p>
        </div>

        {/* Right form */}
        <div className="p-6 sm:p-10 xl:p-14 xl:border-l border-slate-200 dark:border-slate-700">
          <h1 className="text-2xl font-bold mb-1">Welcome back</h1>
          <p className="text-sm text-slate-500 mb-6">
            Sign in – Platform Console
          </p>

          <form onSubmit={onSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label className="mb-2 block text-sm font-medium">Email</label>
              <input
                className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-3 outline-none focus:ring-2 focus:ring-brand/30 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched(true)}
                placeholder="you@example.com"
                type="email"
              />
              {touched && email.trim().length < 4 && (
                <div className="mt-1 text-xs text-red-600">
                  Enter a valid email.
                </div>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="mb-2 block text-sm font-medium">Password</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-3 pr-10 outline-none focus:ring-2 focus:ring-brand/30 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched(true)}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-500 hover:text-slate-700"
                >
                  {showPass ? "Hide" : "Show"}
                </button>
              </div>
              {touched && password.length < 3 && (
                <div className="mt-1 text-xs text-red-600">
                  Password is too short.
                </div>
              )}
            </div>

            {/* Submit */}
            <button
              className="w-full rounded-lg bg-brand text-white py-3 font-semibold hover:bg-brand-dark disabled:opacity-60"
              disabled={loader || !canSubmit}
            >
              {loader ? "Signing in..." : "Sign in"}
            </button>

            {errorMessage && (
              <div className="text-sm text-red-600 -mt-1">{errorMessage}</div>
            )}
            {successMessage && (
              <div className="text-sm text-green-600 -mt-1">
                {successMessage}
              </div>
            )}

            <div className="text-xs text-slate-500">
              Demo SUPER_ADMIN: <code>admin@saas.local / Admin123!</code>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
