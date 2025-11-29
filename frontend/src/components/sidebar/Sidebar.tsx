// src/components/sidebar/Sidebar.tsx
import React, { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useAppSelector } from "@/store/hooks";
import Logo from "@/images/logo/logo.svg";

type Props = { sidebarOpen: boolean; setSidebarOpen: (v: boolean) => void };

const itemBase =
  "flex items-center h-9 rounded-md px-3 text-[13px] font-semibold text-slate-300 hover:text-white hover:bg-white/5";
const itemActive = "!text-white bg-white/10 ring-1 ring-white/10";
const sectionTitle =
  "px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400/70";

const useActive = () => {
  const { pathname } = useLocation();
  return (prefix: string) =>
    pathname === prefix || pathname.startsWith(prefix + "/");
};

function LinkGroup({
  title,
  icon,
  open,
  onToggle,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-1">
      <button
        type="button"
        onClick={onToggle}
        className={`${itemBase} w-full justify-between`}
      >
        <span className="flex items-center gap-2">
          {icon}
          <span>{title}</span>
        </span>
        <svg
          className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" />
        </svg>
      </button>
      <div className={`${open ? "block" : "hidden"} pl-2`}>{children}</div>
    </div>
  );
}

export default function Sidebar({ sidebarOpen, setSidebarOpen }: Props) {
  const { userInfo } = useAppSelector((s) => s.auth);
  const roleRaw = (userInfo?.role ?? "GUEST").toString();
  const ROLE = roleRaw.replace(/\s+/g, "_").toUpperCase();

  const isSuper = ROLE === "SUPER_ADMIN";
  const isCompanyAdmin = ROLE === "COMPANY_ADMIN";
  const isBranchAdmin = ROLE === "BRANCH_ADMIN";
  const isEmployeeOnly = ROLE === "EMPLOYEE";

  const isActive = useActive();

  const initialOpen = useMemo(() => {
    const fromStore = localStorage.getItem("hrsuite_sidebar_open");
    if (fromStore) {
      try {
        return JSON.parse(fromStore);
      } catch {
        // ignore
      }
    }
    return {
      platform: isActive("/platform"),
      employees: isActive("/employees"),
      attendance: isActive("/attendance"),
      payroll: isActive("/payroll"),
      reports: isActive("/reports"),
      settings: isActive("/settings"),
    } as Record<string, boolean>;
  }, []); // first paint only

  const [open, setOpen] = useState<Record<string, boolean>>(initialOpen);

  useEffect(() => {
    localStorage.setItem("hrsuite_sidebar_open", JSON.stringify(open));
  }, [open]);

  const toggle = (key: string) => setOpen((s) => ({ ...s, [key]: !s[key] }));
  const closeOnMobile = () => setSidebarOpen(false);

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#0F172A] transition-transform shadow-[inset_-1px_0_0_rgba(255,255,255,0.05)]
                  lg:static lg:translate-x-0
                  ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
    >
      <div className="flex h-svh max-h-svh flex-col">
        {/* header */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10 shrink-0">
          <NavLink to="/" className="flex flex-col items-center">
            <img src={Logo} alt="Logo" className="h-16 w-auto" />
            <span className="mt-1 text-white/90 font-semibold text-[18px] leading-none">
              Basic Softmariyam
            </span>
          </NavLink>
          <button
            className="ml-auto lg:hidden text-slate-300 hover:text-white"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            ✕
          </button>
        </div>

        {/* nav */}
        <nav
          className="px-2 py-3 overflow-y-auto grow
                        pb-24 lg:pb-10
                        [scrollbar-width:thin] [&::-webkit-scrollbar]:w-2
                        [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-track]:bg-transparent"
        >
          {/* Overview */}
          <div className={sectionTitle}>Overview</div>
          <ul className="mb-2 space-y-1">
            <li>
              <NavLink
                to="/dashboard"
                className={({ isActive: a }) =>
                  `${itemBase} ${a ? itemActive : ""}`
                }
                onClick={closeOnMobile}
              >
                Dashboard
              </NavLink>
            </li>
          </ul>
          {/* SUPER ADMIN – SaaS platform management */}

          {/* Super Admin */}
          {isSuper && (
            <>
              <div className={sectionTitle}>Platform Admin</div>
              <LinkGroup
                title="Business  Management"
                open={open.platform}
                onToggle={() => toggle("platform")}
                icon={
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M10 10a4 4 0 100-8 4 4 0 000 8zm-6 8a6 6 0 1112 0H4z" />
                  </svg>
                }
              >
                <ul className="mb-2 space-y-1">
                  <li>
                    <NavLink
                      to="/platform/companies"
                      className={({ isActive }) =>
                        `${itemBase} ${isActive ? itemActive : ""}`
                      }
                      onClick={closeOnMobile}
                    >
                      Companies
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/platform/branches"
                      className={({ isActive }) =>
                        `${itemBase} ${isActive ? itemActive : ""}`
                      }
                      onClick={closeOnMobile}
                    >
                      Branches
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/platform/users"
                      className={({ isActive }) =>
                        `${itemBase} ${isActive ? itemActive : ""}`
                      }
                      onClick={closeOnMobile}
                    >
                      Users
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/platform/subscriptions"
                      className={({ isActive }) =>
                        `${itemBase} ${isActive ? itemActive : ""}`
                      }
                      onClick={closeOnMobile}
                    >
                      Subscriptions
                    </NavLink>
                  </li>
                </ul>
              </LinkGroup>
            </>
          )}

          {/* People */}
          {(isCompanyAdmin || isSuper) && (
            <>
              <div className={sectionTitle}>People</div>
              <LinkGroup
                title="Employee  Management"
                open={open.employees}
                onToggle={() => toggle("employees")}
                icon={
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M10 10a4 4 0 100-8 4 4 0 000 8zm-6 8a6 6 0 1112 0H4z" />
                  </svg>
                }
              >
                <ul className="space-y-1">
                  <li>
                    <NavLink
                      to="/all-employees"
                      className={({ isActive: a }) =>
                        `${itemBase} ${
                          a || isActive("/employees") ? itemActive : ""
                        }`
                      }
                      onClick={closeOnMobile}
                    >
                      All Employees
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/employees/new"
                      className={({ isActive: a }) =>
                        `${itemBase} ${a ? itemActive : ""}`
                      }
                      onClick={closeOnMobile}
                    >
                      Add Employee
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/employees/deactivated"
                      className={({ isActive: a }) =>
                        `${itemBase} ${a ? itemActive : ""}`
                      }
                      onClick={closeOnMobile}
                    >
                      Deactivated
                    </NavLink>
                  </li>
                  <li className="mt-1">
                    <NavLink
                      to="/org/branches"
                      className={({ isActive: a }) =>
                        `${itemBase} ${a ? itemActive : ""}`
                      }
                      onClick={closeOnMobile}
                    >
                      Branches
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/org/departments"
                      className={({ isActive: a }) =>
                        `${itemBase} ${a ? itemActive : ""}`
                      }
                      onClick={closeOnMobile}
                    >
                      Departments
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/org/designations"
                      className={({ isActive: a }) =>
                        `${itemBase} ${a ? itemActive : ""}`
                      }
                      onClick={closeOnMobile}
                    >
                      Designations
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to="/employees/documents"
                      className={({ isActive: a }) =>
                        `${itemBase} ${a ? itemActive : ""}`
                      }
                      onClick={closeOnMobile}
                    >
                      Photos & Documents
                    </NavLink>
                  </li>
                </ul>
              </LinkGroup>
            </>
          )}

          {/* Attendance */}
          {(isCompanyAdmin || isSuper || isEmployeeOnly) && (
            <>
              <div className={sectionTitle}>Attendance</div>
              <LinkGroup
                title="Attendance & Shifts"
                open={open.attendance}
                onToggle={() => toggle("attendance")}
                icon={
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M6 2a2 2 0 00-2 2v1h12V4a2 2 0 00-2-2H6z" />
                    <path
                      fillRule="evenodd"
                      d="M4 7h12v9a2 2 0 01-2 2H6a2 2 0 01-2-2V7zm6 2a1 1 0 00-1 1v3a1 1 0 001 1h2a1 1 0 100-2h-1v-2a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                }
              >
                <ul className="space-y-1">
                  <li>
                    <NavLink
                      to="/attendance/today"
                      className={({ isActive: a }) =>
                        `${itemBase} ${a ? itemActive : ""}`
                      }
                      onClick={closeOnMobile}
                    >
                      Today
                    </NavLink>
                  </li>

                  {(isCompanyAdmin || isSuper) && (
                    <>
                      <li>
                        <NavLink
                          to="/attendance/daily"
                          className={({ isActive: a }) =>
                            `${itemBase} ${a ? itemActive : ""}`
                          }
                          onClick={closeOnMobile}
                        >
                          Daily Attendance
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          to="/attendance/engine-run"
                          className={({ isActive: a }) =>
                            `${itemBase} ${a ? itemActive : ""}`
                          }
                          onClick={closeOnMobile}
                        >
                          Run Engine
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          to="/attendance/exceptions"
                          className={({ isActive: a }) =>
                            `${itemBase} ${a ? itemActive : ""}`
                          }
                          onClick={closeOnMobile}
                        >
                          Exceptions
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          to="/attendance/shifts"
                          className={({ isActive: a }) =>
                            `${itemBase} ${a ? itemActive : ""}`
                          }
                          onClick={closeOnMobile}
                        >
                          Shift Templates
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          to="/attendance/roster"
                          className={({ isActive: a }) =>
                            `${itemBase} ${a ? itemActive : ""}`
                          }
                          onClick={closeOnMobile}
                        >
                          Roster Planner
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          to="/roster/day"
                          className={({ isActive: a }) =>
                            `${itemBase} ${a ? itemActive : ""}`
                          }
                          onClick={closeOnMobile}
                        >
                          Daily Roster
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          to="/roster/weekly"
                          className={({ isActive: a }) =>
                            `${itemBase} ${a ? itemActive : ""}`
                          }
                          onClick={closeOnMobile}
                        >
                          Weekly Roster
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          to="/attendance/roster-rules-list"
                          className={({ isActive: a }) =>
                            `${itemBase} ${a ? itemActive : ""}`
                          }
                          onClick={closeOnMobile}
                        >
                          Roster Rule
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          to="/attendance/roster-rules"
                          className={({ isActive: a }) =>
                            `${itemBase} ${a ? itemActive : ""}`
                          }
                          onClick={closeOnMobile}
                        >
                          Roster Rule Edit
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          to="/attendance/roster-smart-generator"
                          className={({ isActive: a }) =>
                            `${itemBase} ${a ? itemActive : ""}`
                          }
                          onClick={closeOnMobile}
                        >
                          Smart Roster Generator
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          to="/attendance/leaves"
                          className={({ isActive: a }) =>
                            `${itemBase} ${a ? itemActive : ""}`
                          }
                          onClick={closeOnMobile}
                        >
                          Leaves
                        </NavLink>
                      </li>
                      <li>
                        <NavLink
                          to="/calendar"
                          className={({ isActive: a }) =>
                            `${itemBase} ${a ? itemActive : ""}`
                          }
                          onClick={closeOnMobile}
                        >
                          Calendar & Holidays
                        </NavLink>
                      </li>
                    </>
                  )}
                </ul>
              </LinkGroup>
            </>
          )}
        </nav>
      </div>
    </aside>
  );
}
