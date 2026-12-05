"use client";

import { useState } from "react";
import { sendTestReminder } from "@/app/actions";
import { useAction, useToast } from "@/components/client";

export function TestReminder({ ready }: { ready: boolean }) {
  const [mobile, setMobile] = useState("");
  const { pending, run } = useAction();
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      <input className="in w-full min-[501px]:w-56" inputMode="tel" placeholder="10-digit mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} aria-label="Mobile for the test" />
      <button className="btn pri" disabled={!ready || pending || !mobile.trim()} onClick={() => run(() => sendTestReminder(mobile), { success: "Test message sent. Check WhatsApp on that phone." })}>
        {pending ? "Sending…" : "Send test"}
      </button>
      {!ready ? <span className="muted self-center text-sm">Available once WhatsApp is connected.</span> : null}
    </div>
  );
}

export function CopyText({ text }: { text: string }) {
  const toast = useToast();
  return (
    <div className="mt-1">
      <pre className="whitespace-pre-wrap rounded-xl border border-[var(--line)] bg-[var(--bg2,#faf8fc)] p-3 text-sm">{text}</pre>
      <button
        className="btn sm mt-2"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            toast("Copied.");
          } catch {
            toast("Couldn't copy: select the text and copy it.", true);
          }
        }}
      >
        Copy text
      </button>
    </div>
  );
}
