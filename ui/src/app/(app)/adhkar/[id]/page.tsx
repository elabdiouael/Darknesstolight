import { Suspense } from "react";
import { ADHKAR } from "@/lib/adhkar";
import { RouteSkeleton } from "@/components/common/RouteSkeleton/RouteSkeleton";
import { SessionRoute } from "./SessionRoute";

// Catégories dyal l-app: prerender (statique) -> navigation fawriya bla ma n-tsennaw s-serveur (ma kaybanch blanc).
// Catégories perso (localStorage): dynamiques, b skeleton.
export const generateStaticParams = () => ADHKAR.map((c) => ({ id: c.id }));

export default function AdhkarSessionPage() {
  return (
    <Suspense fallback={<RouteSkeleton />}>
      <SessionRoute />
    </Suspense>
  );
}
