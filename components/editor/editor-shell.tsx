"use client";

import { BrandLink } from "@/components/landing/brand-link";
import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type Ref,
} from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AtsCard } from "@/components/editor/ats-card";
import { FormLoadContext } from "@/components/editor/form-load";
import { PageSpace } from "@/components/editor/page-space";
import { SectionNav } from "@/components/editor/section-nav";
import {
  PersonalDataSection,
  LinksSection,
  SummarySection,
} from "@/components/editor/sections/simple-sections";
import { ExperienceSection } from "@/components/editor/sections/experience-section";
import {
  CertificationsSection,
  EducationSection,
  SkillsSection,
} from "@/components/editor/sections/list-sections";
import { useAnalysis } from "@/hooks/use-analysis";
import { useHeaderHeight } from "@/hooks/use-header-height";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { BUTTON, CARD } from "@/components/ui/styles";
import { Icon } from "@/components/ui/icons";
import { runChecks } from "@/lib/ats/checks";
import { suggestTrim } from "@/lib/ats/trim";
import { fileName } from "@/lib/pdf/generate";
import { preparePdf } from "@/lib/pdf/prepare";
import { editorSchema } from "@/lib/editor-schema";
import type { AppData, Profile } from "@/lib/schema";
import { onlyVisible } from "@/lib/visibility";
import { SECTIONS, sectionStatuses, type SectionId } from "@/lib/sections";
import type { Conflict, SaveState } from "@/hooks/use-profile-save";
import { paths } from "@/lib/paths";

// pdfjs e react-pdf só no navegador, e fora do bundle inicial.
const PdfPreview = dynamic(() => import("@/components/preview/pdf-preview").then((m) => m.PdfPreview), {
  ssr: false,
  loading: () => (
    <p className="text-muted py-10 text-center text-sm" role="status">
      Gerando pré-visualização…
    </p>
  ),
});

const STATE_TEXT: Record<SaveState | "loading", string> = {
  loading: "Carregando…",
  saving: "Salvando…",
  saved: "Salvo na sua conta",
  error: "Não foi possível salvar",
  conflict: "Não salvo",
  unauthorized: "Sessão expirada",
  account_changed: "Outra conta entrou",
  invalid: "Não foi possível salvar",
  busy: "Não foi possível salvar",
};

/** Um ícone por estado: em telas pequenas o texto some, e a cor não pode ser o único sinal. */
const stateIcon = (state: SaveState | "loading", partial: boolean) => {
  if (state === "saving" || state === "loading") return <Icon name="clock" size={15} className="animate-pulse" />;
  if (state === "saved" && !partial) return <Icon name="check" size={15} strokeWidth={3} className="text-ok" />;
  return <Icon name="alert" size={15} className="text-warn-icon" />;
};

/** "Salvo, menos: …", com no máximo três campos pelo nome. */
const partialSaveText = (discarded: string[]) => {
  if (discarded.length === 0) return "";
  const more = discarded.length - 3;
  const fields = discarded.slice(0, 3).join(", ") + (more > 0 ? ` e mais ${more}` : "");
  return `Salvo, menos: ${fields}. ${discarded.length === 1 ? "Corrija o campo para guardá-lo." : "Corrija os campos para guardá-los."}`;
};

/** Aviso dentro do cabeçalho fixo, com as saídas ao lado. */
const HeaderNotice = ({
  text,
  role = "alert",
  ref,
  children,
}: {
  text: string;
  role?: "alert" | "status";
  /** Para levar o foco ao aviso. */
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
}) => (
  <div
    ref={ref}
    tabIndex={ref ? -1 : undefined}
    role={role}
    className="text-warn-ink bg-warn-bg border-warn-line rounded-field flex basis-full flex-wrap items-center justify-end gap-x-3 gap-y-2 border px-3 py-2 text-sm"
  >
    <span className="flex items-center gap-1.5">
      <Icon name="alert" size={16} className="text-warn-icon shrink-0" />
      {text}
    </span>
    {children}
  </div>
);

