import { Empty } from "@/components/ui";
import { dmy } from "@/lib/format";
import { requirePortal } from "@/server/portal/auth";
import { portalDocuments } from "@/server/portal/school";

export const metadata = { title: "Documents" };

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default async function PortalDocuments() {
  const me = await requirePortal("documents");
  const docs = await portalDocuments(me);
  return (
    <>
      <h1 className="mb-1 text-[22px]">Documents</h1>
      <p className="muted mb-3">Papers Wonder Learning keeps for your school: agreements, POs, proof of delivery and others.</p>
      {docs.length ? (
        <div className="flex flex-col gap-2">
          {docs.map((d) => (
            <div key={d.id} className="card flex flex-wrap items-center gap-x-4 gap-y-1">
              <div className="min-w-0 flex-1">
                <b className="break-words">{d.title}</b>
                <div className="small muted">
                  {d.category} · {dmy(d.uploadedAt.slice(0, 10))} · {kb(d.size)}
                </div>
              </div>
              <a className="btn sm" href={`/api/portal/files/${d.id}`} target="_blank" rel="noreferrer">
                Open
              </a>
              <a className="btn sm" href={`/api/portal/files/${d.id}?download=1`} download>
                Download
              </a>
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <Empty>No documents yet.</Empty>
        </div>
      )}
    </>
  );
}
