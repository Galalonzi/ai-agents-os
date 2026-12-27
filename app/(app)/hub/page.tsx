import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/auth";

export default async function HubPage() {
  const member = await getCurrentMember();
  if (!member) redirect("/accesso");

  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Hub</h1>
      <p className="mt-2 text-sm opacity-70">
        Benvenuto, {member.email}. La casella di Auto arriva nella milestone 5.
      </p>
    </main>
  );
}
