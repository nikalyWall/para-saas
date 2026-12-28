// Build a portable, offline walkthrough from successful browser checks.
// The file embeds only explicitly selected screenshots from the disposable DB.
import {
  readFileSync as read,
  mkdirSync,
  writeFileSync,
  statSync,
} from "node:fs";
import sharp from "sharp";
const utf = (file) => read(file, "utf8").trim();
const root = ".local/builder-qa/";
const slides = [
  {
    id: "site",
    section: "Конструктор сайта",
    title: "Сначала макет, потом подписка",
    lead: "Соберите личный сайт репетитора. Меняйте тексты прямо на странице и сразу смотрите, как их увидит ученик.",
    note: "13 готовых макетов, 17 типов блоков и до 12 страниц. Изменения сохраняются в черновике.",
    images: [
      ["website-builder", "Редактирование обложки в конструкторе сайта"],
    ],
  },
  {
    id: "exercises",
    section: "Знакомство с репетитором",
    title: "Попробовать до записи",
    lead: "Уравняйте весы, составьте фразу или проведите робота по карте. Выбрав предмет, ученик сразу может попробовать задание.",
    note: "После игры можно связаться с преподавателем. Вход и оплата ученику не нужны.",
    images: [
      ["template-phone", "Галерея шаблонов"],
      ["activity-balance", "Математика на весах"],
      ["activity-route", "Программа для робота"],
    ],
  },
  {
    id: "start",
    section: "Начало работы",
    title: "С телефона тоже можно",
    lead: "Выберите предмет и зарегистрируйтесь. «Пара» откроет подходящий макет в редакторе.",
    note: "Подставьте свои контакты, настройте запись и проверьте предпросмотр. До публикации карта и подписка не нужны.",
    images: [
      ["phone-subject", "Выбор предмета и регистрация"],
      ["phone-builder", "Макет для репетитора по физике"],
    ],
  },
  {
    id: "app",
    section: "Конструктор приложения",
    title: "Свой экран для каждой роли",
    lead: "Задайте название, значок, цвет и форму карточек. Ученик может видеть видеокласс первым, а родитель — расписание ребёнка.",
    note: "Вкладки над телефоном переключают предпросмотр. У каждой роли своё приветствие и свои разделы.",
    images: [
      ["application-builder", "Настройка разделов мобильного приложения"],
    ],
  },
  {
    id: "plans",
    section: "Публикация",
    title: "Два месяца в подарок",
    lead: "Сайт стоит 990 ₽ в месяц. С уроками и CRM — 2 990 ₽. С кабинетом родителя, PWA и ботом — 4 990 ₽.",
    note: "Год стоит как десять месяцев. На полном тарифе экономия составит 9 980 ₽. Оплата тестовая, без списаний и автопродления.",
    images: [
      ["checkout-ready", "Подтверждение годовой подписки перед публикацией"],
    ],
  },
  {
    id: "inbox",
    section: "Личная запись",
    title: "Заявки с вашего сайта",
    lead: "Ученик выбирает занятие и время или просто оставляет вопрос. Репетитор отвечает и создаёт карточку ученика.",
    note: "В «Паре» нет каталога репетиторов. Полученные за занятия деньги преподаватель отмечает вручную. Этот учёт видит только он.",
    images: [["crm-inbox", "Одна заявка с временем и одна с вопросом"]],
  },
  {
    id: "lesson",
    section: "Онлайн-урок",
    title: "Одна доска на двоих",
    lead: "Репетитор и ученик разговаривают по видео и рисуют вместе. Приглашённый родитель может наблюдать за уроком.",
    note: "На снимке оба участника вошли без камер. После завершения урока доска остаётся в материалах. Видео и звук не записываются.",
    images: [["room-board", "Общая доска на уроке французского без камер"]],
  },
  {
    id: "study",
    section: "Домашняя работа",
    title: "От задания до проверки",
    lead: "Укажите срок и приложите текст, ссылку или фото. Ученик сдаёт решение, получает комментарий и при необходимости пробует ещё раз.",
    note: "Родитель видит историю ответов и результат проверки. Отправить работу может сам ученик.",
    images: [
      ["study-answer", "Ответ ученика с фотографией"],
      ["study-parent", "Доработка и принятый ответ в кабинете родителя"],
    ],
  },
  {
    id: "roles",
    section: "Три кабинета",
    title: "Занятия под рукой",
    lead: "Приложение устанавливается из браузера. Репетитор видит свой рабочий день, ученик — ближайший урок, родитель — занятия ребёнка.",
    note: "Это экраны опубликованного тестового приложения с разными правами доступа. Ученик и родитель входят по отдельным приглашениям.",
    images: [
      ["pwa-teacher", "Репетитор"],
      ["pwa-student", "Ученик"],
      ["pwa-parent", "Родитель"],
    ],
  },
];
const uri = (file, mime) =>
  "data:" + mime + ";base64," + read(file).toString("base64");
