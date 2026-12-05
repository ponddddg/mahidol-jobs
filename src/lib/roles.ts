import type { UserRole } from "./types";

/** Where each role lands after login / when visiting "/". */
export const ROLE_HOME: Record<UserRole, string> = {
  student: "/",
  poster: "/dashboard",
  admin: "/admin",
};
