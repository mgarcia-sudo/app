"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { selectLocation, signOut } from "@/app/actions/auth";
import { Mark } from "@/components/mark";
import { ALL_LOCATIONS } from "@/lib/constants";
import { initials, roleLabel } from "@/lib/format";
import type { LocationOption } from "@/lib/types";

type ShellUser = {
  name: string;
  email: string;
  role: string;
};

const NAV = [
  { href: "/dashboard", label: "Overview", hint: "Totals" },
  { href: "/dashboard/production-log-editor", label: "Production log", hint: "Batches" },
  { href: "/dashboard/locations", label: "Locations", hint: "Rooms" },
  { href: "/dashboard/team", label: "Team", hint: "Logins" },
];

export function Shell({
  user,
  locations,
  initialLocation,
  children,
}: {
  user: ShellUser;
  locations: LocationOption[];
  initialLocation: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const navigationKey = `${pathname}?${search}`;
  const [openKey, setOpenKey] = useState<string | null>(null);
  const open = openKey === navigationKey;
  const current = searchParams.get("location") || initialLocation || ALL_LOCATIONS;
  const currentLocation = locations.find((location) => location.id === current);
  const label = current === ALL_LOCATIONS ? "All locations" : currentLocation?.name ?? "Unknown location";
  const returnTo = search ? `${pathname}?${search}` : pathname;

  function navHref(path: string) {
    const next = new URLSearchParams();
    next.set("location", current);
    for (const key of ["range", "from", "to"]) {
      const value = searchParams.get(key);
      if (value) next.set(key, value);
    }
    return `${path}?${next.toString()}`;
  }

  const active = locations.filter((location) => location.active);
  const paused = locations.filter((location) => !location.active);

  return (
    <div className="app-shell">
        {open ? <button className="scrim" aria-label="Close menu" onClick={() => setOpenKey(null)} /> : null}
      <aside className="sidebar" data-open={open}>
        <Link href={navHref("/dashboard")} className="brand">
          <Mark />
          <span>
            <span className="brand-name">Batchhouse</span>
            <span className="brand-kicker">Production log</span>
          </span>
        </Link>

        <details className="loc-switch">
          <summary>
            <span className="loc-kicker">Working location</span>
            <span className="loc-current">
              {label}
              <span aria-hidden="true">▾</span>
            </span>
          </summary>
          <form action={selectLocation} className="loc-menu">
            <input type="hidden" name="returnTo" value={returnTo} />
            <button type="submit" name="id" value={ALL_LOCATIONS} data-current={current === ALL_LOCATIONS}>
              All locations
              <small>Company totals and every room</small>
            </button>
            {active.map((location) => (
              <button key={location.id} type="submit" name="id" value={location.id} data-current={current === location.id}>
                {location.name}
                <small>
                  {location.code} · {location.kind}
                </small>
              </button>
            ))}
            {paused.length > 0 ? <p className="loc-paused">Paused</p> : null}
            {paused.map((location) => (
              <button key={location.id} type="submit" name="id" value={location.id} data-current={current === location.id}>
                {location.name}
                <small>{location.code} · paused</small>
              </button>
            ))}
          </form>
        </details>

        <nav className="nav-list" aria-label="Primary">
          {NAV.map((item) => {
            const activeLink = item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={navHref(item.href)} className="nav-link" data-active={activeLink}>
                {item.label}
                <span>{item.hint}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-foot">
          <div className="user-card">
            <span className="avatar">{initials(user.name)}</span>
            <span>
              <strong>{user.name}</strong>
              <small>
                {roleLabel(user.role)} · {user.email}
              </small>
            </span>
          </div>
          <form action={signOut}>
            <button className="btn-text" type="submit">
              Sign out
            </button>
          </form>
          <p className="fine">Pacific dates. A production log, not a compliance system.</p>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <button className="btn btn-ghost menu-btn" type="button" onClick={() => setOpenKey(navigationKey)}>
            Menu
          </button>
          <strong>{label}</strong>
          <span className="avatar">{initials(user.name)}</span>
        </header>
        <div className="page">{children}</div>
      </div>
    </div>
  );
}
