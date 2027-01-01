"use client";

import { use, useEffect, useRef } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { TextField } from "@/components/ui/fields";
import { LimitedField, limitNotice, SectionHeader } from "@/components/editor/form-fields";
import { FormLoadContext } from "@/components/editor/form-load";
import { changePhone, normalizeLink, type LinkKind } from "@/lib/mask";
import { TEXT_LIMITS, type Profile } from "@/lib/schema";

export const PersonalDataSection = () => {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<Profile>();
  return (
    <>
      <SectionHeader
        title="Dados pessoais"
        icon="user"
        description="Aparecem no topo do CV. E-mail e telefone são obrigatórios para o ATS."
      />
      <div className="space-y-4">
        <LimitedField
          label="Nome completo"
          autoComplete="name"
          placeholder="[Seu Nome Completo]"
          name="fullName"
          limit={TEXT_LIMITS.fullName}
        />
        <LimitedField
          label="Cargo desejado"
          placeholder="[Cargo desejado]"
          name="desiredJobTitle"
          limit={TEXT_LIMITS.desiredJobTitle}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LimitedField
            label="Cidade e UF"
            autoComplete="address-level2"
            placeholder="[Cidade, UF]"
            name="cityState"
            limit={TEXT_LIMITS.cityState}
          />
          <Controller
            control={control}
            name="phone"
            render={({ field }) => (
              <TextField
                label="Telefone"
                type="tel"
                autoComplete="tel"
                placeholder="[(00) 00000-0000]"
                notice={limitNotice(field.value, TEXT_LIMITS.phone)}
                error={errors.phone?.message}
                name={field.name}
                ref={field.ref}
                value={field.value}
                onBlur={field.onBlur}
                onChange={(e) =>
                  field.onChange(changePhone(field.value, e.target.value))
                }
              />
            )}
          />
        </div>
        <TextField
          label="E-mail"
          type="email"
          autoComplete="email"
          placeholder="[email@dominio.com]"
          error={errors.email?.message}
          {...register("email")}
        />
      </div>
    </>
  );
};

export const SummarySection = () => {
  const { control } = useFormContext<Profile>();
  const summary = useWatch({ control, name: "summary" });
  return (
    <>
      <SectionHeader
        title="Resumo"
        icon="file-text"
        description="De 2 a 3 linhas: quem você é, sua área, anos de experiência ou formação e as tecnologias que mais importam para a vaga."
      />
      <LimitedField
        label="Resumo profissional"
        rows={5}
        aside={`${summary.length}/${TEXT_LIMITS.summary}`}
        placeholder="[2 a 3 linhas: quem você é, sua área e o que mais importa para a vaga.]"
        hint="Não é preciso informar saúde, deficiência, religião ou outros dados sensíveis. Se informar, eles ficam salvos na sua conta, como o resto do currículo."
        name="summary"
        limit={TEXT_LIMITS.summary}
      />
    </>
  );
};

type LinkFieldProps = {
  kind: LinkKind;
  label: string;
  placeholder: string;
  hint?: string;
};

/**
 * Normaliza ao sair do campo, para não mexer no texto enquanto a pessoa digita. Só o que foi
 * digitado: passar pelo campo com Tab não pode contar como edição, que gravaria uma versão
 * nova e daria conflito em outra aba.
 */
const LinkField = ({
  kind,
  label,
  placeholder,
  hint,
}: LinkFieldProps) => {
  const {
    control,
    formState: { errors },
  } = useFormContext<Profile>();
  const typed = useRef(false);
  return (
    <Controller
      control={control}
      name={`links.${kind}`}
      render={({ field }) => (
        <TextField
          label={label}
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder={placeholder}
          hint={hint}
          error={errors.links?.[kind]?.message}
          name={field.name}
          ref={field.ref}
          value={field.value}
          onChange={(e) => {
            typed.current = true;
            field.onChange(e);
          }}
          onBlur={() => {
            const text = normalizeLink(kind, field.value);
            if (typed.current && text !== field.value) field.onChange(text);
            typed.current = false;
            field.onBlur();
          }}
        />
      )}
    />
  );
};

export const LinksSection = () => {
  const { trigger } = useFormContext<Profile>();
  const load = use(FormLoadContext);
  // um endereço salvo antes de o campo conferir o domínio mostra o erro ao abrir a seção
  useEffect(() => {
    void trigger("links");
  }, [trigger, load]);
  return (
    <>
      <SectionHeader
        title="Links e portfólio"
        icon="link"
        description="O LinkedIn é recomendado: muitos recrutadores o conferem. GitHub e portfólio são opcionais."
      />
      <div className="space-y-4">
        <LinkField
          kind="linkedin"
          label="LinkedIn"
          placeholder="seu-usuario"
          hint="Digite só o usuário (o que vem depois de linkedin.com/in/) ou cole o endereço."
        />
        <LinkField
          kind="github"
          label="GitHub"
          placeholder="seu-usuario"
          hint="Digite só o usuário ou cole o endereço."
        />
        <LinkField
          kind="portfolio"
          label="Portfólio"
          placeholder="seusite.dev"
          hint="O https:// é adicionado automaticamente."
        />
      </div>
    </>
  );
};
