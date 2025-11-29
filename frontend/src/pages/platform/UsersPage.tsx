// src/pages/platform/UsersPage.tsx
import { useEffect, useMemo, useState } from "react";
import api from "@/api/client";
import { Company, Branch } from "@/types/company";
import { UserListItem, Role } from "@/types/user";

type UserFormState = {
  id: number | null;
  name: string;
  email: string;
  password: string;
  isActive: boolean;
  companyId: number | "";
  branchId: number | "";
  roleId: number | "";
};

type Assignment = {
  id: number;
  role: {
    id: number;
    code: string;
    name: string;
    scope: "GLOBAL" | "COMPANY" | "BRANCH";
  };
  company: { id: number; name: string; code: string } | null;
  branch: { id: number; name: string; code: string } | null;
};

type AssignmentFormState = {
  companyId: number | "";
  branchId: number | "";
  roleId: number | "";
};

const emptyUserForm: UserFormState = {
  id: null,
  name: "",
  email: "",
  password: "",
  isActive: true,
  companyId: "",
  branchId: "",
  roleId: "",
};

const emptyAssignmentForm: AssignmentFormState = {
  companyId: "",
  branchId: "",
  roleId: "",
};

export default function UsersPage() {
  const [companies, setCompanies] = useState<Company[]>([]);

  // branches used in different places
  const [filterBranches, setFilterBranches] = useState<Branch[]>([]); // top filter
  const [primaryBranches, setPrimaryBranches] = useState<Branch[]>([]); // primary assignment
  const [assignBranches, setAssignBranches] = useState<Branch[]>([]); // extra assignments

  const [selectedCompanyId, setSelectedCompanyId] = useState<number | "">("");
  const [selectedBranchId, setSelectedBranchId] = useState<number | "">("");

  const [roles, setRoles] = useState<Role[]>([]);

  const [users, setUsers] = useState<UserListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [search, setSearch] = useState("");

  // ---- user modal ----
  const [userForm, setUserForm] = useState<UserFormState>(emptyUserForm);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [savingUser, setSavingUser] = useState(false);

  // ---- multi-assignments ----
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [assignmentForm, setAssignmentForm] =
    useState<AssignmentFormState>(emptyAssignmentForm);
  const [loadingAssignments, setLoadingAssignments] = useState(false);
  const [savingAssignment, setSavingAssignment] = useState(false);

  // ---------- load companies ----------
  async function loadCompanies() {
    try {
      const res = await api.get<Company[]>("/admin/companies");
      setCompanies(res.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Could not load companies.");
    }
  }

  // ---------- load branches (for different uses) ----------
  async function loadFilterBranchesForCompany(companyId: number) {
    try {
      const res = await api.get<Branch[]>(
        `/admin/companies/${companyId}/branches`
      );
      setFilterBranches(res.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Could not load branches.");
    }
  }

  async function loadPrimaryBranchesForCompany(companyId: number) {
    try {
      const res = await api.get<Branch[]>(
        `/admin/companies/${companyId}/branches`
      );
      setPrimaryBranches(res.data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message || "Could not load branches (primary)."
      );
    }
  }

  async function loadAssignBranchesForCompany(companyId: number) {
    try {
      const res = await api.get<Branch[]>(
        `/admin/companies/${companyId}/branches`
      );
      setAssignBranches(res.data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message || "Could not load branches (assign)."
      );
    }
  }

  // ---------- load roles ----------
  async function loadRoles() {
    try {
      const res = await api.get<Role[]>("/admin/roles");
      setRoles(res.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Could not load roles.");
    }
  }

  // ---------- load users ----------
  async function loadUsers() {
    setLoading(true);
    setError(null);

    const params: any = { status: statusFilter };
    if (selectedCompanyId) params.companyId = selectedCompanyId;
    if (selectedBranchId) params.branchId = selectedBranchId;

    try {
      const res = await api.get<UserListItem[]>("/admin/users", { params });
      setUsers(res.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Could not load users.");
    } finally {
      setLoading(false);
    }
  }

  // ---------- load assignments ----------
  async function loadUserAssignments(userId: number) {
    setLoadingAssignments(true);
    try {
      const res = await api.get<Assignment[]>(
        `/admin/users/${userId}/assignments`
      );
      setAssignments(res.data);
    } catch (err: any) {
      alert(
        err?.response?.data?.message || "Could not load user role assignments."
      );
    } finally {
      setLoadingAssignments(false);
    }
  }

  // ---------- effects ----------
  useEffect(() => {
    loadCompanies();
    loadRoles();
  }, []);

  useEffect(() => {
    if (selectedCompanyId) {
      loadFilterBranchesForCompany(Number(selectedCompanyId));
    } else {
      setFilterBranches([]);
      setSelectedBranchId("");
    }
  }, [selectedCompanyId]);

  useEffect(() => {
    loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCompanyId, selectedBranchId, statusFilter]);

  // ---------- local search ----------
  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.companyName ?? "").toLowerCase().includes(q) ||
        (u.branchName ?? "").toLowerCase().includes(q)
    );
  }, [users, search]);

  // ---------- toggle active ----------
  async function toggleActive(user: UserListItem) {
    try {
      const res = await api.put(`/admin/users/${user.id}`, {
        isActive: !user.isActive,
      });
      const updated = (res as any).data;
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id ? { ...u, isActive: updated.isActive } : u
        )
      );
    } catch (err: any) {
      alert(err?.response?.data?.message || "Could not update user status.");
    }
  }

  // ---------- reset password ----------
  async function resetPassword(user: UserListItem) {
    const ok = window.confirm(
      `Reset password for ${user.name} (${user.email}) to default?`
    );
    if (!ok) return;

    try {
      await api.post(`/admin/users/${user.id}/reset-password`);
      alert("Password reset to default.");
    } catch (err: any) {
      alert(err?.response?.data?.message || "Could not reset password.");
    }
  }

  // ---------- open create ----------
  function openCreateUser() {
    setUserForm(emptyUserForm);
    setPrimaryBranches([]);
    setAssignBranches([]);
    setAssignments([]);
    setAssignmentForm(emptyAssignmentForm);
    setUserModalOpen(true);
  }

  // ---------- open edit ----------
  async function openEditUser(user: UserListItem) {
    try {
      const res = await api.get(`/admin/users/${user.id}`);
      const full = res.data as any;

      // primary assignment (same heuristic as backend)
      const primary =
        full.assignments?.find((a: any) => a.branchId != null) ||
        full.assignments?.find((a: any) => a.companyId != null) ||
        full.assignments?.[0] ||
        null;

      const companyId: number | "" = primary?.companyId ?? "";
      const branchId: number | "" = primary?.branchId ?? "";
      const roleId: number | "" = primary?.roleId ?? primary?.role?.id ?? "";

      if (companyId) {
        await loadPrimaryBranchesForCompany(companyId);
      } else {
        setPrimaryBranches([]);
      }

      // load all assignments for this user
      await loadUserAssignments(full.id);
      setAssignBranches([]);
      setAssignmentForm(emptyAssignmentForm);

      setUserForm({
        id: full.id,
        name: full.name,
        email: full.email,
        password: "",
        isActive: full.isActive,
        companyId: companyId || "",
        branchId: branchId || "",
        roleId: roleId || "",
      });

      setUserModalOpen(true);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Could not load user details.");
    }
  }

  // ---------- save user (create / update primary info) ----------
  async function saveUser(e: React.FormEvent) {
    e.preventDefault();
    setSavingUser(true);
    try {
      const payload: any = {
        name: userForm.name,
        email: userForm.email,
        isActive: userForm.isActive,
        companyId:
          userForm.companyId === "" ? null : Number(userForm.companyId),
        branchId: userForm.branchId === "" ? null : Number(userForm.branchId),
        roleId: userForm.roleId === "" ? undefined : Number(userForm.roleId),
      };

      if (userForm.password.trim()) {
        payload.password = userForm.password.trim();
      }

      if (userForm.id == null) {
        // create
        const res = await api.post("/admin/users", payload);
        const created = res.data;
        // নতুন user তৈরি হলে পরে multi-assignment add করার জন্য আবার list লোড করি
        await loadUsers();
        // fresh edit খুলে multi-assign দিতে চাইলে:
        await openEditUser({
          ...created,
          companyName: null,
          branchName: null,
          roles: [],
          isActive: created.isActive,
        } as any);
        return;
      } else {
        // update primary info
        await api.put(`/admin/users/${userForm.id}`, payload);
      }

      await loadUsers();
      setUserModalOpen(false);
      setUserForm(emptyUserForm);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Could not save user.");
    } finally {
      setSavingUser(false);
    }
  }

  // ---------- add extra assignment ----------
  async function addAssignment() {
    if (userForm.id == null) {
      alert("Save the user first, then add assignments.");
      return;
    }
    if (!assignmentForm.roleId) {
      alert("Please select a role for the new assignment.");
      return;
    }

    setSavingAssignment(true);
    try {
      const payload: any = {
        roleId: Number(assignmentForm.roleId),
        companyId:
          assignmentForm.companyId === ""
            ? null
            : Number(assignmentForm.companyId),
        branchId:
          assignmentForm.branchId === ""
            ? null
            : Number(assignmentForm.branchId),
      };

      const res = await api.post<Assignment>(
        `/admin/users/${userForm.id}/assignments`,
        payload
      );
      setAssignments((prev) => [...prev, res.data]);
      setAssignmentForm(emptyAssignmentForm);
      setAssignBranches([]);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Could not add assignment.");
    } finally {
      setSavingAssignment(false);
    }
  }

  // ---------- remove assignment ----------
  async function removeAssignment(assignment: Assignment) {
    if (userForm.id == null) return;

    const ok = window.confirm(
      `Remove assignment ${assignment.role.code} (${
        assignment.company?.name ?? "Global"
      } / ${assignment.branch?.name ?? "—"})?`
    );
    if (!ok) return;

    try {
      await api.delete(
        `/admin/users/${userForm.id}/assignments/${assignment.id}`
      );
      setAssignments((prev) => prev.filter((a) => a.id !== assignment.id));
      await loadUsers(); // যাতে table-এর roles column আপডেট হয়
    } catch (err: any) {
      alert(err?.response?.data?.message || "Could not remove assignment.");
    }
  }

  return (
    <div className="space-y-4">
      {/* Header + filters */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Users</h1>
          <p className="text-sm text-slate-500">
            Manage user accounts, roles, company/branch and passwords.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
            value={selectedCompanyId}
            onChange={(e) => {
              const v = e.target.value;
              setSelectedCompanyId(v ? Number(v) : "");
            }}
          >
            <option value="">All companies</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
            value={selectedBranchId}
            onChange={(e) => {
              const v = e.target.value;
              setSelectedBranchId(v ? Number(v) : "");
            }}
            disabled={!selectedCompanyId}
          >
            <option value="">All branches</option>
            {filterBranches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | "active" | "inactive")
            }
          >
            <option value="all">All status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <input
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-brand/30"
            placeholder="Search user / company / branch"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <button
            onClick={openCreateUser}
            className="h-9 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
          >
            + New User
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Company</th>
              <th className="px-3 py-2">Branch</th>
              <th className="px-3 py-2">Roles</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td
                  colSpan={7}
                  className="px-3 py-6 text-center text-slate-500"
                >
                  Loading...
                </td>
              </tr>
            )}
            {!loading && filteredUsers.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-3 py-6 text-center text-slate-400"
                >
                  No users found.
                </td>
              </tr>
            )}
            {!loading &&
              filteredUsers.map((u) => (
                <tr key={u.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium">{u.name}</td>
                  <td className="px-3 py-2 text-sm">{u.email}</td>
                  <td className="px-3 py-2 text-sm">
                    {u.companyName ?? (
                      <span className="text-slate-400">Global</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-sm">
                    {u.branchName ?? <span className="text-slate-400">—</span>}
                  </td>
                  <td className="px-3 py-2 text-xs">
                    {u.roles && u.roles.length > 0 ? u.roles.join(", ") : "—"}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => toggleActive(u)}
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        u.isActive
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
                          : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                      }`}
                    >
                      {u.isActive ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => resetPassword(u)}
                      className="rounded-md border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditUser(u)}
                      className="rounded-md border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50"
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* User modal */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">
                {userForm.id == null ? "New User" : "Edit User"}
              </h2>
              <button
                onClick={() => setUserModalOpen(false)}
                className="text-slate-500 hover:text-slate-800"
              >
                ✕
              </button>
            </div>

            <form onSubmit={saveUser} className="space-y-4">
              {/* Basic info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Name *
                  </label>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                    value={userForm.name}
                    onChange={(e) =>
                      setUserForm((f) => ({ ...f, name: e.target.value }))
                    }
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Email *
                  </label>
                  <input
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                    value={userForm.email}
                    onChange={(e) =>
                      setUserForm((f) => ({ ...f, email: e.target.value }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Password{" "}
                    {userForm.id == null
                      ? "(optional, default if empty)"
                      : "(leave blank to keep)"}
                  </label>
                  <input
                    type="password"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                    value={userForm.password}
                    onChange={(e) =>
                      setUserForm((f) => ({ ...f, password: e.target.value }))
                    }
                  />
                </div>
                <div className="flex items-center mt-6">
                  <label className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={userForm.isActive}
                      onChange={(e) =>
                        setUserForm((f) => ({
                          ...f,
                          isActive: e.target.checked,
                        }))
                      }
                    />
                    <span>Active</span>
                  </label>
                </div>
              </div>

              {/* Primary assignment */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Company
                  </label>
                  <select
                    className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                    value={userForm.companyId}
                    onChange={async (e) => {
                      const v = e.target.value;
                      const cid = v ? Number(v) : "";
                      setUserForm((f) => ({
                        ...f,
                        companyId: cid,
                        branchId: "",
                      }));
                      if (cid) {
                        await loadPrimaryBranchesForCompany(Number(cid));
                      } else {
                        setPrimaryBranches([]);
                      }
                    }}
                  >
                    <option value="">Global</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Branch
                  </label>
                  <select
                    className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                    value={userForm.branchId}
                    onChange={(e) =>
                      setUserForm((f) => ({
                        ...f,
                        branchId: e.target.value ? Number(e.target.value) : "",
                      }))
                    }
                    disabled={!userForm.companyId}
                  >
                    <option value="">(None)</option>
                    {primaryBranches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Role *
                  </label>
                  <select
                    className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-brand/30"
                    value={userForm.roleId}
                    onChange={(e) =>
                      setUserForm((f) => ({
                        ...f,
                        roleId: e.target.value ? Number(e.target.value) : "",
                      }))
                    }
                    required
                  >
                    <option value="">Select role</option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code} ({r.scope})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Divider */}
              <hr className="my-3" />

              {/* Additional assignments */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold">
                    Additional Assignments
                  </h3>
                  <span className="text-xs text-slate-500">
                    Same user can access multiple branches / roles.
                  </span>
                </div>

                {userForm.id == null ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    First save the user. Then re-open to add extra assignments.
                  </div>
                ) : (
                  <>
                    <div className="space-y-2 mb-3">
                      {loadingAssignments ? (
                        <p className="text-xs text-slate-500">
                          Loading assignments...
                        </p>
                      ) : assignments.length === 0 ? (
                        <p className="text-xs text-slate-400">
                          No extra assignments yet. The primary assignment above
                          will be used.
                        </p>
                      ) : (
                        <ul className="space-y-1 text-xs">
                          {assignments.map((a) => (
                            <li
                              key={a.id}
                              className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2 py-1"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                                  {a.role.code} ({a.role.scope})
                                </span>
                                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700">
                                  {a.company ? a.company.name : "Global"}
                                </span>
                                <span className="inline-flex items-center rounded-full bg-sky-50 px-2 py-0.5 text-[11px] text-sky-700">
                                  {a.branch ? a.branch.name : "—"}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeAssignment(a)}
                                className="rounded-md border border-slate-200 px-2 py-0.5 text-[11px] text-slate-600 hover:bg-slate-100"
                              >
                                Remove
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-3 space-y-3">
                      <p className="text-xs font-medium text-slate-700">
                        Add new assignment
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-medium mb-1">
                            Company
                          </label>
                          <select
                            className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                            value={assignmentForm.companyId}
                            onChange={async (e) => {
                              const v = e.target.value;
                              const cid = v ? Number(v) : "";
                              setAssignmentForm((f) => ({
                                ...f,
                                companyId: cid,
                                branchId: "",
                              }));
                              if (cid) {
                                await loadAssignBranchesForCompany(Number(cid));
                              } else {
                                setAssignBranches([]);
                              }
                            }}
                          >
                            <option value="">Global</option>
                            {companies.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium mb-1">
                            Branch
                          </label>
                          <select
                            className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                            value={assignmentForm.branchId}
                            onChange={(e) =>
                              setAssignmentForm((f) => ({
                                ...f,
                                branchId: e.target.value
                                  ? Number(e.target.value)
                                  : "",
                              }))
                            }
                            disabled={!assignmentForm.companyId}
                          >
                            <option value="">(None)</option>
                            {assignBranches.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium mb-1">
                            Role
                          </label>
                          <select
                            className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-brand/30"
                            value={assignmentForm.roleId}
                            onChange={(e) =>
                              setAssignmentForm((f) => ({
                                ...f,
                                roleId: e.target.value
                                  ? Number(e.target.value)
                                  : "",
                              }))
                            }
                          >
                            <option value="">Select role</option>
                            {roles.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.code} ({r.scope})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={addAssignment}
                          disabled={savingAssignment}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                        >
                          {savingAssignment ? "Adding..." : "Add Assignment"}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm hover:bg-slate-50"
                  onClick={() => setUserModalOpen(false)}
                  disabled={savingUser}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                  disabled={savingUser}
                >
                  {savingUser
                    ? userForm.id == null
                      ? "Creating..."
                      : "Saving..."
                    : userForm.id == null
                    ? "Create"
                    : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
