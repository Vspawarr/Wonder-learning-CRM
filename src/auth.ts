import { PREVIEWABLE, needsViewer, viewerHref } from "@/lib/file-preview";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import type { Role } from "@/generated/prisma/enums";
import { recordFailedLogin, recordGoodLogin } from "@/server/password";
import { portalSignIn } from "@/server/portal/signin";

const credentials = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

// Hash of a throwaway string, compared against when the email is unknown.
const DUMMY_HASH = "$2b$12$jXVNtennytXKw44xTl8DEe8rGPgqRhs5lSWy/8Q2xnMDGmrOMqsKm";

class InvalidLogin extends CredentialsSignin {
  code = "invalid";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  pages: { signIn: "/login" },
  trustHost: true,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = credentials.safeParse(raw);
        if (!parsed.success) throw new InvalidLogin();
        const user = await db.user.findUnique({ where: { email: parsed.data.email } });
        // Compare even when the user is missing so response time doesn't reveal which emails exist.
        const ok = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
        if (user?.lockedUntil && user.lockedUntil > new Date()) throw new InvalidLogin();
        if (user && !ok) await recordFailedLogin(user.id);
        if (!user || !ok || !user.active) throw new InvalidLogin();
        if (user.failedLogins || user.lockedUntil) await recordGoodLogin(user.id);
        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
    // R64: schools (and later teachers / parents) sign in to the portal with their login ID or mobile.
    Credentials({
      id: "portal",
      credentials: { login: {}, password: {} },
      async authorize(raw) {
        const id = await portalSignIn(raw);
        if (!id) throw new InvalidLogin();
        return { id, portal: true } as never;
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = (user as { role: Role }).role;
        token.portal = (user as { portal?: boolean }).portal === true;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role as Role;
      session.user.portal = token.portal === true;
      return session;
    },
    authorized({ auth, request }) {
      const path = request.nextUrl.pathname;
      // /q/<secret> is the shareable quotation PDF link sent on WhatsApp.
      // /i/<secret> is the same for an invoice.
      // /r/<secret> is a payment receipt; /download-app is the public page with the Android app.
      // /api/cron/ is called by Vercel Cron and checks its own secret (CRON_SECRET).
      if (["/login", "/q/", "/i/", "/r/", "/d/", "/m/", "/tools/", "/api/cron/", "/download-app", "/forgot-password", "/reset-password/"].some((p) => path.startsWith(p))) return true;
      // R64: the portal's own sign-in page.
      if (path === "/portal/login") return true;
      if (!auth?.user) return path.startsWith("/portal") ? Response.redirect(new URL("/portal/login", request.nextUrl)) : false;
      // A school / parent login only reaches the portal (and the file viewer), never the CRM.
      if (auth.user.portal) {
        if (path.startsWith("/portal") || path.startsWith("/api/portal/") || path === "/view" || path.startsWith("/_next")) return true;
        return Response.redirect(new URL("/portal", request.nextUrl));
      }
      // Staff go to the CRM, not the portal.
      if (path.startsWith("/portal") || path.startsWith("/api/portal/")) return Response.redirect(new URL("/dashboard", request.nextUrl));
      // R62: a CRM PDF / file opened as a page on a phone (which would download it) goes to the viewer instead.
      if (
        request.method === "GET" &&
        PREVIEWABLE.test(path) &&
        request.headers.get("sec-fetch-dest") === "document" &&
        !request.nextUrl.searchParams.has("download") &&
        needsViewer(request.headers.get("user-agent") ?? "")
      )
        return Response.redirect(new URL(viewerHref(path + request.nextUrl.search), request.nextUrl));
      // R54: the production team works only in Inventory (production orders and stock).
      const inventoryExport = /^\/api\/export\/(stock|production|stockmoves)$/.test(path);
      if (auth.user.role === "PRODUCTION" && !inventoryExport && !["/inventory", "/api/inventory", "/guide", "/_next"].some((p) => path.startsWith(p)))
        return Response.redirect(new URL("/inventory", request.nextUrl));
      return true;
    },
  },
});
