import { TemplateGallery } from "../../ui/TemplateGallery";
import { Logo } from "../../ui/Basics";

export const metadata = { title: "Шаблоны сайтов репетиторов" };

export default function Examples() {
  return (
    <main className="tt-page">
      <header className="tt-mast">
        <Logo />
        <a className="tt-home" href="/studio">
          В конструктор
        </a>
      </header>
      <div className="tt-intro">
        <h1>Шаблоны для репетиторов</h1>
        <p>
          Откройте сайт и пройдите задание как ученик. В конструкторе можно
          заменить фото, переписать текст и придумать свою игру.
        </p>
      </div>
      <TemplateGallery />
      <footer className="tt-foot">
        <a href="/">На главную</a>
        <a href="/studio/photos/credits.txt">Авторы фотографий</a>
      </footer>
    </main>
  );
}
