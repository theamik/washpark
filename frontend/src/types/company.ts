// src/types/company.ts
export type Company = {
  id: number;
  name: string;
  code: string;
  title?: string | null;
  logoUrl?: string | null;
  address?: string | null;
  mobile?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  isActive: boolean;
  subscriptionStatus: "ACTIVE" | "EXPIRED" | "CANCELLED";
  
};

export interface Branch {
  id: number;
  name: string;
  code: string;
  companyId: number;
  address?: string | null;
  mobile?: string | null;
  phone?: string | null;
  email?: string | null;
  logoUrl?: string | null;
  isActive: boolean;
}