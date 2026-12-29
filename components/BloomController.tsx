"use client";

import { useEffect } from "react";
import { mountBloom } from "../lib/bloom";

export default function BloomController() {
  useEffect(() => {
    const cleanup = mountBloom();
    return () => cleanup();
  }, []);
  return null;
}
