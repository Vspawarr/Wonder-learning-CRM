import { ToastProvider } from "@/components/client";
import { PreviewLinks } from "@/components/preview-links";
import { BrandLogo } from "@/components/icons";
import { PORTAL_SECTIONS } from "@/lib/portal";
import { requirePortal } from "@/server/portal/auth";
import { PortalNav } from "./nav";
import { portalLogout } from "../actions";

// R64: the frame of the school portal: the school's name (and logo), the sections Wonder Learning allowed, sign out.
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const me = await requirePortal(undefined, { allowPasswordChange: true });
  const items = [{ href: "/portal", label: "Home" }, ...me.client.sections.map((s) => ({ href: `/portal/${s}`, label: PORTAL_SECTIONS[s].label })), { href: "/portal/account", label: "My login" }];
  return (
    <ToastProvider>
      {/* Phones / the app: View PDF opens the on-screen viewer instead of downloading (R62). */}
      <PreviewLinks />
      <div className="min-h-full bg-bg">
        <div className="rainbow" />
        <header className="border-b border-line bg-white">
          <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2.5">
            {me.client.hasLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/api/portal/logo" alt="" className="h-11 w-11 shrink-0 rounded-lg border border-line bg-white object-contain p-0.5" />
            ) : null}
            <div className="min-w-0 flex-1">
              <div className="truncate font-[family-name:var(--font-quicksand)] text-[17px] font-bold leading-tight">{me.client.schoolName}</div>
              <div className="small muted truncate">
                {me.name} · School portal by Wonder Learning
              </div>
            </div>
            <div className="shrink-0 max-[600px]:hidden">
              <BrandLogo width={120} />
            </div>
            <form action={portalLogout}>
              <button className="btn sm">Sign out</button>
            </form>
          </div>
          <PortalNav items={me.mustChangePassword ? items.filter((i) => i.href === "/portal/account") : items} />
        </header>
        <main className="mx-auto max-w-5xl px-4 py-4 pb-16">{children}</main>
      </div>
    </ToastProvider>
  );
}
