import Link from "next/link";
import { dmy, inrExact } from "@/lib/format";
import { requirePortal } from "@/server/portal/auth";
import { portalHome } from "@/server/portal/school";
import { OrderCard } from "./order-card";

export const metadata = { title: "School portal" };

export default async function PortalHome() {
  const me = await requirePortal();
  const h = await portalHome(me);
  const has = (s: string) => me.client.sections.includes(s as never);
  return (
    <>
      <div className="hello mb-4">
        <h1 className="text-[22px]">Hello, {me.name.split(" ")[0]}</h1>
        <p className="muted mt-1">Everything between {me.client.schoolName} and Wonder Learning, in one place.</p>
      </div>
      <div className="grid grid-cols-1 gap-3 min-[601px]:grid-cols-3">
        {has("accounts") ? (
          <Link href="/portal/accounts" className="card block">
            <div className="small muted">Amount due</div>
            <div className="text-[24px] font-bold">{inrExact(h.due)}</div>
            <div className="small muted">
              {h.nextDue ? `Next: ${h.nextDue.number}, due ${dmy(h.nextDue.dueDate)}` : "Nothing due"}
              {h.overdue ? ` · ${h.overdue} overdue` : ""}
            </div>
          </Link>
        ) : null}
        {has("orders") ? (
          <Link href="/portal/orders" className="card block">
            <div className="small muted">Orders in progress</div>
            <div className="text-[24px] font-bold">{h.openOrders}</div>
            <div className="small muted">Order → production → delivery → invoice</div>
          </Link>
        ) : null}
        {has("support") ? (
          <Link href="/portal/support" className="card block">
            <div className="small muted">Support requests open</div>
            <div className="text-[24px] font-bold">{h.openRequests}</div>
            <div className="small muted">Raise a request or see the answers</div>
          </Link>
        ) : null}
      </div>
      {has("orders") && h.orders.length ? (
        <>
          <h2 className="mt-6 mb-2 text-lg">Your orders</h2>
          <div className="flex flex-col gap-3">
            {h.orders.map((r) => (
              <OrderCard key={r.key} r={r} />
            ))}
          </div>
        </>
      ) : null}
      <div className="card mt-6">
        <h2 className="text-lg">Your Wonder Learning contact</h2>
        <p className="mt-1">
          {me.client.owner.name}
          {me.client.owner.mobile ? (
            <>
              {" · "}
              <a href={`tel:${me.client.owner.mobile}`}>{me.client.owner.mobile}</a>
            </>
          ) : null}
        </p>
      </div>
    </>
  );
}
