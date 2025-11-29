export interface Role {
  id: number;
  code: string;   // e.g. SUPER_ADMIN, HOTEL_ADMIN
  name: string;
  scope: "GLOBAL" | "COMPANY" | "BRANCH";
}
