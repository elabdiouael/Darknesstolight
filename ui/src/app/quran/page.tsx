import { AppShell } from "@/components/layout/AppShell/AppShell";
import { MushafReader } from "@/components/features/reader/MushafReader/MushafReader";

// L-mushaf kaml bo7do: 9raya 7orra bla khatma (l-blassa w l-3lama kay-t-sejjlou f l-portable)
export default function QuranPage() {
  return (
    <AppShell calm still>
      <MushafReader />
    </AppShell>
  );
}
