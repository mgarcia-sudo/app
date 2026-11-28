"use client";

import { useState, useTransition } from "react";
import { login } from "@/app/actions/auth";

const DEMOS = [
  { name: "Manny Reyes", role: "Owner", email: "manny@batchhouse.demo" },
  { name: "Amina Cole", role: "Staff", email: "amina@batchhouse.demo" },
  { name: "Luis Ortega", role: "Staff", email: "luis@batchhouse.demo" },
];

export function LoginForm({ next }: { next: string }) {
  const [pending, startTransition] = useTransition();
  const [email, setEmail] = useState(DEMOS[0].email);
  const [password, setPassword] = useState("batchhouse");
  const [message, setMessage] = useState<string | null>(null);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await login(data);
      if (result && !result.ok) setMessage(result.message);
    });
  }

  return (
    <div className="login-card">
      <p className="eyebrow">Sign in</p>
      <h2 className="font-display" style={{ fontSize: "2.4rem", margin: "0 0 0.4rem" }}>
        Open the log
      </h2>
      <p className="lede">Staff share one workspace. Entries save to the database for everyone.</p>
      <form onSubmit={submit} className="stack-form" style={{ display: "grid", marginTop: "1.2rem" }}>
        <input type="hidden" name="next" value={next} />
        {message ? <div className="form-error">{message}</div> : null}
        <label className="field">
          <span>Email</span>
          <input
            name="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Signing in…" : "Enter the log"}
        </button>
      </form>
      <div className="demo-accounts">
        <p className="label">Demo workspace · password batchhouse</p>
        {DEMOS.map((demo) => (
          <button
            key={demo.email}
            type="button"
            onClick={() => {
              setEmail(demo.email);
              setPassword("batchhouse");
              setMessage(null);
            }}
          >
            <strong>{demo.name}</strong>
            <small>
              {" "}
              {demo.role} · {demo.email}
            </small>
          </button>
        ))}
      </div>
    </div>
  );
}
