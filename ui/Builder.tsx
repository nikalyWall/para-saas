"use client";
import GlassButton from "@/components/liquid-glass/glass-button";
import GlassTabs from "@/components/liquid-glass/glass-tabs";
import { EmotionCat } from "../app/EmotionCat";
import { useEffect, useRef, useState } from "react";
import {
  Layers3,
  FileArchive,
  Files,
  LayoutTemplate,
  Tablet,
  Plus,
  Palette,
  Send,
  Globe2,
  ExternalLink,
  Check,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  Monitor,
  Smartphone,
  Undo2,
  Redo2,
  Eye,
  CloudCheck,
  History,
  ArrowUpRight,
  LockKeyhole,
  CalendarDays,
  UserRound,
  Menu,
} from "lucide-react";
import {
  type Space,
  type Site,
  type BlockKind,
  type Issue,
  publicationError,
  publicationIssues,
  homeId,
  pageView,
  writePage,
  block,
  maxBlocks,
  lessonLabel,
} from "../lib/site";
import { SiteFiles } from "./SiteFiles";
import { Pages, TemplatePicker } from "./Pages";
import { BlockLibrary } from "./BlockControls";
import {
  type Plan,
  type Period,
  type Milestone,
  type TestPurchase,
  plans,
  planIds,
  entitled,
  rub,
  planDate,
} from "../lib/plans";
import { message, post } from "../lib/client";
import { Logo, Sheet, CopyLink, Alert, Field } from "./Basics";
import { TeacherSite } from "./TeacherSite";
import { Inspector, type Tab } from "./Inspector";
import { DocLink } from "./Documents";
import { Checkout, PlanChoice } from "./Checkout";
import { defaultApp, type AppRole } from "../lib/app-design";
import { AppControls, AppPreview } from "./AppBuilder";
import type { LessonTemplate } from "../lib/site-presets";
import { useDraft } from "./useDraft";
import "./builder.css";

type Props = {
  initial: Space;
  annual: boolean;
  initialTab?: string;
  sample?: LessonTemplate;
  suggested: Plan | null;
};
type WindowKind =
  | "files"
  | "templates"
  | "insert"
  | "checkout"
  | "done"
  | "takeDown"
  | "restore"
  | "menu"
  | "upgrade"
  | "conflict"
  | null;
const panels = [
  ["blocks", "Блоки", Layers3],
  ["pages", "Страницы", Files],
  ["theme", "Стиль", Palette],
  ["contact", "Запись", Send],
  ["publish", "Сайт", Globe2],
] as const;

