"use client";

import { useParams, useSearchParams } from "next/navigation";
import { AdhkarSession } from "@/components/features/adhkar/AdhkarSession/AdhkarSession";

// useParams / useSearchParams khasshom Suspense (f page.tsx)
export const SessionRoute = () => {
  const { id } = useParams<{ id: string }>();
  const i = useSearchParams().get("i");
  return <AdhkarSession key={`${id}:${i ?? ""}`} id={id} start={i != null ? Number(i) : null} />;
};
