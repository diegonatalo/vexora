"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { RemovalNotice, useItemRemoval } from "@/components/editor/item-removal";
import { SortableItem, SortableList } from "@/components/editor/sortable";
import {
  AddItem,
  MonthYearField,
  CardItem,
  VisibilityToggle,
  SectionHeader,
} from "@/components/editor/form-fields";
import {
  CheckboxField,
  TextAreaField,
  TextField,
} from "@/components/ui/fields";
import { Icon } from "@/components/ui/icons";
import { createEmptyExperience, LIMITS, type Profile } from "@/lib/schema";

const LIMIT = LIMITS.charactersPerBullet;

export const ExperienceSection = () => {
  const {
    control,
    getValues,
    formState: { errors },
  } = useFormContext<Profile>();
  const { fields, append, remove, move, insert } = useFieldArray({
    control,
    name: "experiences",
  });
  // Guarda o id de cada experiência (não a posição): as abertas acompanham a
  // reordenação. Usa o id do próprio dado, e não o `field.id` do
  // useFieldArray, que é gerado à parte e não bate com o da experiência nova.
  // Pode haver várias abertas; cada uma tem "Recolher".
  const [opened, setOpened] = useState<Set<string>>(
    () => new Set((getValues("experiences") ?? []).slice(0, 1).map((e) => e.id)),
  );
  const toggle = (id: string, open: boolean) =>
    setOpened((current) => {
      const fresh = new Set(current);
      if (open) fresh.add(id);
      else fresh.delete(id);
      return fresh;
    });
  const { listRef, addRef, notice, removeItem, clear } = useItemRemoval();

  /**
   * Recolher e reabrir trocam o card pelo botão (e vice-versa): o foco segue para o
   * controle que ficou no lugar ("Experiência N" recolhida, ou "Recolher").
   */
  const setOpen = (id: string, open: boolean) => {
    flushSync(() => toggle(id, open));
    listRef.current
      ?.querySelector<HTMLElement>(`[data-item-id="${id}"] button[aria-expanded="${open}"]`)
      ?.focus();
  };

  const removeAt = (i: number, id: string) => {
    const value = structuredClone(getValues(`experiences.${i}`));
    removeItem({
      index: i,
      message: `Experiência ${i + 1} removida.`,
      restoredMessage: `Experiência ${i + 1} restaurada.`,
      remove: () => {
        remove(i);
        toggle(id, false);
      },
      restore: () => {
        insert(i, value);
        toggle(id, true);
      },
    });
  };

  return (
    <>
      <SectionHeader
        title="Experiência"
        icon="briefcase"
        description={`Até ${LIMITS.bulletsPerExperience} tópicos por experiência. Use "Exibir no CV" para ocultar uma experiência sem apagá-la.`}
      />
      <div className="space-y-4">
        <SortableList
          ids={fields.map((f) => f.id)}
          label="experiência"
          onMove={move}
        >
          <div ref={listRef} className="space-y-4">
            {fields.map((field, i) => {
              const error = errors.experiences?.[i];
              const experienceId = getValues(`experiences.${i}.id`);
              return (
                <SortableItem
                  key={field.id}
                  id={field.id}
                  handleLabel={`Reordenar experiência ${i + 1}`}
                  disabled={fields.length < 2}
                >
                  {(handle) =>
                    opened.has(experienceId) ? (
                      <CardItem
                        title={`Experiência ${i + 1}`}
                        itemId={experienceId}
                        aside="Mais recente primeiro"
                        removeLabel={`Remover experiência ${i + 1}`}
                        handle={handle}
                        visible={
                          <VisibilityToggle
                            name={`experiences.${i}.visible`}
                            item={`experiência ${i + 1}`}
                          />
                        }
                        onCollapse={() => setOpen(experienceId, false)}
                        collapseLabel={`Recolher experiência ${i + 1}`}
                        onRemove={() => removeAt(i, experienceId)}
                      >
                        <ExperienceFields index={i} />
                      </CardItem>
                    ) : (
                      <div data-item data-item-id={experienceId} className="flex flex-wrap items-center gap-3">
                        {handle}
                        <CollapsedExperience
                          index={i}
                          warning={
                            error?.start || error?.end
                              ? "Data fora do padrão"
                              : error
                                ? "Revise os campos"
                                : undefined
                          }
                          onOpen={() => setOpen(experienceId, true)}
                        />
                        <VisibilityToggle
                          name={`experiences.${i}.visible`}
                          item={`experiência ${i + 1}`}
                        />
                      </div>
                    )
                  }
                </SortableItem>
              );
            })}
          </div>
        </SortableList>
        <RemovalNotice notice={notice} />
        <AddItem
          ref={addRef}
          addText="Adicionar experiência"
          onAdd={() => {
            clear();
            const newValue = createEmptyExperience();
            append(newValue);
            toggle(newValue.id, true);
          }}
        />
      </div>
    </>
  );
};

