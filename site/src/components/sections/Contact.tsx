"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocale } from "@/lib/i18n/LocaleProvider";

// The CSP forbids eval; without this zod probes for it on every load.
z.config({ jitless: true });

const LIMITS = { name: 120, email: 254, message: 4000 } as const;
const ROLES = ["investor", "clinician", "partner", "other"] as const;

const schema = z.object({
  name: z.string().trim().min(1).max(LIMITS.name),
  role: z.enum(ROLES),
  email: z.email().max(LIMITS.email),
  message: z.string().trim().min(1).max(LIMITS.message),
});

type FormValues = z.infer<typeof schema>;

export function Contact() {
  const c = useLocale().t.contact;
  const [tried, setTried] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { role: "investor" } });

  const invalid = (k: keyof FormValues) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-err` : undefined });
  const error = (k: keyof FormValues, text: string) =>
    errors[k] ? (
      <span className="err" id={`${k}-err`}>
        {text}
      </span>
    ) : null;

  // No inbox is connected yet, so the form says so instead of claiming it was sent.
  const onSubmit = () => setTried(true);

  return (
    <section className="sec con" id="contacto">
      <div className="in">
        <div>
          <h2>{c.title}</h2>
          <p className="lede">{c.lede}</p>
        </div>
        <div data-w="">
          <div className="card">
            <div className="face">
              <form onSubmit={handleSubmit(onSubmit, () => setTried(false))} noValidate>
                <label>
                  {c.fields.name}
                  <input type="text" autoComplete="name" maxLength={LIMITS.name} {...invalid("name")} {...register("name")} />
                  {error("name", c.errorRequired)}
                </label>
                <label>
                  {c.fields.role}
                  <select {...register("role")}>
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {c.roles[r]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="w">
                  {c.fields.email}
                  <input type="email" autoComplete="email" maxLength={LIMITS.email} placeholder={c.emailHint} {...invalid("email")} {...register("email")} />
                  {error("email", c.errorEmail)}
                </label>
                <label className="w">
                  {c.fields.message}
                  <textarea maxLength={LIMITS.message} {...invalid("message")} {...register("message")} />
                  {error("message", c.errorRequired)}
                </label>
                <button className="btn blue" type="submit">
                  {c.submit}
                </button>
                <p className="w" id="msg" role="status">
                  {tried ? c.notSent : c.pending}
                </p>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
