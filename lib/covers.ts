// Layout and palette are independent, so a tutor can keep their content while restyling it.
export const coverLooks = {
  school: "Чертёж",
  exam: "Экзамен",
  languages: "Открытка",
  primary: "Букварь",
  russian: "Издательство",
  coding: "Терминал",
  creative: "Гончарная мастерская",
  physics: "Спектр",
  chemistry: "Лаборатория",
  geography: "Экспедиция",
  history: "Архив",
  music: "Камерный зал",
  biology: "Ботаника",
} as const;
export type CoverLook = keyof typeof coverLooks;
