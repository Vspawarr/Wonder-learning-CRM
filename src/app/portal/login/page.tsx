import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/icons";
import { PuzzleArt } from "@/components/puzzle-art";
import { currentPortalUser } from "@/server/portal/auth";
import { PortalLoginForm } from "./form";

export const metadata = { title: "School sign in" };

// R64: sign-in for schools (later teachers and parents). Logins are given by Wonder Learning from the CRM.
export default async function PortalLoginPage() {
  if (await currentPortalUser()) redirect("/portal");
  return (
    <main className="grid min-h-full bg-bg min-[901px]:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <section className="login-hero relative flex flex-col justify-center overflow-hidden px-6 pt-[calc(22px+env(safe-area-inset-top,0px))] pb-8 text-white min-[901px]:px-14 min-[901px]:py-12">
        <div className="rainbow absolute inset-x-0 top-0" />
        <PuzzleArt className="mx-auto w-[min(300px,80vw)] min-[901px]:w-[min(520px,92%)]" />
        <div className="mx-auto mt-4 max-w-[460px] text-center min-[901px]:mt-8">
          <h1 className="text-[24px] leading-tight text-white min-[901px]:text-[32px]">School portal</h1>
          <p className="mt-2 text-[14.5px] text-[#eadcf5]">Your orders, deliveries, invoices, documents and support from Wonder Learning, in one place.</p>
        </div>
      </section>
      <section className="flex flex-col justify-center px-6 pt-6 pb-10 min-[901px]:px-12">
        <div className="mx-auto w-full max-w-[400px]">
          <div className="flex flex-col items-center text-center">
            <BrandLogo width={220} priority />
            <h2 className="mt-4 text-[22px]">Welcome</h2>
            <p className="muted mt-1">Sign in with the login ID Wonder Learning gave your school</p>
          </div>
          <div className="card mt-6">
            <PortalLoginForm />
          </div>
          <p className="small muted mt-4 text-center">Forgot the password? Ask your Wonder Learning contact to reset it.</p>
        </div>
      </section>
    </main>
  );
}