const CollapsedExperience = ({
  index,
  warning,
  onOpen,
}: {
  index: number;
  warning?: string;
  onOpen: () => void;
}) => {
  const { control } = useFormContext<Profile>();
  const [jobTitle, company] = useWatch({
    control,
    name: [`experiences.${index}.jobTitle`, `experiences.${index}.company`],
  });
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-expanded={false}
      className="border-line bg-surface hover:bg-sunken rounded-card flex min-h-16 min-w-0 flex-1 items-center justify-between gap-3 border px-4 py-3 text-left transition duration-150"
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className="border-line bg-sunken text-ink-2 grid size-7 shrink-0 place-items-center rounded-full border font-mono text-xs">
          {index + 1}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">
            Experiência {index + 1}
          </span>
          <span className="text-muted block truncate text-sm">
            {jobTitle || "[Cargo]"} · {company || "[Empresa]"}
          </span>
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-3">
        {warning && (
          <span className="bg-warn-bg text-warn-ink inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium">
            <Icon name="alert" size={16} className="text-warn-icon" />
            {warning}
          </span>
        )}
        <Icon name="chevron-down" className="text-muted" />
      </span>
    </button>
  );
};

const ExperienceFields = ({ index }: { index: number }) => {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<Profile>();
  const error = errors.experiences?.[index];
  const current = useWatch({ control, name: `experiences.${index}.current` });
  const bullets = useWatch({ control, name: `experiences.${index}.bullets` });
  const base = `experiences.${index}` as const;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Cargo"
          placeholder="[Cargo]"
          error={error?.jobTitle?.message}
          {...register(`${base}.jobTitle`)}
        />
        <TextField
          label="Empresa"
          placeholder="[Empresa]"
          error={error?.company?.message}
          {...register(`${base}.company`)}
        />
      </div>
      <TextField
        label="Cidade e UF (opcional)"
        placeholder="[Cidade/UF]"
        error={error?.cityState?.message}
        {...register(`${base}.cityState`)}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <MonthYearField name={`${base}.start`} label="Início" />
        <MonthYearField name={`${base}.end`} label="Fim" disabled={current} />
      </div>
      <CheckboxField
        label="Trabalho aqui atualmente"
        {...register(`${base}.current`)}
      />
      <div>
        <h4 className="mb-2 font-medium">Tópicos</h4>
        <div className="space-y-4">
          {Array.from({ length: LIMITS.bulletsPerExperience }, (_, j) => {
            const size = bullets?.[j]?.length ?? 0;
            return (
              <TextAreaField
                key={j}
                label={`Tópico ${j + 1} · ${size}/${LIMIT}`}
                rows={2}
                placeholder={
                  j === 2
                    ? "Comece com um verbo de ação: desenvolvi, reduzi, liderei…"
                    : "[Verbo de ação] + [o que você fez] + [resultado ou métrica]"
                }
                error={error?.bullets?.[j]?.message}
                {...register(`${base}.bullets.${j}`)}
              />
            );
          })}
        </div>
      </div>
    </>
  );
};
