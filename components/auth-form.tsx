"use client";

import { useId, useState, useSyncExternalStore, type FormEvent, type ReactNode, type Ref } from "react";
import { Icon } from "@/components/ui/icons";
import { BUTTON } from "@/components/ui/styles";
import { useTypedBeforeLoad } from "@/hooks/use-typed-before-load";
import {
  PASSWORD_MIN,
  hasErrors,
  validateSignIn,
  validateSignUp,
  type FieldErrors,
  type SignUpInput,
} from "@/lib/auth-form";

export type AuthMode = "sign-in" | "sign-up";

type Props = {
  mode: AuthMode;
  /** Envia o formulário; resolve com a mensagem de erro, ou null quando deu certo. */
  onSubmit: (values: SignUpInput) => Promise<string | null>;
};

const COPY = {
  "sign-in": { submit: "Entrar", pending: "Entrando…" },
  "sign-up": { submit: "Criar conta", pending: "Criando conta…" },
} as const;

const noSubscribe = () => () => {};

export const AuthForm = ({ mode, onSubmit }: Props) => {
  const id = useId();
  const [values, setValues] = useState<SignUpInput>({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors<SignUpInput>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const signUp = mode === "sign-up";

  const change = (field: keyof SignUpInput) => (value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    // a mensagem some assim que a pessoa corrige o campo
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const found: FieldErrors<SignUpInput> = signUp ? validateSignUp(values) : validateSignIn(values);
    setErrors(found);
    setFormError(null);
    if (hasErrors(found)) {
      const first = (["name", "email", "password"] as const).find((f) => found[f]);
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    setPending(true);
    const message = await onSubmit({
      name: values.name.trim(),
      email: values.email.trim(),
      password: values.password,
    });
    // em caso de sucesso a tela navega; o botão fica em "Entrando…" até lá
    if (message) {
      setFormError(message);
      setPending(false);
    }
  };

  // `post` e o botão desligado até hidratar: antes do JavaScript carregar, o envio
  // nativo (GET por padrão) poria a senha na URL, no histórico e nos logs.
  return (
    <form method="post" noValidate onSubmit={submit} className="flex flex-col gap-5">
      {signUp && (
        <Field
          id={`${id}-name`}
          label="Nome"
          error={errors.name}
          input={{ type: "text", autoComplete: "name", value: values.name, onChange: change("name") }}
        />
      )}
      <Field
        id={`${id}-email`}
        label="E-mail"
        error={errors.email}
        input={{
          type: "email",
          autoComplete: "email",
          inputMode: "email",
          value: values.email,
          onChange: change("email"),
        }}
      />
      <Field
        id={`${id}-password`}
        label="Senha"
        hint={signUp ? `Pelo menos ${PASSWORD_MIN} caracteres.` : undefined}
        error={errors.password}
        input={{
          type: showPassword ? "text" : "password",
          autoComplete: signUp ? "new-password" : "current-password",
          value: values.password,
          onChange: change("password"),
        }}
        trailing={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
      />

      {formError && <FormError>{formError}</FormError>}

      {/* durante o envio, aria-disabled (não disabled): o foco fica no botão se der erro */}
      <button
        type="submit"
        disabled={!hydrated}
        aria-disabled={pending || undefined}
        className={`${BUTTON.primary} mt-1 min-h-12`}
      >
        {pending ? COPY[mode].pending : COPY[mode].submit}
      </button>
    </form>
  );
};

/** Erro de envio do formulário, lido pelo leitor de tela. */
export const FormError = ({ children, ref }: { children: ReactNode; ref?: Ref<HTMLParagraphElement> }) => (
  <p ref={ref} tabIndex={ref ? -1 : undefined} role="alert" className="text-warn-ink bg-warn-bg flex items-start gap-2 rounded-xl px-4 py-3 text-sm">
    <Icon name="alert" size={16} className="text-warn-icon mt-0.5 shrink-0" />
    <span>{children}</span>
  </p>
);

/** Botão de olho dentro do campo de senha. */
export const PasswordToggle = ({ shown, onToggle }: { shown: boolean; onToggle: () => void }) => (
  <button
    type="button"
    onClick={onToggle}
    aria-label={shown ? "Esconder senha" : "Mostrar senha"}
    aria-pressed={shown}
    className="text-muted hover:text-ink hover:bg-sunken grid size-11 shrink-0 place-items-center rounded-field"
  >
    <Icon name={shown ? "eye-off" : "eye"} size={20} />
  </button>
);

type FieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  input: {
    type: string;
    autoComplete: string;
    inputMode?: "email";
    value: string;
    onChange: (value: string) => void;
  };
  trailing?: ReactNode;
};

export const Field = ({ id, label, hint, error, input, trailing }: FieldProps) => {
  const inputRef = useTypedBeforeLoad(input.value, input.onChange);
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div
        className={`bg-surface focus-within:border-ink focus-within:ring-ink/10 flex min-h-12 items-center rounded-field border pr-0.5 transition duration-150 focus-within:ring-4 ${
          error ? "border-warn-icon ring-warn-icon/10 ring-4" : "border-field"
        }`}
      >
        <input
          ref={inputRef}
          id={id}
          name={id.split("-").pop()}
          type={input.type}
          autoComplete={input.autoComplete}
          inputMode={input.inputMode}
          value={input.value}
          onChange={(e) => input.onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className="text-ink min-w-0 flex-1 bg-transparent px-4 py-2 outline-none"
        />
        {trailing}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-muted mt-1.5 text-sm">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-warn-ink mt-1 flex items-start gap-1.5 text-sm">
          <Icon name="alert" size={16} className="text-warn-icon mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
};
