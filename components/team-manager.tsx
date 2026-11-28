"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createUser, deleteUser } from "@/app/actions/users";
import { roleLabel } from "@/lib/format";

type Person = { id: string; name: string; email: string; role: string };

export function TeamManager({ people, canManage }: { people: Person[]; canManage: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "staff" });

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await createUser(form);
      if (!result.ok) {
        setMessage(result.message);
        setErrors(result.fieldErrors ?? {});
        return;
      }
      setForm({ name: "", email: "", password: "", role: "staff" });
      setMessage(null);
      setErrors({});
      router.refresh();
    });
  }

  return (
    <div className="team-grid">
      <section className="card panel">
        <h2>People with a login</h2>
        <table className="breakdown">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              {canManage ? <th></th> : null}
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id}>
                <td>{person.name}</td>
                <td>{person.email}</td>
                <td>{roleLabel(person.role)}</td>
                {canManage ? (
                  <td>
                    <button
                      className="btn btn-danger"
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        startTransition(async () => {
                          const result = await deleteUser(person.id);
                          setMessage(result.ok ? null : result.message);
                          if (result.ok) router.refresh();
                        });
                      }}
                    >
                      Remove
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
        {!canManage ? <p className="hint">Ask an owner to add or remove logins.</p> : null}
      </section>
      {canManage ? (
        <section className="card panel">
          <h2>Add a login</h2>
          <p className="hint">Share the password with them directly. They can sign in right away.</p>
          <form className="stack-form" style={{ display: "grid", marginTop: "0.8rem" }} onSubmit={submit}>
            {message ? <div className="form-error">{message}</div> : null}
            <label className="field">
              <span>Name</span>
              <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
              {errors.name ? <span className="field-error">{errors.name}</span> : null}
            </label>
            <label className="field">
              <span>Email</span>
              <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
              {errors.email ? <span className="field-error">{errors.email}</span> : null}
            </label>
            <label className="field">
              <span>Temporary password</span>
              <input
                type="text"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                minLength={8}
                required
              />
              {errors.password ? <span className="field-error">{errors.password}</span> : null}
            </label>
            <label className="field">
              <span>Role</span>
              <select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>
                <option value="staff">Staff</option>
                <option value="owner">Owner</option>
              </select>
            </label>
            <button className="btn btn-primary" type="submit" disabled={pending}>
              {pending ? "Adding…" : "Create login"}
            </button>
          </form>
        </section>
      ) : null}
    </div>
  );
}
