// src/types/user.ts
export type UserListItem = {
  id: number;
  name: string;
  email: string;
  isActive: boolean;
  roles: string[];
  companyId: number | null;
  companyName: string | null;
  branchId: number | null;
  branchName: string | null;
};

export type Role = {
  id: number;
  code: string;
  name: string;
  scope: "GLOBAL" | "COMPANY" | "BRANCH";
};
