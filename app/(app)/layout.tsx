import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/auth";
import { CommandPalette } from "@/components/command-palette";

/** Gate membri: ogni pagina dentro (app) ricontrolla sessione e riga membro. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const member = await getCurrentMember();
  if (!member) redirect("/accesso");

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-3">
        <span className="font-semibold">AI Agent OS</span>
        <span className="text-sm opacity-70">{member.email}</span>
      </header>
      {children}
      <CommandPalette />
    </div>
  );
}
