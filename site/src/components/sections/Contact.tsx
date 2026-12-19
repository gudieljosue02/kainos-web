"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocale } from "@/lib/i18n/LocaleProvider";

// The CSP forbids eval; without this zod probes for it on every load.
z.config({ jitless: true });

const LIMITS = { name: 120, email: 254, message: 4000 } as const;

const schema = z.object({
  name: z.string().trim().min(1).max(LIMITS.name),
  role: z.enum(["investor", "clinician", "partner", "other"]),
  email: z.email().max(LIMITS.email),
  message: z.string().trim().min(1).max(LIMITS.message),
});

type FormValues = z.infer<typeof schema>;

export function Contact() {
  const { t } = useLocale();
  const c = t.contact;
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: "investor" },
  });

  const onSubmit = async () => {
    setStatus("submitting");
    // Placeholder: no backend is connected yet (Formspree, Resend or an own API).
    await new Promise((r) => setTimeout(r, 900));
    setStatus("success");
    reset();
    setTimeout(() => setStatus("idle"), 5000);
  };

  return (
    <section id="contacto" aria-labelledby="contacto-t">
      <div className="shell contact-grid">
        <header className="sec-head">
          <span className="eyebrow rv">{c.eyebrow}</span>
          <h2 id="contacto-t" className="rv" style={{ "--d": ".06s" } as React.CSSProperties}>
            {c.title}
          </h2>
          <p className="lede rv" style={{ "--d": ".14s", marginBlockStart: "1.2rem" } as React.CSSProperties}>
            {c.body}
          </p>
          <p className="lede rv" style={{ "--d": ".2s", marginBlockStart: ".9rem" } as React.CSSProperties}>
            <a className="tlink" href="#inicio">
              {c.back}
            </a>
          </p>
        </header>

        <form className="cform card lift rv" style={{ "--d": ".12s" } as React.CSSProperties} onSubmit={handleSubmit(onSubmit)} noValidate data-drift="-1">
          <label>
            {c.fields.name}
            <input type="text" autoComplete="name" maxLength={LIMITS.name} placeholder={c.placeholders.name} aria-invalid={!!errors.name} {...register("name")} />
            {errors.name ? <span className="err">{c.errorRequired}</span> : null}
          </label>
          <label>
            {c.fields.role}
            <select {...register("role")}>
              <option value="investor">{c.roles.investor}</option>
              <option value="clinician">{c.roles.clinician}</option>
              <option value="partner">{c.roles.partner}</option>
              <option value="other">{c.roles.other}</option>
            </select>
          </label>
          <label className="full">
            {c.fields.email}
            <input type="email" autoComplete="email" maxLength={LIMITS.email} placeholder={c.placeholders.email} aria-invalid={!!errors.email} {...register("email")} />
            {errors.email ? <span className="err">{c.errorEmail}</span> : null}
          </label>
          <label className="full">
            {c.fields.message}
            <textarea rows={5} maxLength={LIMITS.message} placeholder={c.placeholders.message} aria-invalid={!!errors.message} {...register("message")} />
            {errors.message ? <span className="err">{c.errorRequired}</span> : null}
          </label>
          <div className="actions">
            <button className="btn btn-solid" type="submit" disabled={status === "submitting"}>
              {status === "submitting" ? c.submitting : status === "success" ? c.success : c.submit}{" "}
              {status === "idle" ? (
                <span className="arr" aria-hidden="true">
                  &#8594;
                </span>
              ) : null}
            </button>
            <p className="resp" role="status">
              {c.replyNote}
            </p>
          </div>
        </form>
      </div>
    </section>
  );
}
