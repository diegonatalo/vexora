"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type Announcements,
  type ScreenReaderInstructions,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Icon } from "@/components/ui/icons";
import { BUTTON } from "@/components/ui/styles";

const INSTRUCTIONS: ScreenReaderInstructions = {
  draggable:
    "Para reordenar, aperte espaço, use as setas para cima e para baixo e aperte espaço de novo para soltar. Esc cancela.",
};

type Moves = { label: string; count: number; moveBy: (id: string, by: -1 | 1) => void };
const MovesContext = createContext<Moves | null>(null);

/** `ids` na ordem atual; `onMover(de, para)` recebe os índices. */
export const SortableList = ({
  ids,
  label,
  onMove,
  children,
}: {
  ids: string[];
  /** Ex.: "experiência": usado nos avisos para leitores de tela. */
  label: string;
  onMove: (from: number, to: number) => void;
  children: ReactNode;
}) => {
  const sensors = useSensors(
    // Distância mínima: um clique no botão não vira arrasto.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const pos = (id: string | number) => ids.indexOf(String(id)) + 1;
  const warnings: Announcements = {
    onDragStart: ({ active }) =>
      `Pegou ${label} ${pos(active.id)} de ${ids.length}.`,
    onDragOver: ({ over }) =>
      over ? `Agora na posição ${pos(over.id)}.` : undefined,
    onDragEnd: ({ over }) =>
      over ? `Soltou na posição ${pos(over.id)}.` : undefined,
    onDragCancel: () => "Reordenação cancelada.",
  };

  /** A última posição trocada pelos botões, para o leitor de tela (arrastar tem os próprios avisos). */
  const [moved, setMoved] = useState("");

  const moveBy = (id: string, by: -1 | 1) => {
    const from = ids.indexOf(id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= ids.length) return;
    // já na tela quando o foco voltar ao botão, que muda de lugar junto com o item
    flushSync(() => {
      onMove(from, to);
      setMoved(`${label.charAt(0).toUpperCase()}${label.slice(1)} ${from + 1} foi para a posição ${to + 1} de ${ids.length}.`);
    });
  };

  function onDrop({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from >= 0 && to >= 0) onMove(from, to);
  }

  return (
    <DndContext
      id={`ordem-${label}`}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDrop}
      accessibility={{
        announcements: warnings,
        screenReaderInstructions: INSTRUCTIONS,
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <MovesContext value={{ label, count: ids.length, moveBy }}>{children}</MovesContext>
      </SortableContext>
      <p role="status" className="sr-only">
        {moved}
      </p>
    </DndContext>
  );
};

/** Alça de arrastar (também por teclado). */
export type Handle = ReactNode;

/** Subir e Descer: reordenar com um clique ou toque, sem arrastar (WCAG 2.5.7). */
const MoveButtons = ({ id, index }: { id: string; index: number }) => {
  const moves = useContext(MovesContext);
  const upRef = useRef<HTMLButtonElement>(null);
  const downRef = useRef<HTMLButtonElement>(null);
  if (!moves) return null;
  const button = (by: -1 | 1) => {
    const ref = by < 0 ? upRef : downRef;
    const name = by < 0 ? "Subir" : "Descer";
    return (
      <button
        ref={ref}
        type="button"
        aria-label={`${name} ${moves.label} ${index + 1}`}
        title={name}
        // no fim da lista continua com o foco: aria-disabled, não disabled
        aria-disabled={by < 0 ? index === 0 : index === moves.count - 1}
        className={`${BUTTON.icon} aria-disabled:cursor-not-allowed aria-disabled:opacity-40`}
        onClick={() => {
          moves.moveBy(id, by);
          ref.current?.focus();
        }}
      >
        <Icon name={by < 0 ? "arrow-up" : "arrow-down"} size={18} />
      </button>
    );
  };
  return (
    <span className="flex gap-2">
      {button(-1)}
      {button(1)}
    </span>
  );
};

export const SortableItem = ({
  id,
  handleLabel,
  disabled,
  children,
}: {
  id: string;
  handleLabel: string;
  /** Com um único item não há o que reordenar. */
  disabled?: boolean;
  /** `moves`: os botões Subir e Descer. */
  children: (handle: Handle, moves: ReactNode) => ReactNode;
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
    index,
  } = useSortable({ id, disabled });

  const handle = disabled ? null : (
    <button
      type="button"
      ref={setActivatorNodeRef}
      aria-label={handleLabel}
      className="text-muted hover:bg-sunken hover:text-ink inline-flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg transition-colors active:cursor-grabbing"
      {...attributes}
      {...listeners}
    >
      <Icon name="grip" size={20} />
    </button>
  );

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? "relative z-10 opacity-80 shadow-lg" : undefined}
    >
      {children(handle, disabled ? null : <MoveButtons id={id} index={index} />)}
    </div>
  );
};
