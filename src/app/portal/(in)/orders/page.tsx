import Link from "next/link";
import { Empty } from "@/components/ui";
import { requirePortal } from "@/server/portal/auth";
import { portalOrders } from "@/server/portal/school";
import { OrderCard } from "../order-card";

export const metadata = { title: "Orders & delivery" };

export default async function PortalOrders({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const me = await requirePortal("orders");
  const all = (await searchParams).all === "1";
  const rows = await portalOrders(me, all);
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[22px]">Orders & delivery</h1>
        <div className="chips">
          <Link href="/portal/orders" className={`chip ${all ? "" : "on"}`}>
            In progress
          </Link>
          <Link href="/portal/orders?all=1" className={`chip ${all ? "on" : ""}`}>
            All
          </Link>
        </div>
      </div>
      {rows.length ? (
        <div className="flex flex-col gap-3">
          {rows.map((r) => (
            <OrderCard key={r.key} r={r} />
          ))}
        </div>
      ) : (
        <div className="card">
          <Empty>{all ? "No orders yet." : "No orders in progress. See All for completed ones."}</Empty>
        </div>
      )}
    </>
  );
}
