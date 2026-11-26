"use client";

import React, { Suspense } from "react";
import { AvirAuthSplit } from "../../components/AvirAuthSplit";

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh" }} />}>
      <AvirAuthSplit initialMode="login" />
    </Suspense>
  );
}