const SECTION_COMPONENT: Record<SectionId, () => React.JSX.Element> = {
  personal: PersonalDataSection,
  summary: SummarySection,
  experience: ExperienceSection,
  education: EducationSection,
  certifications: CertificationsSection,
  skills: SkillsSection,
  links: LinksSection,
};

type Props = {
  initialData: AppData;
  state: SaveState;
  /** Campos inválidos que o servidor não guardou no último salvamento. */
  discarded?: string[];
  onChange: (data: AppData) => void;
  /** Recarrega a página (outra conta entrou neste navegador). */
  onReload?: () => void;
  /** Tenta salvar já (falha de rede, ou depois de entrar de novo). */
  onRetry?: () => void;
  /** O que está salvo, quando outra aba ou aparelho salvou antes desta. */
  conflict?: Conflict | null;
  /** Conflito: usa o salvo (devolve o perfil para o formulário mostrar). */
  onAcceptSaved?: () => Profile | null;
  /** Conflito: grava o desta aba por cima do salvo. */
  onKeepMine?: () => void;
  /** Outra aba ou aparelho salvou depois do que esta tela mostra (visto ao voltar a ela). */
  outdated?: boolean;
  /** Troca o que a tela mostra pelo que está salvo (devolve o perfil para o formulário). */
  onLoadSaved?: () => Profile | null;
  /** Abaixo do formulário (a conta, com sair e excluir). */
  footer?: React.ReactNode;
};

