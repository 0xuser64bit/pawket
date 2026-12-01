"use client";

import { Button } from "@/components/pk";

/** The browser's own print dialog is the PDF path; no file is generated here. */
export function PrintButton() {
  return <Button label="Print or save PDF" icon="doc" tone="pool" size="sm" onClick={() => window.print()} />;
}