export function Builder({
  initial,
  initialTab,
  suggested,
  annual,
  sample,
}: Props) {
  const ctrl = useDraft(initial);
  const { model: space, draft: s, change } = ctrl;
  const { pilot } = space;
  const contact = initialTab === "contact";
  const [period, setPeriod] = useState<Period>(annual ? "year" : "month");
  const reached = useRef(new Set<Milestone>());
  function track(step: Milestone) {
    if (reached.current.has(step)) return;
    reached.current.add(step);
    post("milestone", { step, workspace: space.teacher }).catch(() =>
      reached.current.delete(step),
    );
  }
  const [pickedPlan, choosePlan] = useState<Plan | null>(suggested);
  const minimum: Plan = s.app?.enabled
    ? "full"
    : s.booking || s.inquiry
      ? "crm"
      : "site";
  const preferred = pickedPlan || space.plan;
  const plan =
    planIds.indexOf(preferred) < planIds.indexOf(minimum) ? minimum : preferred;
  const paid = space.active && space.plan === plan;
  const [role, setRole] = useState<AppRole>("teacher");
  const [defaultDesign] = useState(defaultApp);
  const design = s.app || defaultDesign;
  const [acceptedDraft, allow] = useState<typeof s | null>(null);
  const [tab, setTab] = useState<Tab>(
    contact
      ? "contact"
      : initialTab === "app"
        ? "app"
        : initialTab === "publish"
          ? "publish"
          : "blocks",
  );
  const [selected, setSelected] = useState(contact ? "contact" : "hero");
  const [mobilePanel, setPanel] = useState(contact || initialTab === "publish");
  const [pageId, setPageId] = useState(homeId);
  const page = s.pages?.find((p) => p.id === pageId);
  const currentPage = page?.id || homeId;
  const view = pageView(s, page);
  const [insertAfter, setInsertAfter] = useState("");
  const [uploads, setUploads] = useState<string[]>([]);
  const pictures = [...new Set([...uploads, ...(space?.pictures || [])])];
  const [device, setDevice] = useState<"desktop" | "tablet" | "phone">(
      "desktop",
    ),
    [preview, setPreview] = useState(false);
  const [incoming, receive] = useState<LessonTemplate>();
  const [modal, setModal] = useState<WindowKind>(null),
    [busy, setBusy] = useState(false);
  const [error, warn] = useState(""),
    [feedback, notify] = useState("");
  const [version, setVersion] = useState(0);
  const [origin, setOrigin] = useState("");
  const [check, setCheck] = useState("");
  const localOnly = /^http:\/\/(127\.0\.0\.1|localhost)(:|$)/.test(origin);
  const canvas = useRef<HTMLDivElement>(null),
    sidebar = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(null);
  const promo = space?.slug ? origin + "/t/" + space.slug : "";
  const dirty =
    !paid || space.published !== ctrl.revision || ctrl.state !== "Сохранено";
  function popup(m: WindowKind) {
    if (!busy) {
      warn("");
      receive(undefined);
      setModal(m);
    }
  }
  function note(text: string) {
    if (timer.current) clearTimeout(timer.current);
    notify(text);
    timer.current = setTimeout(() => notify(""), 3500);
  }
  function focus(id: string) {
    requestAnimationFrame(() => {
      const area = canvas.current;
      const el = Array.from(
        area?.querySelectorAll<HTMLElement>("[data-part]") || [],
      ).find((e) => e.dataset.part === id);
      if (!area || !el) return;
      const delta =
        el.getBoundingClientRect().top - area.getBoundingClientRect().top;
      area.scrollTo({
        top: area.scrollTop + delta - 16,
        behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
          ? "instant"
          : "smooth",
      });
    });
  }
  function panel(next: Tab, id = "") {
    setSelected(id);
    setTab(next);
    setPanel(true);
    warn("");
    sidebar.current?.scrollTo(0, 0);
    if (next === "contact") focus(view.blocks.at(-1)!.id);
    else if (next === "theme") focus(view.blocks[0].id);
    else if (id) focus(id);
  }
  function select(id: string, inline = false) {
    const next = id === view.blocks.at(-1)!.id ? "contact" : "blocks";
    if (inline) {
      if (selected !== id || tab !== next) sidebar.current?.scrollTo(0, 0);
      setSelected(id);
      setTab(next);
    } else panel(next, id);
  }
  function navigate(id: string, edit = false) {
    setPageId(id);
    setSelected("");
    if (!preview) {
      setTab(edit ? "blocks" : "pages");
      setPanel(!edit || tab === "pages");
    }
    sidebar.current?.scrollTo(0, 0);
    canvas.current?.scrollTo(0, 0);
  }
  function changeView(next: Site, group = "") {
    change(writePage(s, page, next), group ? currentPage + "-" + group : "");
  }
  function writeText(id: string, field: "title" | "text", value: string) {
    if (view.blocks.find((b) => b.id === id)?.[field] === value) return;
    const blocks = view.blocks.map((b) =>
      b.id === id ? { ...b, [field]: value } : b,
    );
    changeView({ ...view, blocks }, id + field);
  }
  function openLibrary(id = "") {
    if (view.blocks.length >= maxBlocks) return;
    setInsertAfter(id);
    popup("insert");
  }
  function insert(kind: BlockKind, copyId?: string) {
    const blocks = [...view.blocks];
    const after = blocks.findIndex((b) => b.id === (copyId || insertAfter));
    if (blocks.length >= maxBlocks || (copyId && after < 0)) return;
    const id = crypto.randomUUID();
    const item = copyId ? { ...blocks[after], id } : block(kind, id);
    if (!copyId && item.kind === "course" && item.course)
      item.course = { ...item.course, price: s.price, format: s.format };
    blocks.splice(after < 0 ? blocks.length - 1 : after + 1, 0, item);
    changeView({ ...view, blocks });
    popup(null);
    select(id);
  }
  function duplicate(id: string) {
    const item = view.blocks.find((b) => b.id === id);
    if (item && !["hero", "lesson", "contact"].includes(item.kind))
      insert(item.kind, id);
  }
  function fix(issue: Issue) {
    setPageId(issue.pageId);
    setSelected(issue.blockId || "");
    setTab(issue.tab);
    sidebar.current?.scrollTo(0, 0);
    if (issue.tab === "contact")
      focus(
        (s.pages?.find((p) => p.id === issue.pageId)?.blocks || s.blocks).at(
          -1,
        )!.id,
      );
    else if (issue.blockId) focus(issue.blockId);
    else canvas.current?.scrollTo(0, 0);
  }
  function move(id: string, by: number) {
    const blocks = [...view.blocks],
      i = blocks.findIndex((b) => b.id === id);
    if (
      !by ||
      i < 1 ||
      i >= blocks.length - 1 ||
      i + by < 1 ||
      i + by >= blocks.length - 1
    )
      return;
    blocks.splice(i + by, 0, ...blocks.splice(i, 1));
    changeView({ ...view, blocks });
    focus(id);
  }
  async function visit(url: string) {
    try {
      await ctrl.flush();
      location.assign(url);
    } catch (e) {
      warn(message(e));
    }
  }
  function pickPlan() {
    popup(null);
    openPublish();
  }
  async function act(
    action: "publish" | "unpublish" | "restore",
    purchase?: TestPurchase,
  ) {
    if (busy) return;
    if (purchase?.result === "declined") track("declined");
    if (action === "publish" && !paid && !purchase) {
      popup("checkout");
      return;
    }
    setBusy(true);
    warn("");
    try {
      if (action === "publish") {
        const issue = publicationError(s, plan);
        if (issue) throw new Error(issue);
      }
      await ctrl.commit(action, version, acceptedDraft, purchase);
      choosePlan(null);
      allow(null);
      if (action === "publish") setModal("done");
      else {
        setModal(null);
        note(
          action === "restore"
            ? "Версия восстановлена в черновик"
            : "Сайт снят с публикации",
        );
      }
    } catch (e) {
      warn(message(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    setOrigin(location.origin);
    if (sample) {
      receive(sample);
      setModal("templates");
      const url = new URL(location.href);
      url.searchParams.delete("sample");
      history.replaceState(
        history.state,
        "",
        url.pathname + url.search + url.hash,
      );
    }
    if (initial?.requested)
      note(
        "Заявка на тариф «" +
          plans[initial.requested].title +
          "» на рассмотрении.",
      );
    if (contact) focus(view.blocks.at(-1)!.id);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (modal || busy || document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        if (preview) setPreview(false);
        else setPanel(false);
      }
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      if (e.code === "KeyS") {
        e.preventDefault();
        ctrl
          .flush()
          .then(() => note("Черновик сохранён"))
          .catch(() => {});
        return;
      }
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (!preview && e.code === "KeyZ") {
        e.preventDefault();
        ctrl.undo(e.shiftKey);
      }
    }
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  });
  useEffect(() => {
    setCheck("");
    if (
      !space ||
      tab !== "publish" ||
      !/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(s.slug)
    )
      return;
    let dead = false;
    const timer = setTimeout(
      () =>
        post("slug", { slug: s.slug, workspace: space.teacher })
          .then((r) => {
            if (!dead)
              setCheck(r.available ? "Адрес доступен" : "Этот адрес уже занят");
          })
          .catch(() => {}),
      300,
    );
    return () => {
      dead = true;
      clearTimeout(timer);
    };
  }, [space, tab, s.slug]);
  const issues = publicationIssues(s, plan);
  const issue = issues[0]?.message;
  const selectedBlock = view.blocks.find((b) => b.id === selected);
  const startPreview = () => {
    setPanel(false);
    setPreview(true);
    canvas.current?.scrollTo(0, 0);
  };
  const nudge =
    !space.active &&
    !page &&
    tab === "blocks" &&
    (!selectedBlock || selectedBlock.kind === "hero") &&
    (!issue || issues[0]?.tab === "contact");
  const openPublish = () => {
    setPreview(false);
    panel("publish");
  };
  const goCRM = () =>
    space.active && entitled(space.plan, "crm")
      ? visit("/cabinet/crm")
      : popup("upgrade");
  const auth = () => visit("/account");
  const isApp = tab === "app";
  useEffect(() => {
    if (preview) track("preview");
    if (tab === "publish") track("pricing");
    if (modal === "checkout") track("checkout");
  }, [preview, tab, modal]);
  const central = (
    <div className="ed-tools">
      {!preview && (
        <div className="ed-commands">
          <button
            className="w-icon"
            type="button"
            aria-label="Отменить"
            title="Отменить ⌘Z"
            disabled={!ctrl.canUndo}
            onClick={() => ctrl.undo()}
          >
            <Undo2 />
          </button>
          <button
            className="w-icon"
            type="button"
            aria-label="Повторить"
            title="Повторить ⇧⌘Z"
            disabled={!ctrl.canRedo}
            onClick={() => ctrl.undo(true)}
          >
            <Redo2 />
          </button>
        </div>
      )}
      {!isApp && (
        <div className="ed-devices">
          <button
            className="w-icon"
            type="button"
            title="Компьютер"
            aria-label="Компьютер"
            aria-pressed={device === "desktop"}
            onClick={() => setDevice("desktop")}
          >
            <Monitor />
          </button>
          <button
            type="button"
            className="w-icon"
            aria-label="Планшет"
            title="Планшет"
            aria-pressed={device === "tablet"}
            onClick={() => setDevice("tablet")}
          >
            <Tablet />
          </button>
          <button
            className="w-icon"
            type="button"
            title="Телефон"
            aria-label="Телефон"
            aria-pressed={device === "phone"}
            onClick={() => setDevice("phone")}
          >
            <Smartphone />
          </button>
        </div>
      )}
    </div>
  );
  return (
    <div className="work">
      <div
        className="ed-shell"
        inert={busy}
        data-preview={preview}
        data-open={mobilePanel}
      >
        <header className="ed-bar">
          <div className="w-flex ed-brand">
            {preview ? (
              <button
                className="w-button quiet"
                onClick={() => setPreview(false)}
              >
                <ChevronLeft />В редактор
              </button>
            ) : (
              <>
                <Logo />
                <i />
                <button
                  className="ed-title"
                  type="button"
                  onClick={() => popup("menu")}
                >
                  Мой сайт <ChevronDown />
                </button>
                <span className="ed-saved" role="status">
                  {space && ctrl.state === "Сохранено" && <CloudCheck />}
                  {ctrl.state}
                </span>
              </>
            )}
          </div>
          {central}
          <div className="ed-actions">
            {!isApp && !preview && (
              <button
                type="button"
                className="w-button quiet ed-show ed-template-btn"
                aria-label="Шаблоны"
                title="Шаблоны для репетиторов"
                onClick={() => popup("templates")}
              >
                <LayoutTemplate />
                <span>Шаблоны</span>
              </button>
            )}
            {!preview && (
              <button
                type="button"
                className="w-button quiet ed-show"
                aria-label="Предпросмотр"
                onClick={startPreview}
              >
                <Eye />
                <span>Просмотр</span>
              </button>
            )}
            <GlassButton
              material="tinted"
              type="button"
              className="w-button bright para-main-action ed-publish"
              onClick={openPublish}
            >
              {promo && !dirty ? "Мой адрес" : "Опубликовать"}
            </GlassButton>
            {!preview && (
              <button
                className="w-icon ed-menu"
                type="button"
                aria-label="Меню сайта"
                onClick={() => popup("menu")}
              >
                <Menu />
              </button>
            )}
          </div>
        </header>
        {!preview && (
          <aside className="ed-inspector">
            <div className="ed-nav">
              <GlassTabs<"website" | "app">
                className="ed-modes glass-segments"
                aria-label="Конструкторы"
                value={isApp ? "app" : "website"}
                options={[
                  { value: "website", label: "Сайт", icon: <Monitor /> },
                  { value: "app", label: "Приложение", icon: <Smartphone /> },
                ]}
                onValueChange={(mode) =>
                  mode === "app"
                    ? panel("app")
                    : panel("blocks", view.blocks[0].id)
                }
              />
              {!isApp && (
                <nav aria-label="Редактор" className="ed-tabs">
                  {panels.map(([key, name, Icon]) => (
                    <button
                      type="button"
                      key={key}
                      aria-pressed={tab === key}
                      onClick={() => panel(key)}
                    >
                      <Icon />
                      {name}
                    </button>
                  ))}
                </nav>
              )}
            </div>
            <div className="ed-panel-head">
              <span className="w-hint">{ctrl.state}</span>
              <div className="w-flex">
                <button
                  type="button"
                  aria-label="Отменить правку"
                  className="w-icon"
                  disabled={!ctrl.canUndo}
                  onClick={() => ctrl.undo()}
                >
                  <Undo2 />
                </button>
                <button
                  type="button"
                  aria-label="Вернуть правку"
                  className="w-icon"
                  disabled={!ctrl.canRedo}
                  onClick={() => ctrl.undo(true)}
                >
                  <Redo2 />
                </button>
                <button
                  type="button"
                  className="w-link"
                  onClick={async () => {
                    try {
                      await ctrl.flush();
                      setPanel(false);
                    } catch {
                      /* The warning stays visible. */
                    }
                  }}
                >
                  Готово
                </button>
              </div>
            </div>
            <div className="ed-fields" ref={sidebar}>
              {(tab === "blocks" || tab === "contact") && (
                <div className="ed-page-switch">
                  <button
                    type="button"
                    className="w-link"
                    onClick={() => panel("pages")}
                  >
                    <Files />
                    <span>
                      {page ? page.title || "Без названия" : "Главная"}
                      {page && !page.visible ? " · скрыта" : ""}
                    </span>
                    <ChevronDown />
                  </button>
                  <button
                    type="button"
                    className="w-icon"
                    onClick={() => openLibrary()}
                    disabled={view.blocks.length >= maxBlocks}
                    aria-label="Открыть библиотеку блоков"
                    title="Добавить блок"
                  >
                    <Plus />
                  </button>
                </div>
              )}
              {!s.look &&
                [
                  "kitten",
                  "happy",
                  "cat",
                  "study",
                  "geometry",
                  "pencils",
                  "bloom",
                ].includes(s.image) &&
                tab !== "app" && (
                  <button
                    type="button"
                    className="ed-next"
                    onClick={() => popup("templates")}
                  >
                    Новые шаблоны с играми <ChevronRight />
                  </button>
                )}
              {nudge && (
                <button
                  type="button"
                  className="ed-next"
                  onClick={() => (issue ? panel("contact") : startPreview())}
                >
                  <span aria-hidden="true">{issue ? "2/3" : "3/3"}</span>
                  {issue ? "Настроить запись" : "Проверить макет сайта"}
                  <ChevronRight />
                </button>
              )}
              {!modal && error && <Alert error={error} />}
              {tab === "app" ? (
                <AppControls
                  value={design}
                  role={role}
                  setRole={setRole}
                  update={(app, key) => change({ ...s, app }, key)}
                />
              ) : tab === "pages" ? (
                <Pages
                  key={currentPage}
                  page={page}
                  site={s}
                  navigate={navigate}
                  change={change}
                  openTemplates={() => popup("templates")}
                />
              ) : tab !== "publish" ? (
                <Inspector
                  key={tab + currentPage}
                  site={tab === "theme" ? s : view}
                  secondary={!!page}
                  defaultLabel={lessonLabel(s)}
                  insert={() => openLibrary()}
                  duplicate={duplicate}
                  pictures={pictures}
                  uploaded={(pic) => setUploads((prev) => [pic, ...prev])}
                  chooseTemplate={() => popup("templates")}
                  selected={selected}
                  select={select}
                  tab={tab}
                  change={tab === "theme" ? change : changeView}
                  move={move}
                />
              ) : (
                <div className="w-stack">
                  <div className="ed-section">
                    <h2>Публикация</h2>
                    <p className="w-hint">
                      {promo
                        ? dirty
                          ? "На сайте пока предыдущая версия"
                          : "Изменения опубликованы"
                        : "Страница видна только вам"}
                    </p>
                  </div>
                  {promo && (
                    <>
                      <CopyLink url={promo} open />
                      <button
                        type="button"
                        className="w-link"
                        onClick={() => popup("takeDown")}
                      >
                        Снять с публикации
                      </button>
                    </>
                  )}
                  <div className="ed-section">
                    <Field
                      title="Адрес сайта"
                      value={s.slug}
                      placeholder="anna-math"
                      maxLength={40}
                      onChange={(e) => {
                        warn("");
                        change(
                          {
                            ...s,
                            slug: e.target.value
                              .toLowerCase()
                              .replace(/[^a-z0-9-]/g, ""),
                          },
                          "slug",
                        );
                      }}
                    />
                    <p className="w-hint">
                      {origin}/t/{s.slug || "…"}
                    </p>
                    {check && <p className="w-hint">{check}</p>}
                  </div>
                  {localOnly && (
                    <p className="w-hint">
                      Локальный режим. Ссылка откроется только на этом
                      компьютере.
                    </p>
                  )}
                  <div className="ed-section">
                    <h3>
                      Страницы на сайте ·{" "}
                      {1 + (s.pages || []).filter((p) => p.visible).length}
                    </h3>
                    <div className="ed-review-pages">
                      <button
                        type="button"
                        onClick={() => {
                          navigate(homeId);
                          setPanel(false);
                          setPreview(true);
                        }}
                      >
                        <Eye />
                        Главная
                      </button>
                      {s.pages?.map((p) =>
                        p.visible ? (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              navigate(p.id);
                              setPanel(false);
                              setPreview(true);
                            }}
                          >
                            <Eye />
                            {p.title || "Без названия"}
                          </button>
                        ) : (
                          <span className="w-hint" key={p.id}>
                            {p.title} · скрыта
                          </span>
                        ),
                      )}
                    </div>
                  </div>
                  {issues.length > 0 && (
                    <div className="ed-section">
                      <h3>Перед публикацией · {issues.length}</h3>
                      {issues.map((problem, i) => (
                        <div className="ed-issue" key={i}>
                          <p>{problem.message}</p>
                          {problem.tab !== "publish" && (
                            <button
                              type="button"
                              className="w-link"
                              onClick={() => fix(problem)}
                            >
                              Исправить <ChevronRight />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {!space.active && space.paidUntil && (
                    <p className="w-hint">
                      Период публикации закончился. Ваши страницы и настройки
                      сохранены.
                    </p>
                  )}
                  <PlanChoice
                    rate={s.price}
                    minutes={s.minutes}
                    period={period}
                    setPeriod={setPeriod}
                    selected={plan}
                    minimum={minimum}
                    choose={(next) => {
                      choosePlan(next);
                      allow(null);
                    }}
                  />
                  {paid && space.paidUntil ? (
                    <p className="w-hint">
                      Тестовый тариф действует до{" "}
                      {planDate(space.paidUntil, space.zone)}. Повторная
                      публикация включена.
                    </p>
                  ) : (
                    <p className="w-hint">
                      {pilot
                        ? "Тестовая оплата без банковской карты."
                        : "В этом окружении тестовая оплата недоступна."}
                    </p>
                  )}
                  {dirty && !issue && (
                    <label className="w-check doc-publish">
                      <input
                        type="checkbox"
                        name="distribute"
                        checked={acceptedDraft === s}
                        disabled={busy}
                        onChange={(e) => allow(e.target.checked ? s : null)}
                      />
                      <span>
                        Даю{" "}
                        <DocLink id="publication">
                          согласие на распространение моих данных
                        </DocLink>{" "}
                        на всех открытых страницах сайта
                      </span>
                    </label>
                  )}
                  <GlassButton
                    type="button"
                    material="tinted"
                    className="w-button bright para-main-action"
                    disabled={
                      busy ||
                      !dirty ||
                      !!issue ||
                      acceptedDraft !== s ||
                      check === "Этот адрес уже занят" ||
                      (!paid && !pilot)
                    }
                    onClick={() => act("publish")}
                  >
                    {busy
                      ? "Сохраняем…"
                      : !dirty
                        ? "Опубликовано"
                        : !paid
                          ? "К тестовой оплате"
                          : promo
                            ? "Обновить сайт"
                            : "Опубликовать сайт"}
                    <ArrowUpRight />
                  </GlassButton>
                  <button
                    type="button"
                    className="w-link"
                    onClick={() => popup("files")}
                  >
                    <FileArchive />
                    Экспорт и импорт
                  </button>
                  {!!space.releases.length && (
                    <div className="ed-history">
                      <h3>
                        <History /> Версии сайта
                      </h3>
                      {space.releases.map((row) => (
                        <button
                          key={row.revision}
                          type="button"
                          onClick={() => {
                            setVersion(row.revision);
                            popup("restore");
                          }}
                        >
                          <span>
                            {row.title}
                            <small>
                              {new Date(row.created).toLocaleString("ru-RU", {
                                timeZone: space.zone,
                                dateStyle: "short",
                                timeStyle: "short",
                              })}
                            </small>
                          </span>
                          <History />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="ed-foot">
              <button onClick={pickPlan} type="button">
                {space.active ? (
                  <>
                    {plans[space.plan].title}{" "}
                    <span>{rub(plans[space.plan].monthly)}/мес.</span>
                  </>
                ) : (
                  <>
                    Бесплатный макет <span>Тарифы</span>
                  </>
                )}
              </button>
              <button
                type="button"
                className="w-icon"
                title="Кабинет CRM"
                aria-label="Кабинет CRM"
                onClick={goCRM}
              >
                <CalendarDays />
              </button>
              <button
                type="button"
                className="w-icon"
                title="Аккаунт"
                aria-label="Аккаунт"
                onClick={auth}
              >
                <UserRound />
              </button>
            </div>
          </aside>
        )}
        <main className="ed-stage" ref={canvas}>
          <div
            className="ed-canvas"
            data-app={isApp}
            data-phone={!isApp && device === "phone"}
            data-device={isApp ? "app" : device}
          >
            {isApp ? (
              <AppPreview
                design={design}
                role={role}
                setRole={setRole}
                subject={s.subject}
                teacher={s.name}
                preview={preview}
              />
            ) : (
              <TeacherSite
                key={currentPage + String(preview)}
                site={s}
                pageId={currentPage}
                full={entitled(plan, "lessons")}
                onNavigate={(id) => navigate(id, true)}
                onText={writeText}
                onInsert={openLibrary}
                onDuplicate={duplicate}
                mode={preview ? "preview" : "edit"}
                selected={selectedBlock?.id}
                onSelect={preview ? undefined : select}
                onMove={move}
              />
            )}
          </div>
        </main>
        {!preview && (
          <div className="ed-mobile-tabs" data-app={isApp}>
            {isApp ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setTab("blocks");
                    setPanel(false);
                    setSelected(view.blocks[0].id);
                  }}
                >
                  <Monitor />
                  Сайт
                </button>
                <button type="button" onClick={() => setPanel(true)}>
                  <Palette />
                  Настроить
                </button>
              </>
            ) : (
              <>
                {panels.slice(0, 4).map(([key, name, Icon]) => (
                  <button key={key} type="button" onClick={() => panel(key)}>
                    <Icon />
                    {name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setTab("app");
                    setPanel(false);
                    canvas.current?.scrollTo(0, 0);
                  }}
                >
                  <Smartphone />
                  PWA
                </button>
              </>
            )}
            <button type="button" onClick={startPreview}>
              <Eye />
              Просмотр
            </button>
          </div>
        )}
        {mobilePanel && !preview && (
          <button
            className="ed-dimmer"
            aria-label="Закрыть редактирование"
            type="button"
            onClick={() => setPanel(false)}
          />
        )}
        {ctrl.error && (
          <div className="ed-warning">
            <span>{ctrl.error}</span>
            <button
              className="w-button"
              type="button"
              onClick={() =>
                ctrl.conflict ? popup("conflict") : ctrl.flush().catch(() => {})
              }
            >
              {ctrl.conflict ? "Разобраться" : "Повторить"}
            </button>
          </div>
        )}
        {feedback && (
          <div className="ed-toast" role="status">
            <Check />
            {feedback}
          </div>
        )}
      </div>
      {modal && (
        <Sheet
          close={() => popup(null)}
          title={
            {
              files: "Экспорт и импорт",
              templates: "Шаблоны для репетиторов",
              insert: "Добавить блок",
              checkout: "Тестовая оплата",
              done: "Сайт опубликован",

              upgrade: "Кабинет репетитора",
              restore: "Вернуть версию в черновик?",
              takeDown: "Снять сайт с публикации?",
              menu: "Мой сайт",
              conflict: "Две версии черновика",
            }[modal]
          }
        >
          {modal !== "checkout" && <Alert error={error} />}
          {modal === "checkout" && (
            <Checkout
              period={period}
              plan={plan}
              current={space.active ? space.plan : undefined}
              busy={busy}
              error={error}
              back={() => popup(null)}
              publish={"/t/" + s.slug}
              submit={(purchase) => act("publish", purchase)}
            />
          )}
          {modal === "files" && (
            <SiteFiles
              site={s}
              active={space.active}
              pictures={pictures}
              loading={setBusy}
              busy={busy}
              replace={(next) => {
                change(next);
                navigate(homeId, true);
                popup(null);
                note("Черновик загружен. Правку можно отменить.");
              }}
            />
          )}
          {modal === "insert" && (
            <BlockLibrary blocks={view.blocks} insert={(k) => insert(k)} />
          )}
          {modal === "templates" && (
            <TemplatePicker
              initial={incoming}
              site={s}
              apply={(next) => {
                change(next);
                setPageId(homeId);
                setTab("blocks");
                setSelected(next.blocks[0].id);
                setPanel(false);
                popup(null);
                sidebar.current?.scrollTo(0, 0);
                canvas.current?.scrollTo(0, 0);
                note("Шаблон применён. Правку можно отменить.");
              }}
            />
          )}
          {modal === "done" && (
            <>
              <div className="ed-publication-result">
                <EmotionCat mood="happy" />
                <p>
                  {localOnly
                    ? "Страница готова к просмотру на этом компьютере. Для отправки ученикам понадобится сервер с публичным адресом."
                    : pilot
                      ? "Проверьте страницу с другого устройства. Её видит каждый, у кого есть ссылка."
                      : "Отправьте эту ссылку тем, кто хочет записаться на занятие."}
                </p>
              </div>
              {space.paidUntil && (
                <p className="w-hint">
                  Тестовый тариф «{plans[space.plan].title}» до{" "}
                  {planDate(space.paidUntil, space.zone)}. Списаний нет.
                </p>
              )}
              {s.app?.enabled && (
                <a className="w-button" href="/cabinet/crm?app=home">
                  Открыть моё приложение <Smartphone />
                </a>
              )}
              <CopyLink url={promo} />
              <a
                className="w-button bright"
                href={promo}
                target="_blank"
                rel="noreferrer"
              >
                Открыть сайт <ExternalLink />
              </a>
            </>
          )}
          {modal === "restore" && (
            <>
              <p>
                Текущий черновик заменится выбранной версией. Посетители увидят
                её только после публикации.
              </p>
              <button
                className="w-button bright"
                disabled={busy}
                onClick={() => act("restore")}
              >
                Восстановить черновик
              </button>
            </>
          )}
          {modal === "takeDown" && (
            <>
              <p>
                Страница и запись по ссылке перестанут открываться. Черновик,
                адрес и уже принятые заявки сохранятся.
              </p>
              <button
                className="w-button danger"
                disabled={busy}
                onClick={() => act("unpublish")}
              >
                Снять с публикации
              </button>
            </>
          )}
          {modal === "upgrade" && (
            <>
              <p>
                Расписание, заявки, ученики и учёт оплат доступны на тарифах
                «Сайт и CRM» и «Вся Пара».
              </p>
              <button className="w-button bright" onClick={pickPlan}>
                Посмотреть тарифы
              </button>
            </>
          )}
          {modal === "conflict" && (
            <>
              <p>
                Черновик уже сохранён из другой вкладки. Можно скачать свои
                правки перед загрузкой последней версии.
              </p>
              <a
                className="w-link"
                download="para-draft.json"
                href={
                  "data:application/json;charset=utf-8," +
                  encodeURIComponent(JSON.stringify(s, null, 2))
                }
              >
                Скачать свои правки
              </a>
              <button
                className="w-button"
                onClick={() =>
                  ctrl
                    .refresh()
                    .then(() => popup(null))
                    .catch((e) => warn(message(e)))
                }
              >
                Загрузить версию с сервера
              </button>
            </>
          )}
          {modal === "menu" && (
            <div className="ed-list">
              <button type="button" onClick={() => popup("templates")}>
                <LayoutTemplate />
                Шаблоны для репетиторов
                <ChevronRight />
              </button>
              <button
                type="button"
                onClick={() => {
                  popup(null);
                  openPublish();
                }}
              >
                <Globe2 />
                Адрес и публикация <ChevronRight />
              </button>
              <button type="button" onClick={() => popup("files")}>
                <FileArchive />
                Экспорт и импорт
                <ChevronRight />
              </button>
              {promo && (
                <a target="_blank" rel="noreferrer" href={promo}>
                  <ExternalLink />
                  Открыть сайт <ArrowUpRight />
                </a>
              )}
              <button type="button" onClick={goCRM}>
                <CalendarDays />
                Кабинет репетитора{" "}
                {space.active && entitled(space.plan, "crm") ? (
                  <ChevronRight />
                ) : (
                  <LockKeyhole />
                )}
              </button>
              <button type="button" onClick={pickPlan}>
                <Layers3 />
                Тарифы <ChevronRight />
              </button>
              <button type="button" onClick={auth}>
                <UserRound />
                Аккаунт <ChevronRight />
              </button>
              <a href="/" target="_blank" rel="noreferrer">
                <ArrowUpRight />
                Открыть «Пару»
                <ArrowUpRight />
              </a>
            </div>
          )}
        </Sheet>
      )}
    </div>
  );
}
