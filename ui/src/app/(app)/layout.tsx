import { AppShell } from "@/components/layout/AppShell/AppShell";

// Shell wa7ed l ga3 les pages dyal l-app: header, dock, launcher w l-mood dyal l-background kay-b9aw 7ayyin
// bin les pages (9bel kan kol page kat-3awd tbni l-AppShell -> flash + khdma zayda f kol navigation).
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
