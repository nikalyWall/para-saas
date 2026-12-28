export const roleNames = {
  teacher: "Репетитор",
  student: "Ученик",
  parent: "Родитель",
};
export type AppRole = keyof typeof roleNames;
export const appRoles = Object.keys(roleNames) as AppRole[];
export const moduleLabels = {
  today: "Сегодня",
  week: "Расписание",
  students: "Ученики",
  requests: "Заявки",
  ledger: "Расчёты",
  settings: "Настройки",
  schedule: "Мои занятия",
  homework: "Задания",
  history: "Дневник",
  classroom: "Онлайн-урок",
  chat: "Чат с репетитором",
  materials: "Материалы",
};
export type Module = keyof typeof moduleLabels;
export const roleModules: Record<AppRole, Module[]> = {
  teacher: [
    "today",
    "week",
    "students",
    "requests",
    "classroom",
    "homework",
    "materials",
    "ledger",
    "settings",
  ],
  student: [
    "schedule",
    "classroom",
    "homework",
    "history",
    "chat",
    "materials",
  ],
  parent: ["schedule", "classroom", "history", "homework", "chat", "materials"],
};
export const symbols = {
  cap: {
    name: "Выпускник",
    paths: ["M2 9l10-5 10 5-10 5L2 9Z", "M6 11v5q6 5 12 0v-5M22 9v8"],
  },
  book: {
    name: "Книга",
    paths: ["M12 6Q7 3 2 5v13q5-2 10 1 5-3 10-1V5q-5-2-10 1v13"],
  },
  star: {
    name: "Звезда",
    paths: ["M12 2l3 6.5 7 .9-5.2 4.9 1.4 7-6.2-3.5-6.2 3.5 1.4-7L2 9.4l7-.9Z"],
  },
  sigma: { name: "Сумма", paths: ["M19 7V4H5l7 8-7 8h14v-3"] },
  pen: {
    name: "Карандаш",
    paths: ["M4 20l5-1 12-12-4-4L5 15l-1 5ZM14 6l4 4M5 15l4 4"],
  },
  speech: {
    name: "Диалог",
    paths: ["M21 12a9 9 0 0 1-13 8l-5 1 1-5a9 9 0 1 1 17-4Z", "M8 10h8M8 14h5"],
  },
};
export type SymbolName = keyof typeof symbols;
export const brandColors = [
  "#235cd6",
  "#126552",
  "#984654",
  "#6741c3",
  "#ad4825",
  "#1b2538",
  "#006989",
  "#87316c",
] as const;
export type BrandColor = (typeof brandColors)[number];
export type RoleScreen = {
  heading: string;
  message: string;
  sections: { id: Module; label: string; visible: boolean }[];
};
export type AppDesign = {
  enabled: boolean;
  name: string;
  shortName: string;
  color: BrandColor;
  symbol: SymbolName;
  theme: "light" | "dark" | "warm";
  shape: "round" | "soft" | "square";
  layout: "grid" | "list";
  materials: string;
  screens: Record<AppRole, RoleScreen>;
};
export type AppView = Omit<AppDesign, "screens" | "enabled"> & {
  role: AppRole;
  screen: RoleScreen;
  id: string;
};
export function defaultApp(): AppDesign {
  const role = (id: AppRole, heading: string, message: string): RoleScreen => ({
    heading,
    message,
    sections: roleModules[id].map((key) => ({
      id: key,
      label: moduleLabels[key],
      visible: true,
    })),
  });
  return {
    enabled: false,
    name: "Мои занятия",
    shortName: "Занятия",
    color: brandColors[0],
    symbol: "cap",
    theme: "light",
    shape: "round",
    layout: "grid",
    materials: "",
    screens: {
      teacher: role(
        "teacher",
        "Мой день",
        "Расписание, ученики и новые заявки",
      ),
      student: role(
        "student",
        "План занятий",
        "Здесь собраны уроки, задания и обратная связь.",
      ),
      parent: role(
        "parent",
        "Как идут занятия",
        "Расписание, задания и посещаемость в одном месте.",
      ),
    },
  };
}
export function projectApp(
  design: AppDesign,
  role: AppRole,
  id: string,
): AppView {
  const { screens, enabled: _, ...common } = design;
  const screen = screens[role];
  const sections = screen.sections.filter((section) => section.visible);
  return {
    ...common,
    id,
    role,
    materials: sections.some((s) => s.id === "materials")
      ? common.materials
      : "",
    screen: { ...screen, sections },
  };
}
export function appColor(theme: AppDesign["theme"]) {
  return theme === "dark"
    ? "#11151d"
    : theme === "warm"
      ? "#f5f0e7"
      : "#f1f4f9";
}
export function appPath(role: AppRole) {
  return "/cabinet/" + (role === "teacher" ? "crm" : "learn");
}
export function appUrl(view: AppView) {
  return appPath(view.role) + "?app=" + view.id + "-" + view.role;
}
export function iconPath(view: AppView, size: number) {
  return "/app-icon/" + view.symbol + "/" + view.color.slice(1) + "/" + size;
}
