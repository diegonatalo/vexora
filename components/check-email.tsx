"use client";

import { useState } from "react";
import { FormError } from "@/components/auth-form";
import { AuthHeading, AuthNotice, BackToSignIn, primaryButtonClass } from "@/components/auth-shell";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-form";
import { paths } from "@/lib/paths";

type Props = {
  email: string;
  /** `sign-up`: conta recém-criada. `unverified`: tentou entrar sem confirmar. */
  reason: "sign-up" | "unverified";
};

/** Depois do cadastro (ou de entrar sem confirmar): o link está no e-mail. */
export const CheckEmail = ({ email, reason }: Props) => {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  const resend = async () => {
    setState("sending");
    setError(null);
    try {
      const { error: failure } = await authClient.sendVerificationEmail({ email, callbackURL: paths.confirmEmail });
      if (!failure) return setState("sent");
      setError(authErrorMessage(failure));
    } catch {
      setError(authErrorMessage(null));
    }
    setState("idle");
  };

  return (
    <>
      <AuthHeading
        title="Confira seu e-mail"
        lead={
          <>
            {reason === "sign-up"
              ? "Enviamos um link de confirmação para "
              : "Sua conta ainda não foi confirmada. Enviamos um link novo para "}
            <strong className="text-ink font-semibold">{email}</strong>. Abra o e-mail e clique em &quot;Confirmar
            e-mail&quot; para entrar. O link vale por 24 horas.
          </>
        }
      />
      <div className="flex flex-col gap-5">
        <p className="text-muted text-sm">Não chegou? Veja a caixa de spam ou peça outro.</p>
        {state === "sent" && <AuthNotice>Enviamos outro link. Ele pode levar alguns minutos para chegar.</AuthNotice>}
        {error && <FormError>{error}</FormError>}
        <button type="button" onClick={resend} disabled={state === "sending"} className={primaryButtonClass}>
          {state === "sending" ? "Enviando…" : "Reenviar e-mail"}
        </button>
      </div>
      <BackToSignIn />
    </>
  );
};
