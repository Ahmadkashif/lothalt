"use client";
import { Do } from "./account-forms";
export function TrySample({ then = "/app" }: { then?: string }) { return <Do path="/api/sample" then={then}>Try it with practice boxes</Do>; }
