"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, useAction } from "@/components/client";
import { changeMyPassword } from "../../actions";

export function ChangePassword() {
  const [v, setV] = useState({ current: "", next: "", again: "" });
  const { pending, run } = useAction();
  const router = useRouter();
  return (
    <form
      className="mt-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => changeMyPassword(v), {
          success: "Password changed.",
          onDone: () => {
            setV({ current: "", next: "", again: "" });
            router.push("/portal");
            router.refresh();
          },
        });
      }}
    >
      <Field label="Current password" htmlFor="pw-cur">
        <input className="in" id="pw-cur" type="password" autoComplete="current-password" value={v.current} onChange={(e) => setV({ ...v, current: e.target.value })} />
      </Field>
      <Field label="New password (at least 8 characters)" htmlFor="pw-new">
        <input className="in" id="pw-new" type="password" autoComplete="new-password" value={v.next} onChange={(e) => setV({ ...v, next: e.target.value })} />
      </Field>
      <Field label="New password again" htmlFor="pw-again">
        <input className="in" id="pw-again" type="password" autoComplete="new-password" value={v.again} onChange={(e) => setV({ ...v, again: e.target.value })} />
      </Field>
      <button className="btn pri" disabled={pending}>
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
