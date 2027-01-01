"use client";

import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import {
  AddItem,
  LimitedField,
  ListField,
  MonthYearField,
  CardItem,
  CurrentField,
  VisibilityToggle,
  SectionHeader,
} from "@/components/editor/form-fields";
import { RemovalNotice, useItemRemoval } from "@/components/editor/item-removal";
import { SortableItem, SortableList } from "@/components/editor/sortable";
import { BUTTON } from "@/components/ui/styles";
import { TextField } from "@/components/ui/fields";
import { newId, TEXT_LIMITS, type Profile } from "@/lib/schema";

export const EducationSection = () => {
  const { control, getValues, trigger } = useFormContext<Profile>();
  const { fields, append, remove, move, insert } = useFieldArray({
    control,
    name: "educations",
  });
  const { listRef, addRef, notice, removeItem, clear } = useItemRemoval();
  const removeAt = (i: number) => {
    const value = structuredClone(getValues(`educations.${i}`));
    removeItem({
      index: i,
      message: `Formação ${i + 1} removida.`,
      restoredMessage: `Formação ${i + 1} restaurada.`,
      remove: () => remove(i),
      restore: () => {
        insert(i, value);
        void trigger(`educations.${i}`);
      },
    });
  };
  return (
    <>
      <SectionHeader
        title="Formação"
        icon="graduation"
        description="Graduação, técnico ou curso relevante, do mais recente para o mais antigo."
      />
      <div className="space-y-4">
        <SortableList
          ids={fields.map((f) => f.id)}
          label="formação"
          onMove={move}
        >
          <div ref={listRef} className="space-y-4">
            {fields.map((field, i) => (
              <SortableItem
                key={field.id}
                id={field.id}
                handleLabel={`Reordenar formação ${i + 1}`}
                disabled={fields.length < 2}
              >
                {(handle, moves) => (
                  <CardItem
                    title={`Formação ${i + 1}`}
                    removeLabel={`Remover formação ${i + 1}`}
                    onRemove={() => removeAt(i)}
                    handle={handle}
                    moves={moves}
                    visible={
                      <VisibilityToggle
                        name={`educations.${i}.visible`}
                        item={`formação ${i + 1}`}
                      />
                    }
                  >
                    <EducationFields index={i} />
                  </CardItem>
                )}
              </SortableItem>
            ))}
          </div>
        </SortableList>
        <RemovalNotice notice={notice} />
        <AddItem
          ref={addRef}
          addText="Adicionar formação"
          onAdd={() => {
            clear();
            append({
              id: newId(),
              course: "",
              institution: "",
              start: "",
              end: "",
              current: false,
              visible: true,
            });
          }}
        />
      </div>
    </>
  );
};

const EducationFields = ({ index }: { index: number }) => {
  const { control } = useFormContext<Profile>();
  const base = `educations.${index}` as const;
  const current = useWatch({ control, name: `${base}.current` });
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <LimitedField
          label="Curso"
          placeholder="[Curso]"
          name={`${base}.course`}
          limit={TEXT_LIMITS.course}
        />
        <LimitedField
          label="Instituição"
          placeholder="[Instituição]"
          name={`${base}.institution`}
          limit={TEXT_LIMITS.institution}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <MonthYearField name={`${base}.start`} label="Início" revalidates={`${base}.end`} />
        <MonthYearField name={`${base}.end`} label="Fim" disabled={current} />
      </div>
      <CurrentField base={base} label="Ainda cursando" />
    </>
  );
};

