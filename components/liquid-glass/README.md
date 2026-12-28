# Liquid Glass UI в «Паре»

Автор библиотеки — Bilal Abdullah Gürşen. Код сохранён под [лицензией MIT](LICENSE). Копия лицензии доступна и в статической части сайта, в `/studio/liquid-glass-license.txt`.

- [Исходный проект](https://github.com/bilalgursen/liquid-glass)
- [Документация для интеграции](https://liquidglass.onemorethink.dev/llms.txt)
- [Пакет компонентов shadcn](https://liquidglass.onemorethink.dev/r/liquid-glass.json)

Из пакета взяты исходники кнопки, вкладок, переключателя, ползунка и карточки вместе с их зависимостями. Файлы TypeScript и TSX скопированы из реестра без правок. При обновлении сверьте зависимости с `package-lock.json` и проверьте лицензию.

Настройка темы и размеры элементов находятся в `app/liquid.css`, `ui/surfaces.css`, `ui/landing/surfaces.css` и стилях конкретных экранов. Tailwind v4 сканирует только папку компонентов. Глобальный сброс Preflight отключён. В старых темах кабинета и на сайтах преподавателей сохранены их собственные типографика и цветовые настройки.

Проверяйте мышь, сенсорный ввод, клавиатуру, уменьшение движения и режим без WebGL. Для локальной проверки в Chrome выполните `npm run check` из корня проекта после `npm run setup`.
