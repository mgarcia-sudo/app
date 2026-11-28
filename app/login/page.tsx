import type { Metadata } from "next";
import { Mark } from "@/components/mark";
import { safeInternalPath } from "@/lib/url";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const nextValue = Array.isArray(params.next) ? params.next[0] : params.next;
  const next = safeInternalPath(nextValue || "/dashboard");

  return (
    <main className="login-screen">
      <section className="login-story">
        <div>
          <div className="brand" style={{ paddingLeft: 0 }}>
            <Mark size={40} />
            <span>
              <span className="brand-name">Batchhouse</span>
              <span className="brand-kicker">For Manny’s floor</span>
            </span>
          </div>
          <h1 style={{ marginTop: "2rem" }}>Every gram, every room, on the record.</h1>
          <p>
            A production log for a team that runs more than one room. Pick a location, write down the lot, and the yield
            calculates itself.
          </p>
          <ul className="room-list">
            <li>
              Harbor Greenhouse <span>Cultivation</span>
            </li>
            <li>
              Mission Dry Room <span>Post-harvest</span>
            </li>
            <li>
              Point Richmond Lab <span>Processing</span>
            </li>
          </ul>
        </div>
        <p className="fine">Sample data is marked Demo. New entries you add are kept when the demo set is reseeded.</p>
      </section>
      <section className="login-panel">
        <LoginForm next={next} />
      </section>
    </main>
  );
}
