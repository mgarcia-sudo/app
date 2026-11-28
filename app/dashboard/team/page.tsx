import type { Metadata } from "next";
import { TeamManager } from "@/components/team-manager";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const user = await requireUser();
  const people = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true },
  });

  return (
    <>
      <header className="page-head">
        <div>
          <p className="eyebrow">Team</p>
          <h1>Who can sign in</h1>
          <p className="lede">Anyone with a login can add and edit batches. Owners can add the next person.</p>
        </div>
      </header>
      <TeamManager people={people} canManage={user.role === "owner"} />
    </>
  );
}
