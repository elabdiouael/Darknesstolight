import { Suspense } from "react";
import { KhatmaHome } from "@/components/features/khatma/KhatmaHome/KhatmaHome";

export default function KhatmaPage() {
  return (
    // Suspense 7it KhatmaHome kayst3ml useSearchParams (?join=CODE)
    <Suspense fallback={null}>
      <KhatmaHome />
    </Suspense>
  );
}
