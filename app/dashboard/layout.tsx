import { Suspense } from "react";
import { getLocationCookie, requireUser } from "@/lib/auth";
import { ALL_LOCATIONS } from "@/lib/constants";
import { listLocations } from "@/lib/queries";
import { Shell } from "@/components/shell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [locations, savedLocation] = await Promise.all([listLocations(), getLocationCookie()]);

  return (
    <Suspense fallback={<div className="page">Loading the log…</div>}>
      <Shell user={user} locations={locations} initialLocation={savedLocation || ALL_LOCATIONS}>
        {children}
      </Shell>
    </Suspense>
  );
}
