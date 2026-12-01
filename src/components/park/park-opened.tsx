"use client";

import { useEffect } from "react";
import { recordParkOpened } from "@/lib/analytics/events";

/** Counts one Park day per device, after the page exists. It sends nothing else. */
export function ParkOpened() {
  useEffect(() => {
    recordParkOpened();
  }, []);
  return null;
}
