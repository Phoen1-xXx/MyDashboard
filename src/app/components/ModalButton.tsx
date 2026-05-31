"use client";

import { useState } from "react";

export function ModalButton({
  buttonClassName,
  buttonText,
  children,
  title
}: {
  buttonClassName: string;
  buttonText: string;
  children: React.ReactNode;
  title: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button className={buttonClassName} type="button" onClick={() => setOpen(true)}>
        {buttonText}
      </button>
      {open ? (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setOpen(false)}>
          <section
            aria-modal="true"
            className="modal"
            role="dialog"
            aria-labelledby={`modal-${title.replaceAll(" ", "-").toLowerCase()}`}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <h2 id={`modal-${title.replaceAll(" ", "-").toLowerCase()}`}>{title}</h2>
              <button className="icon-button ghost-icon-button" type="button" onClick={() => setOpen(false)} title="Close">
                ×
              </button>
            </div>
            {children}
          </section>
        </div>
      ) : null}
    </>
  );
}
