"use client";

import { useState, type ReactNode, type Ref } from "react";
import { Controller, useFormContext, type FieldPath } from "react-hook-form";
import { CheckboxField, TextAreaField, TextField } from "@/components/ui/fields";
import { Icon, type IconName } from "@/components/ui/icons";
import { BUTTON } from "@/components/ui/styles";
import { limitText, maskMonthYear } from "@/lib/mask";
import { DATE_MM_YYYY, type Profile } from "@/lib/schema";

/** Aviso de texto no limite; "" enquanto ainda cabe. */
export const limitNotice = (value: string, limit: number) =>
  value.length >= limit ? `Limite de ${limit} caracteres atingido: o que passar disso não entra.` : "";

/**
 * Campo de texto do perfil com o limite do schema (`TEXT_LIMITS`). O que passa não
 * entra no campo, e um aviso diz isso: a tela mostra só o que vai ser salvo.
 * Com `rows`, é um campo de várias linhas.
 */
export const LimitedField = ({
  name,
  limit,
  rows,
  ...texts
}: {
  name: FieldPath<Profile>;
  limit: number;
  rows?: number;
  label: string;
  placeholder?: string;
  hint?: string;
  aside?: string;
  autoComplete?: string;
}) => {
  const { control } = useFormContext<Profile>();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const value = (field.value as string | undefined) ?? "";
        const props = {
          ...texts,
          name: field.name,
          ref: field.ref,
          value,
          // no navegador, não deixa digitar nem colar além do limite
          maxLength: limit,
          onBlur: field.onBlur,
          // extensões e corretores trocam o texto sem respeitar o maxLength
          onChange: (e: { target: { value: string } }) =>
            field.onChange(limitText(e.target.value, limit)),
          notice: limitNotice(value, limit),
          error: fieldState.error?.message,
        };
        return rows ? <TextAreaField {...props} rows={rows} /> : <TextField {...props} />;
      }}
    />
  );
};

/**
 * Campo de data MM/AAAA com máscara, ligado ao formulário do perfil. `revalidates` é o campo
 * que depende deste: o erro do Fim aparece ou some quando o Início muda.
 */
export const MonthYearField = ({
  name,
  label,
  disabled,
  revalidates,
}: {
  name: FieldPath<Profile>;
  label: string;
  disabled?: boolean;
  revalidates?: FieldPath<Profile>;
}) => {
  const { control, trigger } = useFormContext<Profile>();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          label={label}
          placeholder="MM/AAAA"
          inputMode="numeric"
          autoComplete="off"
          maxLength={7}
          disabled={disabled}
          name={field.name}
          ref={field.ref}
          value={(field.value as string) ?? ""}
          onBlur={field.onBlur}
          onChange={(e) => {
            field.onChange(maskMonthYear(e.target.value));
            if (revalidates) void trigger(revalidates);
          }}
          error={fieldState.error?.message}
        />
      )}
    />
  );
};

/**
 * "Trabalho aqui atualmente" e "Ainda cursando". Marcar desliga o campo Fim: uma data pela
 * metade nele sai, porque o aviso para corrigi-la não teria como ser atendido. O erro do Fim é
 * revisto nos dois sentidos: some ao marcar e volta ao desmarcar, se a data continua errada.
 */
export const CurrentField = ({
  base,
  label,
}: {
  base: `experiences.${number}` | `educations.${number}`;
  label: string;
}) => {
  const { register, getValues, setValue, trigger } = useFormContext<Profile>();
  const reviewEnd = (event: { target: { checked: boolean } }) => {
    if (event.target.checked && !DATE_MM_YYYY.test(getValues(`${base}.end`)))
      setValue(`${base}.end`, "", { shouldDirty: true });
    void trigger(`${base}.end`);
  };
  return <CheckboxField label={label} {...register(`${base}.current`, { onChange: reviewEnd })} />;
};

/** Lista separada por vírgulas (itens de um grupo de habilidades) <-> array. */
export const ListField = ({
  name,
  label,
  hint,
}: {
  name: `skills.${number}.items`;
  label: string;
  hint?: string;
}) => {
  const { control } = useFormContext<Profile>();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <ListFieldInner
          label={label}
          hint={hint}
          initial={field.value}
          onChange={field.onChange}
        />
      )}
    />
  );
};

// Mantém o texto digitado localmente: dividir por vírgula a cada tecla
// engoliria a vírgula e o espaço que a pessoa acabou de digitar.
const ListFieldInner = ({
  label,
  hint,
  initial,
  onChange,
}: {
  label: string;
  hint?: string;
  initial: string[];
  onChange: (v: string[]) => void;
}) => {
  const [text, setText] = useState(initial.join(", "));
  return (
    <TextField
      label={label}
      hint={hint}
      value={text}
      autoComplete="off"
      onChange={(e) => {
        setText(e.target.value);
        onChange(
          e.target.value
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        );
      }}
    />
  );
};

