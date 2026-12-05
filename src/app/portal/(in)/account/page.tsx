import { PORTAL_KIND_LABEL } from "@/lib/portal";
import { requirePortal } from "@/server/portal/auth";
import { ChangePassword } from "./form";

export const metadata = { title: "My login" };

export default async function PortalAccount({ searchParams }: { searchParams: Promise<{ first?: string }> }) {
  const me = await requirePortal(undefined, { allowPasswordChange: true });
  const first = me.mustChangePassword || (await searchParams).first === "1";
  return (
    <>
      <h1 className="mb-3 text-[22px]">My login</h1>
      {first ? (
        <div className="note mb-3">
          <b>Welcome!</b> Please choose your own password to continue. Keep it private.
        </div>
      ) : null}
      <div className="card mb-3 max-w-xl">
        <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <span className="muted">Name</span>
          <b>{me.name}</b>
          <span className="muted">Login ID</span>
          <b>{me.login}</b>
          <span className="muted">Type</span>
          <span>{PORTAL_KIND_LABEL[me.kind]}</span>
          <span className="muted">School</span>
          <span>{me.client.schoolName}</span>
        </div>
      </div>
      <div className="card max-w-xl">
        <h2 className="text-lg">Change password</h2>
        <ChangePassword />
      </div>
    </>
  );
}
