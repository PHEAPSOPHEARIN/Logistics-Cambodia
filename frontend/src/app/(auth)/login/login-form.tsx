"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useT } from "@/components/i18n/locale-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// Same limits as the backend LoginDto.
const schema = z.object({
  identifier: z.string().trim().min(1, "Enter your phone or email").max(255),
  password: z.string().min(1, "Enter your password").max(72, "Password is too long"),
});
type Values = z.infer<typeof schema>;

export function LoginForm() {
  const t = useT();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { identifier: "", password: "" } });

  async function onSubmit(values: Values) {
    let response: Response;
    try {
      response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
    } catch {
      setError("root", { message: "Cannot reach the server. Check your connection." });
      return;
    }
    const body = await response.json().catch(() => ({}));
    if (response.ok) {
      // A full load, so no page cached for a previous user is reused.
      window.location.assign(body.redirectTo);
    } else if (body.errors) {
      for (const field of ["identifier", "password"] as const) {
        if (body.errors[field]) setError(field, { message: body.errors[field][0] });
      }
    } else {
      const message =
        response.status === 429
          ? "Too many attempts. Wait a minute and try again."
          : (response.status < 500 || response.status === 503) && body.message
            ? body.message
            : "Something went wrong. Please try again.";
      setError("root", { message });
    }
  }

  const field = (name: keyof Values, label: string, type: string, autoComplete: string) => (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        {...register(name)}
      />
      {errors[name] && (
        <p id={`${name}-error`} className="text-sm text-destructive">
          {t(errors[name].message ?? "")}
        </p>
      )}
    </div>
  );

  return (
    // method="post" keeps the password out of the URL if the form is submitted before scripts load.
    <form method="post" onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
      {field("identifier", t("Phone or email"), "text", "username")}
      {field("password", t("Password"), "password", "current-password")}
      {errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {t(errors.root.message ?? "")}
        </p>
      )}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? t("Signing in…") : t("Sign in")}
      </Button>
    </form>
  );
}