export const CertificationsSection = () => {
  const { control, getValues, trigger } = useFormContext<Profile>();
  const { fields, append, remove, move, insert } = useFieldArray({
    control,
    name: "certifications",
  });
  const { listRef, addRef, notice, removeItem, clear } = useItemRemoval();
  const removeAt = (i: number) => {
    const value = structuredClone(getValues(`certifications.${i}`));
    removeItem({
      index: i,
      message: `Certificação ${i + 1} removida.`,
      restoredMessage: `Certificação ${i + 1} restaurada.`,
      remove: () => remove(i),
      restore: () => {
        insert(i, value);
        void trigger(`certifications.${i}`);
      },
    });
  };
  return (
    <>
      <SectionHeader
        title="Certificações"
        icon="award"
        description="Só as que reforçam a vaga. Use “Exibir no CV” para ocultar uma sem apagá-la."
      />
      <div className="space-y-4">
        <SortableList
          ids={fields.map((f) => f.id)}
          label="certificação"
          onMove={move}
        >
          <div ref={listRef} className="space-y-4">
            {fields.map((field, i) => (
              <SortableItem
                key={field.id}
                id={field.id}
                handleLabel={`Reordenar certificação ${i + 1}`}
                disabled={fields.length < 2}
              >
                {(handle, moves) => (
                  <CardItem
                    title={`Certificação ${i + 1}`}
                    removeLabel={`Remover certificação ${i + 1}`}
                    onRemove={() => removeAt(i)}
                    handle={handle}
                    moves={moves}
                    visible={
                      <VisibilityToggle
                        name={`certifications.${i}.visible`}
                        item={`certificação ${i + 1}`}
                      />
                    }
                  >
                    <CertificationFields index={i} />
                  </CardItem>
                )}
              </SortableItem>
            ))}
          </div>
        </SortableList>
        <RemovalNotice notice={notice} />
        <AddItem
          ref={addRef}
          addText="Adicionar certificação"
          onAdd={() => {
            clear();
            append({
              id: newId(),
              name: "",
              institution: "",
              year: "",
              visible: true,
            });
          }}
        />
      </div>
    </>
  );
};

const CertificationFields = ({ index }: { index: number }) => {
  const {
    register,
    formState: { errors },
  } = useFormContext<Profile>();
  const error = errors.certifications?.[index];
  const base = `certifications.${index}` as const;
  return (
    <>
      <LimitedField
        label="Nome da certificação"
        placeholder="[Nome da certificação]"
        name={`${base}.name`}
        limit={TEXT_LIMITS.certification}
      />
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <LimitedField
          label="Instituição"
          placeholder="[Instituição]"
          name={`${base}.institution`}
          limit={TEXT_LIMITS.institution}
        />
        <TextField
          label="Ano"
          inputMode="numeric"
          maxLength={4}
          placeholder="AAAA"
          error={error?.year?.message}
          {...register(`${base}.year`)}
        />
      </div>
    </>
  );
};

const GROUP_SUGGESTIONS = [
  "Competências",
  "Ferramentas",
  "Técnicas",
  "Comportamentais",
  "Sistemas",
] as const;

