"use client";

import React, { Suspense } from "react";
import { AvirAuthSplit } from "../../components/AvirAuthSplit";

export default function SignupPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh" }} />}>
      <AvirAuthSplit initialMode="signup" />
    </Suspense>
  );
}
