"use client";

import { useActionState } from "react";
import { Button, Input, Select } from "@/components/ui";
import { t } from "@/lib/i18n/tr";
import { signIn, signUp, type AuthFormState } from "./actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signIn, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      {next && <input type="hidden" name="next" value={next} />}
      <Input name="email" type="email" label={t.auth.email} autoComplete="email" required />
      <Input
        name="password"
        type="password"
        label={t.auth.password}
        autoComplete="current-password"
        required
      />
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" loading={pending}>
        {t.auth.loginButton}
      </Button>
      <p className="text-xs text-muted">{t.auth.demoHint}</p>
    </form>
  );
}

export function SignupForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signUp, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      {next && <input type="hidden" name="next" value={next} />}
      <Input name="fullName" label={t.auth.fullName} autoComplete="name" required />
      <Input name="email" type="email" label={t.auth.email} autoComplete="email" required />
      <Input
        name="password"
        type="password"
        label={t.auth.password}
        autoComplete="new-password"
        minLength={8}
        required
      />
      <Select name="role" label={t.auth.role} defaultValue="student">
        <option value="student">{t.auth.roleStudent}</option>
        <option value="teacher">{t.auth.roleTeacher}</option>
      </Select>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" loading={pending}>
        {t.auth.signupButton}
      </Button>
    </form>
  );
}
