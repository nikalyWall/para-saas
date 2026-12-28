"use client";
import GlassTabs from "@/components/liquid-glass/glass-tabs";
import GlassSwitch from "@/components/liquid-glass/controls/Switch";
import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BatteryFull,
  Check,
  Eye,
  EyeOff,
  Wifi,
  Signal,
  GripVertical,
} from "lucide-react";
import {
  appRoles,
  roleNames,
  brandColors,
  symbols,
  defaultApp,
  projectApp,
  moduleLabels,
  type AppDesign,
  type AppRole,
  type SymbolName,
  type RoleScreen,
} from "../lib/app-design";
import { externalLink } from "../lib/site";
import { AppFace, AppIcon, icons, type AppSummary } from "./AppHome";
import { Field } from "./Basics";
import "./app-builder.css";

type Roles = { role: AppRole; setRole: (id: AppRole) => void };
function Roles({ role, setRole }: Roles) {
  return (
    <GlassTabs<AppRole>
      className="pa-roles glass-segments"
      aria-label="Роль в приложении"
      value={role}
      onValueChange={setRole}
      options={appRoles.map((id) => ({ value: id, label: roleNames[id] }))}
    />
  );
}
export function AppControls({
  value,
  role,
  setRole,
  update,
}: Roles & {
  value: AppDesign;
  update: (config: AppDesign, key?: string) => void;
}) {
  const [sections, toggle] = useState(false);
  const [from, drag] = useState<number | null>(null);
  const screen = value.screens[role];
  function patch(diff: Partial<AppDesign>, key = "") {
    update({ ...value, ...diff }, key ? "app-" + key : "");
  }
  function edit(diff: Partial<RoleScreen>, key = "") {
    patch(
      { screens: { ...value.screens, [role]: { ...screen, ...diff } } },
      key ? role + key : "",
    );
  }
  function move(i: number, to: number) {
    const rows = [...screen.sections];
    if (to < 0 || to >= rows.length || i === to) return;
    rows.splice(to, 0, ...rows.splice(i, 1));
    edit({ sections: rows });
  }
  return (
    <div className="w-stack pa-controls">
      <div className="ed-section">
        <h2>Приложение</h2>
        <div className="pa-enable dark">
          <GlassSwitch
            label="Включить в публикацию"
            size="sm"
            labelSide="right"
            theme="dark"
            color="#487dea"
            checked={value.enabled}
            onChange={(enabled) => patch({ enabled })}
          />
        </div>
        <p className="w-hint">
          Установка из браузера на главный экран.{" "}
          {value.enabled
            ? "Входит в «Вся Пара»."
            : "Настройки останутся в черновике."}
        </p>
      </div>
      <GlassTabs<"layout" | "content">
        className="ed-segment glass-segments"
        aria-label="Режим приложения"
        value={sections ? "content" : "layout"}
        onValueChange={(key) => toggle(key === "content")}
        options={[
          { value: "layout", label: "Оформление" },
          { value: "content", label: "Разделы" },
        ]}
      />
      {!sections ? (
        <>
          <Field
            title="Название приложения"
            value={value.name}
            maxLength={45}
            onChange={(e) => patch({ name: e.target.value }, "name")}
          />
          <div className="pa-app-icon">
            <AppIcon color={value.color} symbol={value.symbol} />
            <Field
              title="Подпись иконки"
              value={value.shortName}
              maxLength={14}
              onChange={(e) =>
                patch({ shortName: e.target.value }, "shortName")
              }
            />
          </div>
          <div className="ed-section">
            <h3>Иконка</h3>
            <div className="pa-symbols">
              {(Object.keys(symbols) as SymbolName[]).map((id) => (
                <button
                  type="button"
                  key={id}
                  title={symbols[id].name}
                  aria-label={symbols[id].name}
                  aria-pressed={value.symbol === id}
                  onClick={() => patch({ symbol: id })}
                >
                  <AppIcon symbol={id} color={value.color} />
                </button>
              ))}
            </div>
          </div>
          <div className="ed-section">
            <h3>Акцент</h3>
            <div className="pa-colors">
              {brandColors.map((color, i) => {
                const label = [
                  "Синий",
                  "Изумрудный",
                  "Розовый",
                  "Фиолетовый",
                  "Терракотовый",
                  "Графит",
                  "Морской",
                  "Сливовый",
                ][i];
                return (
                  <button
                    key={color}
                    type="button"
                    title={label}
                    aria-label={label}
                    aria-pressed={value.color === color}
                    onClick={() => patch({ color })}
                    style={{ background: color }}
                  >
                    {value.color === color && <Check />}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="ed-section">
            <h3>Фон</h3>
            <GlassTabs<AppDesign["theme"]>
              className="ed-segment glass-segments"
              aria-label="Фон приложения"
              value={value.theme}
              onValueChange={(theme) => patch({ theme })}
              options={[
                { value: "light", label: "Светлый" },
                { value: "warm", label: "Тёплый" },
                { value: "dark", label: "Тёмный" },
              ]}
            />
          </div>
          <div className="ed-section">
            <h3>Вид разделов</h3>
            <GlassTabs<AppDesign["layout"]>
              className="ed-segment glass-segments"
              aria-label="Вид разделов"
              value={value.layout}
              onValueChange={(layout) => patch({ layout })}
              options={[
                { value: "grid", label: "Плитки" },
                { value: "list", label: "Список" },
              ]}
            />
          </div>
          <label className="w-label">
            Углы карточек
            <select
              className="w-input"
              value={value.shape}
              onChange={(e) =>
                patch({ shape: e.target.value as AppDesign["shape"] })
              }
            >
              <option value="round">Округлые</option>
              <option value="soft">Мягкие</option>
              <option value="square">Прямые</option>
            </select>
          </label>
          <button
            className="w-button"
            type="button"
            onClick={() => {
              toggle(true);
              document.querySelector(".ed-fields")?.scrollTo(0, 0);
            }}
          >
            Настроить три кабинета
          </button>
        </>
      ) : (
        <>
          <Roles role={role} setRole={setRole} />
          <Field
            title="Заголовок экрана"
            value={screen.heading}
            maxLength={65}
            onChange={(e) => edit({ heading: e.target.value }, "heading")}
          />
          <label className="w-label">
            Приветствие
            <textarea
              className="w-input"
              rows={3}
              maxLength={200}
              value={screen.message}
              onChange={(e) => edit({ message: e.target.value }, "message")}
            />
          </label>
          <div className="ed-section">
            <h3>Быстрый доступ</h3>
            <p className="w-hint">
              Переименуйте плитки, скройте лишние и расставьте по порядку. Права
              роли в самом кабинете сохраняются.
            </p>
          </div>
          {screen.sections.map((item, i) => {
            const Icon = icons[item.id],
              label = moduleLabels[item.id];
            const patchItem = (diff: Partial<typeof item>, key = "") =>
              edit(
                {
                  sections: screen.sections.map((row) =>
                    row === item ? { ...row, ...diff } : row,
                  ),
                },
                key,
              );
            return (
              <div
                key={item.id}
                className="pa-row-edit"
                data-visible={item.visible}
                onDragOver={(e) => {
                  if (from !== null) e.preventDefault();
                }}
                onDrop={(e) => {
                  if (from !== null) {
                    e.preventDefault();
                    move(from, i);
                    drag(null);
                  }
                }}
              >
                <div
                  draggable
                  onDragStart={(e) => {
                    drag(i);
                    e.dataTransfer.setData("text/plain", item.id);
                  }}
                  onDragEnd={() => drag(null)}
                >
                  <GripVertical />
                  <Icon />
                  <span>{label}</span>
                  <button
                    type="button"
                    className="w-icon"
                    disabled={i === 0}
                    aria-label={label + " выше"}
                    onClick={() => move(i, i - 1)}
                  >
                    <ArrowUp />
                  </button>
                  <button
                    type="button"
                    className="w-icon"
                    disabled={i === screen.sections.length - 1}
                    aria-label={label + " ниже"}
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowDown />
                  </button>
                  <button
                    type="button"
                    className="w-icon"
                    aria-label={
                      (item.visible ? "Скрыть " : "Показать ") + label
                    }
                    onClick={() => patchItem({ visible: !item.visible })}
                  >
                    {item.visible ? <Eye /> : <EyeOff />}
                  </button>
                </div>
                {item.visible && (
                  <input
                    className="w-input"
                    aria-label={"Подпись · " + label}
                    value={item.label}
                    maxLength={32}
                    onChange={(e) =>
                      patchItem({ label: e.target.value }, item.id)
                    }
                  />
                )}
                {item.visible &&
                  item.id === "materials" &&
                  role !== "teacher" && (
                    <>
                      <Field
                        title="Дополнительная ссылка · необязательно"
                        type="url"
                        maxLength={600}
                        placeholder="https://…"
                        value={value.materials}
                        onChange={(e) =>
                          patch({ materials: e.target.value }, "link")
                        }
                      />
                      <p className="w-hint">
                        {externalLink(value.materials)
                          ? "Общая ссылка для всех учеников и родителей, у которых видна плитка."
                          : "Встроенная библиотека уже доступна. Дополнительно можно указать общую ссылку с https://."}
                      </p>
                    </>
                  )}
              </div>
            );
          })}
          <button
            className="w-link"
            type="button"
            onClick={() => edit(defaultApp().screens[role])}
          >
            Вернуть исходный экран роли
          </button>
        </>
      )}
    </div>
  );
}

export function AppPreview({
  design,
  role,
  setRole,
  subject,
  teacher,
  preview,
}: Roles & {
  design: AppDesign;
  subject: string;
  teacher: string;
  preview: boolean;
}) {
  const summary: AppSummary = {
    subject,
    teacher: teacher || "Репетитор",
    student: role === "teacher" ? undefined : "Миша Соколов",
    next:
      role === "teacher"
        ? "В 15:00 · Миша Соколов"
        : "В четверг в 15:00 · Онлайн",
    facts: {
      today: "3 занятия",
      week: "12 уроков",
      students: "8 учеников",
      requests: "2 новые",
      ledger: "Учёт занятий",
      settings: "Профиль и время",
      schedule: "В четверг, 15:00",
      history: "5 занятий",
      homework: "До четверга",
      classroom: role === "parent" ? "Наблюдение" : "Видео и доска",
      chat: "Задать вопрос",
      materials: "Библиотека",
    },
  };
  return (
    <div className="pa-preview" data-expanded={preview}>
      <Roles role={role} setRole={setRole} />
      <div className="pa-device">
        <div className="pa-status" aria-hidden>
          <span>9:41</span>
          <i />
          <span>
            <Signal />
            <Wifi />
            <BatteryFull />
          </span>
        </div>
        <div className="pa-glass" key={role}>
          <AppFace
            view={projectApp(design, role, "preview")}
            summary={summary}
            sample
          />
        </div>
        <div className="pa-strip" />
      </div>
      {!preview && (
        <p>
          {design.enabled ? "Войдёт в публикацию" : "Черновик приложения"} ·{" "}
          {design.shortName || "Занятия"}
        </p>
      )}
    </div>
  );
}
