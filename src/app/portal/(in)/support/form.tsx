"use client";

import { useState } from "react";
import { Field, Modal, Options, useAction } from "@/components/client";
import { raiseRequest } from "../../actions";

export function NewRequest({ categories }: { categories: string[] }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState({ category: "", subject: "", message: "" });
  const { pending, run } = useAction();
  return (
    <>
      <button className="btn pri" onClick={() => setOpen(true)}>
        New request
      </button>
      {open ? (
        <Modal
          title="New support request"
          onClose={() => setOpen(false)}
          footer={
            <>
              <button className="btn" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button
                className="btn pri"
                disabled={pending}
                onClick={() =>
                  run(() => raiseRequest(v), {
                    success: "Sent. Your Wonder Learning contact will reply here.",
                    onDone: () => {
                      setOpen(false);
                      setV({ category: "", subject: "", message: "" });
                    },
                  })
                }
              >
                {pending ? "Sending…" : "Send"}
              </button>
            </>
          }
        >
          <Field label="About" htmlFor="sr-cat">
            <select className="sel" id="sr-cat" value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })}>
              <Options list={categories} blank="Choose…" />
            </select>
          </Field>
          <Field label="Subject" htmlFor="sr-sub">
            <input className="in" id="sr-sub" maxLength={150} value={v.subject} onChange={(e) => setV({ ...v, subject: e.target.value })} placeholder="e.g. 5 LKG bags short in delivery" />
          </Field>
          <Field label="Details" htmlFor="sr-msg">
            <textarea className="in" id="sr-msg" rows={5} maxLength={3000} value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} placeholder="Order / challan / invoice number, what is wrong, how many" />
          </Field>
        </Modal>
      ) : null}
    </>
  );
}