/** Título da seção. `icon` fica no tipo por compatibilidade: o visual novo não usa ícone aqui. */
export const SectionHeader = ({
  title,
  description,
}: {
  title: string;
  description?: ReactNode;
  icon?: IconName;
}) => {
  return (
    <header className="animate-enter mb-7">
      <h1
        id="section-title"
        tabIndex={-1}
        className="text-[26px] font-semibold tracking-[-0.03em] outline-none sm:text-3xl"
      >
        {title}
      </h1>
      {description && (
        <p className="text-ink-2 mt-2 max-w-prose text-[15px] leading-relaxed">{description}</p>
      )}
    </header>
  );
};

export const CardItem = ({
  title,
  aside,
  onRemove,
  removeLabel,
  handle,
  moves,
  visible,
  onCollapse,
  collapseLabel,
  itemId,
  children,
}: {
  title: string;
  aside?: ReactNode;
  onRemove?: () => void;
  removeLabel: string;
  /** Alça de arrastar (ver sortable.tsx). */
  handle?: ReactNode;
  /** Botões Subir e Descer (ver sortable.tsx). */
  moves?: ReactNode;
  /** Interruptor "Exibir no CV" (ver VisibilityToggle). */
  visible?: ReactNode;
  /** Mostra o botão "Recolher" (card que pode ser recolhido). */
  onCollapse?: () => void;
  collapseLabel?: string;
  /** Id do item, para achar o card dele e levar o foco até ele (ver item-removal.tsx). */
  itemId?: string;
  children: ReactNode;
}) => {
  const number = title.match(/\d+$/)?.[0];
  return (
    <fieldset data-item data-item-id={itemId} className="border-line-strong bg-surface rounded-card border p-4 sm:p-5">
      <legend className="sr-only">{title}</legend>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-3">
          {handle}
          <h3
            className="flex items-center gap-2.5 text-[15px] font-semibold"
            aria-hidden="true"
          >
            {number && (
              <span className="border-line bg-sunken text-ink-2 grid size-7 place-items-center rounded-full border font-mono text-xs">
                {number}
              </span>
            )}
            {title.replace(/\s*\d+$/, "")}
          </h3>
          {aside && (
            <span className="border-line-strong text-muted hidden rounded-full border px-2.5 py-0.5 text-xs font-medium sm:inline">
              {aside}
            </span>
          )}
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {moves}
          {visible}
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              aria-expanded={true}
              aria-label={collapseLabel}
              title="Recolher"
              className={BUTTON.icon}
            >
              <Icon name="chevron-up" size={18} />
            </button>
          )}
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label={removeLabel}
              title="Remover"
              className={`${BUTTON.icon} hover:border-warn-icon hover:bg-warn-bg hover:text-warn-ink`}
            >
              <Icon name="trash" size={18} />
            </button>
          )}
        </div>
      </div>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
};

export const AddItem = ({
  addText,
  onAdd,
  ref,
}: {
  addText: string;
  onAdd: () => void;
  ref?: Ref<HTMLButtonElement>;
}) => {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onAdd}
      className="border-line-strong text-ink-2 hover:bg-sunken hover:text-ink rounded-card flex min-h-12 w-full items-center justify-center gap-2 border border-dashed font-medium transition duration-150"
    >
      <Icon name="plus" size={18} />
      {addText}
    </button>
  );
};

/**
 * "Exibir no CV": liga e desliga um item sem apagá-lo. Item sem a marca
 * (dados antigos) conta como exibido. Visualmente é um interruptor.
 */
export const VisibilityToggle = ({
  name,
  item,
}: {
  name: FieldPath<Profile>;
  /**
   * Qual item, ex.: "certificação 2". O nome acessível começa pelo texto visível
   * ("Exibir no CV — certificação 2"), para quem usa comando de voz (WCAG 2.5.3).
   */
  item: string;
}) => {
  const { control } = useFormContext<Profile>();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <label className="text-muted inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium select-none">
          <span className="relative inline-flex h-6 w-11 shrink-0">
            <input
              type="checkbox"
              className="peer sr-only"
              aria-label={`Exibir no CV — ${item}`}
              checked={field.value !== false}
              onChange={(e) => field.onChange(e.target.checked)}
              onBlur={field.onBlur}
              ref={field.ref}
            />
            {/* desligado, o trilho tem 3:1 ou mais contra o cartão (WCAG 1.4.11) */}
            <span className="bg-field peer-checked:bg-ink peer-focus-visible:outline-ink absolute inset-0 rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2" />
            <span className="bg-surface absolute top-1 left-1 size-4 rounded-full shadow-sm transition-transform peer-checked:translate-x-5" />
          </span>
          {/* no celular um texto curto, para o interruptor nunca ficar sem rótulo visível */}
          <span aria-hidden="true">
            <span className="sm:hidden">No CV</span>
            <span className="max-sm:hidden">Exibir no CV</span>
          </span>
        </label>
      )}
    />
  );
};
