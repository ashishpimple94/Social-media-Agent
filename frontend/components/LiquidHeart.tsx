"use client";

import { useId } from "react";

const HEART = "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z";

export function LiquidHeart({ saved, size = 16 }: { saved: boolean; size?: number }) {
  const clip = useId();
  return <svg className="workspace-heart-icon" data-saved={saved} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none">
    <defs><clipPath id={clip}><path d={HEART}/></clipPath></defs>
    <g clipPath={`url(#${clip})`}><path className="workspace-heart-liquid" d="M-4 0 Q2 -4 8 0 T20 0 T32 0 V30 H-4 Z" fill="#e11d48"/></g>
    <path d={HEART} stroke={saved ? "#e11d48" : "currentColor"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}
