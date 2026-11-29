// Role-based access control. Roles are hierarchical capabilities, checked server-side on every admin endpoint.
export type RoleKey = "CUSTOMER" | "SUPPORT" | "EDITOR" | "MANAGER" | "ADMIN";

export const PERMISSIONS = {
  "admin.access": ["SUPPORT", "EDITOR", "MANAGER", "ADMIN"],
  "dashboard.view": ["SUPPORT", "EDITOR", "MANAGER", "ADMIN"],
  "finance.view": ["MANAGER", "ADMIN"],
  "products.manage": ["EDITOR", "MANAGER", "ADMIN"],
  "pricing.manage": ["MANAGER", "ADMIN"],
  "orders.view": ["SUPPORT", "MANAGER", "ADMIN"],
  "orders.manage": ["MANAGER", "ADMIN"],
  "customers.view": ["SUPPORT", "MANAGER", "ADMIN"],
  "customers.manage": ["ADMIN"],
  "support.manage": ["SUPPORT", "MANAGER", "ADMIN"],
  "content.manage": ["EDITOR", "MANAGER", "ADMIN"],
  "settings.manage": ["ADMIN"],
  "users.manage": ["ADMIN"],
  "audit.view": ["ADMIN"],
} as const satisfies Record<string, readonly RoleKey[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: string | undefined | null, perm: Permission) {
  return !!role && (PERMISSIONS[perm] as readonly string[]).includes(role);
}

export const ROLE_LABELS: Record<RoleKey, string> = {
  CUSTOMER: "Klant",
  SUPPORT: "Support",
  EDITOR: "Redacteur",
  MANAGER: "Manager",
  ADMIN: "Beheerder",
};
