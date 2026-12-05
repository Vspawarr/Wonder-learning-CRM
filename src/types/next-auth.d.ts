import type { DefaultSession } from "next-auth";
import type { Role } from "@/generated/prisma/enums";

declare module "next-auth" {
  interface Session {
    user: { id: string; role: Role; /** R64: a school / parent portal login, not staff. */ portal?: boolean } & DefaultSession["user"];
  }
}