export const SkillsSection = () => {
  const { control, getValues } = useFormContext<Profile>();
  const { fields, append, remove, move, insert } = useFieldArray({
    control,
    name: "skills",
  });
  const {
    fields: languages,
    append: addLanguage,
    remove: removeLanguage,
    insert: insertLanguage,
  } = useFieldArray({ control, name: "languages" });
  const {
    listRef: skillListRef,
    addRef: skillAddRef,
    notice: skillNotice,
    removeItem: removeSkill,
    clear: clearSkillNotice,
  } = useItemRemoval();
  const {
    listRef: languageListRef,
    addRef: languageAddRef,
    notice: languageNotice,
    removeItem: removeLanguageItem,
    clear: clearLanguageNotice,
  } = useItemRemoval();
  const removeSkillAt = (i: number) => {
    const value = structuredClone(getValues(`skills.${i}`));
    removeSkill({
      index: i,
      message: `Grupo de habilidades ${i + 1} removido.`,
      restoredMessage: `Grupo de habilidades ${i + 1} restaurado.`,
      remove: () => remove(i),
      restore: () => insert(i, value),
    });
  };
  const removeLanguageAt = (i: number) => {
    const value = structuredClone(getValues(`languages.${i}`));
    removeLanguageItem({
      index: i,
      message: `Idioma ${i + 1} removido.`,
      restoredMessage: `Idioma ${i + 1} restaurado.`,
      remove: () => removeLanguage(i),
      restore: () => insertLanguage(i, value),
    });
  };
  return (
    <>
      <SectionHeader
        title="Habilidades"
        icon="sparkles"
        description="Agrupe do seu jeito: dê um nome ao grupo e liste os itens separados por vírgula. Vale para qualquer área."
      />
      <div className="space-y-4">
        <SortableList
          ids={fields.map((f) => f.id)}
          label="grupo de habilidades"
          onMove={move}
        >
          <div ref={skillListRef} className="space-y-4">
            {fields.map((field, i) => (
              <SortableItem
                key={field.id}
                id={field.id}
                handleLabel={`Reordenar grupo de habilidades ${i + 1}`}
                disabled={fields.length < 2}
              >
                {(handle, moves) => (
                  <CardItem
                    title={`Grupo ${i + 1}`}
                    removeLabel={`Remover grupo de habilidades ${i + 1}`}
                    onRemove={() => removeSkillAt(i)}
                    handle={handle}
                    moves={moves}
                    visible={
                      <VisibilityToggle
                        name={`skills.${i}.visible`}
                        item={`grupo de habilidades ${i + 1}`}
                      />
                    }
                  >
                    <LimitedField
                      label="Nome do grupo"
                      placeholder="[Ex.: Técnicas, Ferramentas, Atendimento]"
                      name={`skills.${i}.title`}
                      limit={TEXT_LIMITS.skillGroup}
                    />
                    <ListField
                      name={`skills.${i}.items`}
                      label="Habilidades"
                      hint="Separe por vírgula. Ex.: Excel, Atendimento ao cliente, Liderança de equipe"
                    />
                  </CardItem>
                )}
              </SortableItem>
            ))}
          </div>
        </SortableList>
        {fields.length === 0 && (
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Sugestões de grupos"
          >
            <span className="text-muted text-sm">Comece por um grupo:</span>
            {GROUP_SUGGESTIONS.map((name) => (
              <button
                key={name}
                type="button"
                className={`${BUTTON.secondary} min-h-11 rounded-full px-4 text-sm`}
                onClick={() => {
                  clearSkillNotice();
                  append({ title: name, items: [], visible: true });
                }}
              >
                {name}
              </button>
            ))}
          </div>
        )}
        <RemovalNotice notice={skillNotice} />
        <AddItem
          ref={skillAddRef}
          addText="Adicionar grupo de habilidades"
          onAdd={() => {
            clearSkillNotice();
            append({ title: "", items: [], visible: true });
          }}
        />
      </div>

      <h3 className="font-display mt-8 mb-3 text-xl font-semibold">Idiomas</h3>
      <div ref={languageListRef} className="space-y-4">
        {languages.map((field, i) => (
          <CardItem
            key={field.id}
            title={`Idioma ${i + 1}`}
            removeLabel={`Remover idioma ${i + 1}`}
            onRemove={() => removeLanguageAt(i)}
            visible={
              <VisibilityToggle
                name={`languages.${i}.visible`}
                item={`idioma ${i + 1}`}
              />
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <LimitedField
                label="Idioma"
                placeholder="[Idioma]"
                name={`languages.${i}.language`}
                limit={TEXT_LIMITS.language}
              />
              <LimitedField
                label="Nível"
                placeholder="[nível]"
                name={`languages.${i}.level`}
                limit={TEXT_LIMITS.languageLevel}
              />
            </div>
          </CardItem>
        ))}
        <RemovalNotice notice={languageNotice} />
        <AddItem
          ref={languageAddRef}
          addText="Adicionar idioma"
          onAdd={() => {
            clearLanguageNotice();
            addLanguage({ language: "", level: "", visible: true });
          }}
        />
      </div>
    </>
  );
};