const font = utf("public/fonts.css").replace(
  /url\(\/(manrope-[\w-]+\.woff2)\)/g,
  (_, file) => 'url("' + uri("public/" + file, "font/woff2") + '")',
);
const wave = uri("public/studio/refraction.svg", "image/svg+xml");
const logo = uri("public/mark.svg", "image/svg+xml");
const fontLicense = utf("node_modules/@fontsource-variable/manrope/LICENSE");
const frames = [];
for (const [index, item] of slides.entries()) {
  const images = [];
  for (const [name, alt] of item.images) {
    const shot = await sharp(root + name + ".png")
      .webp({ quality: 94, smartSubsample: true })
      .toBuffer({ resolveWithObject: true });
    images.push(
      `<button class="shot" aria-label="Увеличить · ${alt}"><img width="${shot.info.width}" height="${shot.info.height}" src="data:image/webp;base64,${shot.data.toString("base64")}" alt="${alt}"></button>`,
    );
  }
  frames.push(`<section id="${item.id}"${index ? " hidden" : ""}>
      <div class="copy">
        <span class="kicker"><b>${String(index + 1).padStart(2, "0")}</b> ${item.section}</span>
        <h1>${item.title}</h1><p>${item.lead}</p><p class="note">${item.note}</p>
      </div>
      <div class="gallery count-${images.length}">${images.join("")}</div>
    </section>`);
}
const page = `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Пара · Путь от макета до урока</title>
<style>
${font}
*{box-sizing:border-box}
html{background:#080c15;color-scheme:dark}
body{margin:0;background:linear-gradient(111deg,#0b1326aa,#090f1dbb),url("${wave}") center/100% 100% no-repeat,radial-gradient(85% 112% at 99% 0%,#534197b0,transparent),radial-gradient(60% 90% at 8% 25%,#194079,transparent);color:#f8faff;font:500 16px/1.5 "Manrope Variable",system-ui,sans-serif;min-height:100vh;min-height:100dvh;display:grid;grid-template-rows:auto 1fr auto}
header,main,footer{width:min(92%,1640px);margin:0 auto}
header,footer,.controls,.brand,nav,.kicker,button,.open,.gallery{display:flex;align-items:center}
header,footer{justify-content:space-between;gap:12px;padding:24px 0}
header{border-bottom:1px solid #d6e1ff22}
.brand{gap:9px;font-weight:650;font-size:25px;letter-spacing:-.04em}
.brand img{filter:brightness(0) invert(1);width:30px}
.brand small{font-size:14px;margin-left:16px;border-left:1px solid #ffffff38;padding-left:22px;letter-spacing:0;color:#c1cfe4;font-weight:500}
a,button{font:inherit;color:inherit;text-decoration:none;cursor:pointer}
.open,button{border:1px solid #d3dfff36;box-shadow:inset 0 1px 0 #dfeeff33,0 4px 12px #0001;border-radius:44px;background:#c3d7ff11;justify-content:center}
.open{font-size:14px;background:#e8f2ff;color:#101a30;min-height:43px;padding:9px 20px;gap:10px;font-weight:700}
.open:hover{background:#fff}
.open span{font-size:18px}
:focus-visible{outline:3px solid #9fccff;outline-offset:4px}
main{align-self:center}
section:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.87fr);align-items:center;gap:clamp(32px,4.5vw,94px);padding:36px 0}
.kicker{gap:12px;color:#bcd7ff;font-size:clamp(13px,1.02vw,17px);font-weight:650;letter-spacing:.005em}
.kicker b{color:#c9e3ff;border:1px solid #badcff2b;border-radius:30px;background:#74afff18;padding:3px 10px;font-variant-numeric:tabular-nums}
h1{font-size:clamp(36px,4.25vw,76px);line-height:1.08;font-weight:600;margin:23px 0 24px;letter-spacing:-.055em;text-wrap:balance}
p{font-size:clamp(16px,1.29vw,23px);letter-spacing:-.015em;color:#ebf2ff;margin:0 0 18px;max-width:44ch;line-height:1.55}
.note{font-size:clamp(14px,1.07vw,18px);color:#b7c7df;margin:0}
.gallery{min-width:0;justify-content:center;gap:clamp(8px,1.1vw,20px)}
.shot{padding:0;cursor:zoom-in;border:0;display:block;min-width:0;position:relative;background:none}
.shot img{display:block;width:100%;height:auto;max-height:70vh;object-fit:contain;box-shadow:0 30px 100px #02040f73,0 0 0 1px #becdff49,0 0 0 7px #e4f1ff0a;border-radius:clamp(12px,1.25vw,22px)}
.shot:hover img{outline:2px solid #8cbcffb8}
.gallery:not(.count-1) .shot{max-width:min(29vh,36%)}
.gallery:not(.count-1) img{border-radius:clamp(15px,2vw,38px)}
.count-1 .shot{width:min(100%,103vh)}
footer{border-top:1px solid #d9e5ff23;color:#bdd0e7;font-size:14px}
.controls{gap:15px}
.controls button,dialog button{width:46px;height:46px;font-size:21px;border-radius:100%;color:white}
.controls button:hover,dialog button:hover{background:#688ceb69}
.controls button[disabled]{opacity:.35;cursor:default}
.controls span{font-variant-numeric:tabular-nums;font-weight:600;color:#f5f8ff}
nav{gap:7px}
nav a{display:flex;align-items:center;height:44px}
nav a:after{content:"";height:5px;border-radius:25px;background:#c1d3ff38;width:clamp(28px,3vw,50px)}
nav a[aria-current]:after{background:#a8ccff;box-shadow:0 0 13px #749fff87}
nav a:hover:after{background:#d9e7ff}
dialog{max-width:98vw;max-height:98dvh;border:0;background:transparent;padding:0;overflow:visible;color:white}
dialog::backdrop{background:#050914ef;backdrop-filter:blur(20px)}
dialog img{display:block;max-width:96vw;max-height:94dvh;border-radius:18px;cursor:zoom-out}
dialog button{position:fixed;right:16px;top:16px;background:#1c2b49}
@media(max-width:900px){
  body{background-size:cover}
  header,main,footer{width:min(90%,680px)}
  header,footer{padding:14px 0}
  section:not([hidden]){grid-template-columns:1fr;gap:30px;padding:26px 0}
  .copy{max-width:660px}
  h1{font-size:clamp(34px,6.5vw,50px);margin:12px 0}
  p{margin:0 0 9px;max-width:60ch}
  .note{font-size:14px}
  .help{display:none}
  .brand small{display:none}
  .open{padding:7px 15px;font-size:13px}
  .gallery:not(.count-1) .shot{max-width:min(25vh,38%)}
  .gallery.count-3 .shot{max-width:31%}
  .shot img{box-shadow:0 14px 42px #0004,0 0 0 1px #c2dbff47}
  nav{gap:4px}
  nav a:after{width:clamp(14px,4.9vw,32px)}
  .controls{gap:9px}
  .controls button{width:42px;height:42px}
  footer{position:sticky;bottom:0;background:#091126db;backdrop-filter:blur(20px)}
  .controls span{font-size:12px}
}
@media(max-width:420px){.controls span{display:none}}
@media print{body{display:block;background:white;color:black}footer,header{display:none}section[hidden],section:not([hidden]){display:block;break-after:page}p,.kicker,.note{color:black}h1{font-size:36px}.gallery{margin:34px auto}.shot img{max-height:52vh}}
</style></head>
<body>
<header><div class="brand"><img src="${logo}" alt="">Пара<small>От макета до урока</small></div>
<a class="open" href="http://127.0.0.1:8965/" target="_blank" rel="noreferrer" title="Локальная версия на этом компьютере">Открыть «Пару» <span aria-hidden="true">↗</span></a></header>
<main aria-live="polite">${frames.join("\n")}</main>
<footer>
  <nav aria-label="Экраны обзора">${slides.map((it) => `<a href="#${it.id}" title="${it.section}" aria-label="${it.section}"></a>`).join("")}</nav>
  <span class="help">Нажмите на снимок, чтобы увеличить</span>
  <div class="controls"><span></span><button id="previous" aria-label="Назад">←</button><button id="next" aria-label="Дальше">→</button></div>
</footer>
<dialog aria-label="Снимок экрана"><img alt=""><button aria-label="Закрыть">×</button></dialog>
<script>
const sections=Array.from(document.querySelectorAll("section")), toc=Array.from(document.querySelectorAll("nav a"));
const light=document.querySelector("dialog"), left=document.querySelector("#previous"), right=document.querySelector("#next");
let current=0;
function render(){
  current=Math.max(0,sections.findIndex(s=>"#"+s.id===location.hash));
  sections.forEach((s,i)=>{s.hidden=i!==current;toc[i].toggleAttribute("aria-current",i===current);if(i===current)toc[i].setAttribute("aria-current","step")});
  left.disabled=current===0;
  right.textContent=current===sections.length-1?"↺":"→";
  right.setAttribute("aria-label",current===sections.length-1?"В начало":"Дальше");
  document.querySelector(".controls span").textContent=(current+1)+" / "+sections.length;
  if(light.open)light.close();
  document.title="Пара · "+sections[current].querySelector("h1").textContent;
  window.scrollTo(0,0);
}
function go(i){
  if(i<0)return;
  history.pushState(null,"","#"+sections[i%sections.length].id);
  render();
}
toc.forEach((a,i)=>a.onclick=e=>{e.preventDefault();go(i)});
window.addEventListener("popstate",render);
window.addEventListener("hashchange",render);
left.onclick=()=>go(current-1);
right.onclick=()=>go(current+1);
document.addEventListener("keydown",e=>{
  if(light.open||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==="ArrowRight")go(current+1);
  if(e.key==="ArrowLeft")go(current-1);
});
document.querySelectorAll(".shot").forEach(button=>button.onclick=()=>{
  const image=light.querySelector("img");
  image.src=button.firstChild.src;
  image.alt=button.firstChild.alt;
  light.showModal();
});
light.onclick=()=>light.close();
render();
</script>
<!-- ${fontLicense.replaceAll("--", "—")} -->
</body></html>`;
mkdirSync("outputs", { recursive: true });
const target = "outputs/Пара — обзор.html";
writeFileSync(target, page);
console.log(
  "Обзор ·",
  frames.length,
  "экранов ·",
  Math.round(statSync(target).size / 1024),
  "КБ ·",
  target,
);
