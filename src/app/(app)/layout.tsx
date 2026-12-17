import { db } from "@/lib/db";
import { toDbDate, todayIST } from "@/lib/dates";
import { ROLE_LABEL } from "@/lib/constants";
import { canApprovePayments, canManageCompanyAccounts, canManageFinance, canManageSettings, canViewProducts, canViewUsers, isProductionOnly, seesAllSales } from "@/lib/permissions";
import { AppProvider } from "@/components/app-context";
import { getFeatures } from "@/server/features";
import { ToastProvider } from "@/components/client";
import { PreviewLinks } from "@/components/preview-links";
import { VersionWatch } from "@/components/version-watch";
import { requireUser } from "@/server/session";
import { Shell, type NavGroup } from "./shell";
import { selectedYear } from "@/server/year";
import { canApproveExpenses } from "@/server/expenses";
import { pendingSpend } from "@/server/company";
import { pendingTransferCount } from "@/server/transfers";
import { fyLabel } from "@/lib/fy";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [due, features, year, approvals, expenseWaiting, spendWaiting, transferWaiting] = await Promise.all([
    db.task.count({
      where: {
        assigneeId: user.id,
        status: "OPEN",
        dueDate: { lte: toDbDate(todayIST()) },
      },
    }),
    getFeatures(),
    selectedYear(),
    canApprovePayments(user.role) ? db.payment.count({ where: { approval: "PENDING" } }) : 0,
    canApproveExpenses(user).then((ok) => (ok ? db.expense.count({ where: { status: "SUBMITTED" } }) : 0)),
    canApproveExpenses(user).then((ok) => (ok ? pendingSpend() : { bills: 0, salaries: 0, entries: 0 })),
    pendingTransferCount(user),
  ]);

  const nav: NavGroup[] = [
    {
      group: "Overview",
      items: [
        { href: "/dashboard", label: "Dashboard", icon: "grid" },
        ...(features.guide ? [{ href: "/guide", label: "How it works", icon: "doc" as const }] : []),
      ],
    },
    {
      group: "Sales",
      items: [
        { href: "/leads", label: "Leads", icon: "user" },
        { href: "/opportunities", label: "Opportunities", icon: "briefcase" },
        { href: "/pipeline", label: "Pipeline", icon: "funnel" },
        ...(features.visits ? [{ href: "/visits", label: "School visits", icon: "pin" as const }] : []),
        { href: "/tasks", label: "To-do", icon: "check", badge: due },
        { href: "/clients", label: "Clients", icon: "school" },
        ...(features.marketing ? [{ href: "/marketing", label: "Marketing material", icon: "box" as const }] : []),
        { href: "/outstanding", label: "Outstanding", icon: "rupee" },
        { href: "/ledger", label: "Ledger", icon: "doc" },
        ...(features.expenses ? [{ href: "/expenses", label: "My expenses", icon: "upload" as const }] : []),
        ...(features.transfers ? [{ href: "/transfers", label: "Transfers", icon: "users" as const, badge: transferWaiting }] : []),
      ],
    },
  ];
  // Accounts (R36): under the Admin login for now; who owns it will be decided later.
  if (canApprovePayments(user.role))
    nav.push({
      group: "Accounts",
      items: [
        { href: "/accounts", label: "Payment approvals", icon: "rupee", badge: approvals },
        ...(features.expenses ? [{ href: "/accounts/expenses", label: "Expenses", icon: "doc" as const, badge: expenseWaiting }] : []),
        // Company accounts (R39).
        ...(features.companyAccounts && canManageCompanyAccounts(user.role)
          ? [
              { href: "/accounts/finance", label: "Company finance", icon: "grid" as const },
              { href: "/accounts/bills", label: "Bills to pay", icon: "doc" as const, badge: spendWaiting.bills },
              { href: "/accounts/salaries", label: "Salaries", icon: "users" as const, badge: spendWaiting.salaries },
              { href: "/accounts/books", label: "Account books", icon: "briefcase" as const, badge: spendWaiting.entries },
            ]
          : []),
      ],
    });
  const admin = [
    ...(canViewUsers(user.role) ? [{ href: "/admin/users", label: "Users", icon: "users" as const }] : []),
    ...(canViewProducts(user.role) ? [{ href: "/admin/products", label: "Products", icon: "box" as const }] : []),
    ...(canManageSettings(user.role) ? [{ href: "/admin/locations", label: "Locations", icon: "pin" as const }] : []),
    ...(canManageSettings(user.role) ? [{ href: "/admin/quotation", label: "Documents", icon: "doc" as const }] : []),
    ...(seesAllSales(user.role) && features.targets ? [{ href: "/admin/targets", label: "Targets", icon: "rupee" as const }] : []),
    ...(canManageSettings(user.role) ? [{ href: "/admin/features", label: "Features", icon: "grid" as const }] : []),
    ...(canManageFinance(user.role) ? [{ href: "/admin/reminders", label: "WhatsApp reminders", icon: "chat" as const }] : []),
    ...(canManageSettings(user.role) ? [{ href: "/admin/backup", label: "Backup", icon: "download" as const }] : []),
    ...(canManageSettings(user.role) ? [{ href: "/admin/docs", label: "Project documents", icon: "doc" as const }] : []),
  ];
  // R54: stock and production orders, for everyone (the production team sees only this).
  // R56: the order tracker (PO → SO → production → dispatch → invoice → payment), with inventory when it is on.
  nav.splice(1, 0, {
    group: "Operations",
    items: [{ href: "/tracker", label: "Order tracker", icon: "funnel" }, ...(features.inventory ? [{ href: "/inventory", label: "Inventory & production", icon: "box" as const }] : [])],
  });
  if (admin.length && !isProductionOnly(user.role)) nav.push({ group: "Settings", items: admin });
  if (isProductionOnly(user.role)) nav.splice(0, nav.length, { group: "Operations", items: [{ href: "/inventory", label: "Inventory & production", icon: "box" }] });

  return (
    <AppProvider
      value={{
        userId: user.id,
        name: user.name,
        canFinance: canManageFinance(user.role),
        seesAll: seesAllSales(user.role),
        features,
      }}
    >
      <ToastProvider>
        <PreviewLinks />
        <VersionWatch />
        <Shell nav={nav} user={{ id: user.id, name: user.name, role: ROLE_LABEL[user.role], productionOnly: isProductionOnly(user.role) }} year={year === null ? null : fyLabel(year)}>
          {children}
        </Shell>
      </ToastProvider>
    </AppProvider>
  );
}