export const EditorShell = ({
  initialData,
  state,
  discarded = [],
  onChange,
  onReload = () => window.location.reload(),
  onRetry = () => {},
  conflict = null,
  onAcceptSaved = () => null,
  onKeepMine = () => {},
  outdated = false,
  onLoadSaved = () => null,
  footer,
}: Props) => {
  const form = useForm<Profile>({
    resolver: zodResolver(editorSchema),
    defaultValues: initialData.profile,
    mode: "onTouched",
  });
  const previewTitleId = useId();
  const downloadReasonId = useId();
  const [active, setActive] = useState<SectionId>("personal");
  // Em telas estreitas só um painel aparece por vez (editar ou pré-visualizar).
  const [panel, setPanel] = useState<"edit" | "preview">("edit");
  const firstRender = useRef(true);
  // Todo rascunho é salvo, mesmo com campos inválidos (ver sanitizar.ts). Até o
  // formulário começar a avisar as mudanças, o que se digita não seria salvo: o
  // topo diz "Carregando…" (e os testes esperam por ele).
  const listeningRef = useRef(false);
  // Trocar o formulário pelo que já está salvo não é uma edição: sem isso, o `reset`
  // avisaria a mudança e o mesmo conteúdo seria gravado de novo com versão nova,
  // deixando a outra aba atrasada (e o aviso voltaria nela).
  const loadingSavedRef = useRef(false);
  const subscribeForm = useCallback(
    (notify: () => void) => {
      const unsubscribe = form.subscribe({
        formState: { values: true },
        callback: ({ values }) => {
          if (!loadingSavedRef.current) onChange({ profile: values });
        },
      });
      listeningRef.current = true;
      notify();
      return () => {
        listeningRef.current = false;
        unsubscribe();
      };
    },
    [form, onChange],
  );
  const [loads, setLoads] = useState(0);
  const showSaved = (profile: Profile | null) => {
    if (!profile) return;
    loadingSavedRef.current = true;
    try {
      form.reset(profile);
    } finally {
      loadingSavedRef.current = false;
    }
    setLoads((count) => count + 1);
  };
  const listening = useSyncExternalStore(subscribeForm, () => listeningRef.current, () => false);
  const shownState = listening ? state : "loading";

  // Ao trocar de seção, leva o foco ao título (leitores de tela e teclado).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    document.getElementById("section-title")?.focus();
  }, [active]);

  const headerRef = useRef<HTMLElement>(null);
  useHeaderHeight(headerRef);

  // Os avisos tiram o foco do lugar: o conflito desliga o campo em uso, e a escolha some com
  // o próprio botão. Aberto, o conflito recebe o foco; resolvido um aviso, ele volta ao
  // último campo usado ou, se o campo não existe mais, ao título da seção.
  const conflictRef = useRef<HTMLDivElement>(null);
  const lastFieldRef = useRef<HTMLElement | null>(null);
  const returnFocusRef = useRef(false);
  const hasConflict = state === "conflict" && conflict !== null;
  useEffect(() => {
    // um diálogo aberto prende o foco: o aviso espera
    if (hasConflict && !document.activeElement?.closest("[role=alertdialog]")) conflictRef.current?.focus();
  }, [hasConflict]);
  useEffect(() => {
    if (!returnFocusRef.current || hasConflict) return;
    returnFocusRef.current = false;
    const field = lastFieldRef.current;
    field?.focus();
    if (!field || document.activeElement !== field) document.getElementById("section-title")?.focus();
  }, [state, outdated, hasConflict]);

  const originalProfile = useWatch({ control: form.control }) as Profile;
  // O que vai para o CV: sem os itens com "Exibir no CV" desligado.
  const profile = useMemo(
    () => onlyVisible(originalProfile),
    [originalProfile],
  );
  const [downloading, setDownloading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  async function downloadPdf() {
    // aria-disabled, não disabled: o botão fica no Tab e o motivo aparece ao lado
    if (downloadBlocked) return;
    setDownloading(true);
    setPdfError(null);
    try {
      // Refaz o ajuste com os dados de agora (a análise pode estar 400ms atrasada).
      const current = form.getValues();
      const ready = await preparePdf(onlyVisible(current));
      if (!ready.fitted) {
        setPdfError(
          "O CV passa de 1 página. Enxugue o conteúdo para baixar (veja as sugestões em Espaço da página).",
        );
        return;
      }
      const blob = new Blob([ready.bytes.slice()], {
        type: "application/pdf",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName(profile.fullName);
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setPdfError("Não foi possível gerar o PDF. Tente de novo.");
    } finally {
      setDownloading(false);
    }
  }

  const analysis = useAnalysis(profile);
  const prepared = analysis.prepared;
  const doesNotFit = prepared !== null && !prepared.fitted;
  const checks = useMemo(
    () =>
      prepared
        ? // o perfil completo: a mensagem cita o número do cartão, contando os ocultos
          runChecks({ profile: originalProfile, cv: prepared.cv, pdf: prepared.measurement })
        : null,
    [originalProfile, prepared],
  );
  const suggestions = useMemo(
    () => (doesNotFit ? suggestTrim(originalProfile) : []),
    [doesNotFit, originalProfile],
  );

  const status = sectionStatuses(originalProfile);
  const index = SECTIONS.findIndex((s) => s.id === active);
  const previous = SECTIONS[index - 1];
  const next = SECTIONS[index + 1];
  const ActiveSection = SECTION_COMPONENT[active];

  const completedCount = SECTIONS.filter((x) => status[x.id].completed).length;
  const withoutName = !profile.fullName.trim();
  const downloadBlocked = withoutName || downloading || doesNotFit;
  /** Por que não dá para baixar agora: um texto visível, ligado ao botão. */
  const downloadReason = withoutName
    ? "Preencha seu nome para baixar o PDF."
    : doesNotFit
      ? "O CV passa de 1 página: enxugue o conteúdo para baixar."
      : null;

  const partialText = state === "saved" || state === "saving" ? partialSaveText(discarded) : "";
  const partial = partialText !== "";
  const retryButton = (
    <button
      type="button"
      className={BUTTON.secondary}
      onClick={() => {
        onRetry();
        returnFocusRef.current = true;
      }}
    >
      Tentar de novo
    </button>
  );

  return (
    <FormProvider {...form}>
      <header ref={headerRef} data-editor-header className="border-line bg-surface/90 sticky top-0 z-30 border-b backdrop-blur-md">
        <div className="mx-auto flex min-h-16 max-w-[1680px] flex-wrap items-center gap-x-2.5 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-8">
          <BrandLink wordmarkClassName="max-sm:hidden" />
          {profile.fullName.trim() && (
            <p className="text-muted hidden items-center gap-3 text-sm lg:flex">
              <span aria-hidden="true" className="bg-line h-5 w-px" />
              <span>
                Currículo de <span className="text-ink font-medium">{profile.fullName}</span>
              </span>
            </p>
          )}
          <div className="ml-auto flex items-center gap-2">
            <p
              role="status"
              data-saving={shownState === "saving" || shownState === "loading" ? true : undefined}
              className="border-line text-muted flex h-8 items-center gap-2 rounded-full border px-3 text-[13px]"
            >
              {stateIcon(shownState, partial)}
              <span className="max-sm:sr-only">
                {shownState === "saved" && partial ? "Salvo em parte" : STATE_TEXT[shownState]}
              </span>
            </p>
            <ThemeToggle />
            <button
              type="button"
              className={`${BUTTON.primary} px-3.5 sm:px-4`}
              aria-disabled={downloadBlocked}
              aria-describedby={downloadReason ? downloadReasonId : undefined}
              title={downloadReason ?? undefined}
              onClick={downloadPdf}
            >
              <Icon name="download" size={18} />
              {downloading ? (
                "Gerando…"
              ) : (
                <span>
                  <span className="max-sm:sr-only">Baixar</span> PDF
                </span>
              )}
            </button>
          </div>
          {downloadReason && (
            <p id={downloadReasonId} className="text-muted basis-full text-right text-[13px]">
              {downloadReason}
            </p>
          )}
          {/* a região existe antes do aviso, para o leitor de tela ler quando ele aparece */}
          <p role="status" className={partialText ? "text-warn-ink basis-full text-right text-[13px]" : "sr-only"}>
            {partialText}
          </p>
          {state === "conflict" && conflict && (
            <HeaderNotice
              ref={conflictRef}
              text="O currículo foi salvo em outra aba ou aparelho. O que você digitou aqui ainda não foi salvo: escolha qual versão fica."
            >
              <button
                type="button"
                className={BUTTON.secondary}
                onClick={() => {
                  showSaved(onAcceptSaved());
                  returnFocusRef.current = true;
                }}
              >
                Usar o que foi salvo
              </button>
              <button
                type="button"
                className={BUTTON.secondary}
                onClick={() => {
                  onKeepMine();
                  returnFocusRef.current = true;
                }}
              >
                Manter o desta aba
              </button>
            </HeaderNotice>
          )}
          {outdated && state !== "conflict" && (
            <HeaderNotice
              role="status"
              text="O currículo foi alterado em outra aba ou aparelho. Esta tela mostra uma versão anterior."
            >
              <button
                type="button"
                className={BUTTON.secondary}
                onClick={() => {
                  showSaved(onLoadSaved());
                  returnFocusRef.current = true;
                }}
              >
                Carregar a versão salva
              </button>
            </HeaderNotice>
          )}
          {state === "unauthorized" && (
            <HeaderNotice text="Sua sessão terminou. Entre de novo em outra aba e volte aqui: o que você digitou continua nesta.">
              <a className={BUTTON.secondary} href={paths.signIn} target="_blank" rel="noopener">
                Entrar de novo
              </a>
              {retryButton}
            </HeaderNotice>
          )}
          {state === "account_changed" && (
            <HeaderNotice text="Outra conta entrou neste navegador. Recarregue para ver a conta atual; o que não foi salvo aqui se perde.">
              <button type="button" className={BUTTON.secondary} onClick={onReload}>
                Recarregar
              </button>
            </HeaderNotice>
          )}
          {state === "invalid" && (
            <HeaderNotice text="Não foi possível salvar: o currículo passou do tamanho máximo ou tem um dado que não é aceito. Revise a última alteração." />
          )}
          {state === "busy" && (
            <HeaderNotice text="Foram muitos salvamentos em pouco tempo, e a última alteração ainda não foi salva. Deixe esta aba aberta: o app tenta de novo sozinho daqui a pouco.">
              {retryButton}
            </HeaderNotice>
          )}
          {state === "error" && (
            <HeaderNotice text="Não foi possível salvar. Verifique sua conexão e deixe esta aba aberta: o app tenta de novo sozinho.">
              {retryButton}
            </HeaderNotice>
          )}
          {pdfError && <HeaderNotice text={pdfError} />}
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1680px] grid-cols-[minmax(0,1fr)] items-start gap-4 px-4 pt-4 pb-28 sm:gap-6 sm:px-6 sm:pt-6 lg:grid-cols-[256px_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:px-8 xl:grid-cols-[256px_minmax(0,1fr)_440px] xl:pb-8">
        <div
          className={`lg:col-start-1 lg:row-start-1 ${
            panel === "preview" ? "max-xl:hidden" : ""
          }`}
        >
          <SectionNav
            active={active}
            status={status}
            completedCount={completedCount}
            onSelect={setActive}
          />
        </div>

        <div
          className={`${CARD} p-5 sm:p-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:px-9 ${
            panel === "preview" ? "max-xl:hidden" : ""
          }`}
        >
          <form
            onSubmit={(e) => e.preventDefault()}
            noValidate
            aria-label="Editor do perfil"
            onFocusCapture={(e) => {
              lastFieldRef.current = e.target;
            }}
          >
            {/* Durante um conflito ou com outra conta, o que se digita não seria salvo: a edição trava. */}
            <fieldset
              disabled={state === "conflict" || state === "account_changed"}
              className="m-0 min-w-0 border-0 p-0"
            >
              <FormLoadContext value={loads}>
                <ActiveSection />
              </FormLoadContext>
            </fieldset>
            {/* em 320 px, dois nomes compridos não cabem lado a lado: o próximo desce */}
            <div className="border-line mt-10 -mx-5 flex flex-wrap items-center justify-between gap-3 border-t px-5 pt-5 sm:-mx-8 sm:px-8 lg:-mx-9 lg:px-9">
              {previous ? (
                <button
                  type="button"
                  className={BUTTON.secondary}
                  onClick={() => setActive(previous.id)}
                >
                  <Icon name="arrow-left" size={18} />
                  {previous.title}
                </button>
              ) : (
                <span />
              )}
              {next && (
                <button
                  type="button"
                  className={`${BUTTON.inverse} ml-auto`}
                  onClick={() => setActive(next.id)}
                >
                  {next.title}
                  <Icon name="arrow-right" size={18} />
                </button>
              )}
            </div>
          </form>
        </div>

        <div
          className={`lg:col-start-1 lg:row-start-2 ${
            panel === "preview" ? "max-xl:hidden" : ""
          }`}
        >
          {footer}
        </div>

        {/* no xl a coluna rola sozinha: com tabIndex, o teclado também a rola */}
        <aside
          aria-label="Pré-visualização e análise do CV"
          tabIndex={0}
          className={`w-full space-y-4 xl:sticky xl:top-[5.5rem] xl:col-start-3 xl:row-span-2 xl:row-start-1 xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto xl:pr-1 ${
            panel === "edit"
              ? "max-xl:hidden"
              : "max-xl:mx-auto max-xl:max-w-xl lg:col-span-2 xl:col-span-1"
          }`}
        >
          <PageSpace
            measurement={prepared?.measurement ?? null}
            layoutFit={prepared?.layoutFit ?? null}
            fitted={prepared?.fitted ?? true}
            suggestions={suggestions}
          />
          <section aria-labelledby={previewTitleId}>
            <h2 id={previewTitleId} className="sr-only">
              Pré-visualização do CV
            </h2>
            <PdfPreview
              bytes={prepared?.bytes ?? null}
              pages={prepared?.measurement.pages ?? null}
              generating={analysis.state === "generating"}
              error={analysis.state === "error"}
            />
          </section>
          <AtsCard checks={checks} />
        </aside>
      </main>

      <div
        role="group"
        aria-label="Alternar entre editar e pré-visualizar"
        className="border-line bg-surface shadow-pop fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 gap-1 rounded-full border p-1 xl:hidden"
      >
        {(
          [
            ["edit", "Editar", "pencil"],
            ["preview", "Prévia", "eye"],
          ] as const
        ).map(([id, label, icon]) => (
          <button
            key={id}
            type="button"
            aria-pressed={panel === id}
            onClick={() => setPanel(id)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 font-medium whitespace-nowrap transition-colors ${
              panel === id
                ? "bg-accent text-on-accent"
                : "text-muted hover:text-ink"
            }`}
          >
            <Icon name={icon} size={18} />
            {label}
          </button>
        ))}
      </div>
    </FormProvider>
  );
};
