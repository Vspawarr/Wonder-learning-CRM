// Role rules, shared by server checks and UI (no database access here).
import type { Role } from "@/generated/prisma/enums";

export type SessionUser = { id: string; name: string; email: string; role: Role };

/**
 * Directors, Admins and the Sales Head see the whole team's sales data.
 * Sales Managers and Sales Executives see only what is assigned to them.
 */
export const seesAllSales = (role: Role) => role === "DIRECTOR" || role === "ADMIN" || role === "SALES_HEAD";

/** Directors and Admins manage users, products and cities. */
export const canManageSettings = (role: Role) => role === "DIRECTOR" || role === "ADMIN";

/** R68: only Directors and Admins set products and their MRP, rock-bottom and selling prices. */
export const canManageProducts = (role: Role) => canManageSettings(role);
/** R68: every office user sees the product list and its prices (incl. rock bottom), read-only unless canManageProducts. */
export const canViewProducts = (role: Role) => role !== "PRODUCTION";

/** Directors, Admins and the Sales Head control money corrections: cancel invoices, delete payments, credit notes. */
export const canManageFinance = seesAllSales;

/**
 * The Accounts section: approving payments recorded by the team (R36). For now Directors and Admins;
 * a separate Accounts role can be added here later.
 */
export const canApprovePayments = canManageSettings;

/** Accounts also approves expense claims, reimburses them, gives advances and records company expenses (R37). */
export const canManageExpenses = canApprovePayments;

/** Company accounts (R39): money accounts, bills, salaries, books and the finance overview. Same people as Accounts. */
export const canManageCompanyAccounts = canApprovePayments;

/** Anyone who sees all sales data may view the user list. */
export const canViewUsers = seesAllSales;
/** R53: add, change and remove marketing material (everyone can view and share it). */
export const canManageMarketing = seesAllSales;

/** Roles that can own leads, opportunities and sales tasks. */
export const SALES_ROLES: readonly Role[] = ["SALES_HEAD", "SALES_MANAGER", "SALES_EXECUTIVE"];

/** Those who see only their own data can only assign work to themselves. */
export const canAssignOthers = seesAllSales;

/** R43: who approves moving a lead or client to another salesperson (their own transfers apply at once). */
export const canApproveTransfers = seesAllSales;

/** R54: the production team only sees production orders and stock (Inventory). */
export const isProductionOnly = (role: Role) => role === "PRODUCTION";
/** R54: update production orders and stock (adjustments, opening stock, damaged stock). Everyone else only views. */
export const canManageInventory = (role: Role) => role === "PRODUCTION" || seesAllSales(role);
