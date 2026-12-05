import { Empty } from "@/components/ui";
import { requirePortal } from "@/server/portal/auth";
import { portalMarketing } from "@/server/portal/school";

export const metadata = { title: "Marketing material" };

export default async function PortalMarketing() {
  await requirePortal("marketing");
  const items = await portalMarketing();
  return (
    <>
      <h1 className="mb-1 text-[22px]">Marketing material</h1>
      <p className="muted mb-3">Presentations, brochures and videos from Wonder Learning to use for your school&apos;s admissions.</p>
      <div className="card mb-4">
        <h2 className="text-lg">Design tools</h2>
        <p className="muted mt-1 text-sm">Make your school&apos;s own student ID cards and Wonder Learning book covers with your logo, and download them.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <a className="btn" href="/tools/id-card-designer.html" target="_blank" rel="noreferrer">
            ID card designer
          </a>
          <a className="btn" href="/tools/book-cover-designer.html" target="_blank" rel="noreferrer">
            Book cover designer
          </a>
        </div>
      </div>
      {items.length ? (
        <div className="grid grid-cols-1 gap-2 min-[701px]:grid-cols-2">
          {items.map((i) => (
            <div key={i.id} className="card flex flex-col gap-1">
              <div className="small muted">{i.category}</div>
              <b>{i.title}</b>
              {i.description ? <div className="small muted">{i.description}</div> : null}
              <div className="mt-1">
                <a className="btn sm pri" href={i.share} target="_blank" rel="noreferrer">
                  Open
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <Empty>No material yet.</Empty>
        </div>
      )}
    </>
  );
}
