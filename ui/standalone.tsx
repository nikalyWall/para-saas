// Entry point for a downloaded HTML site. It imports no builder, session or booking code.
import { createRoot } from "react-dom/client";
import { TrialGame, type PlayProps } from "./TrialGame";
for (const host of document.querySelectorAll<HTMLElement>("[data-activity]")) {
  const { game, contact } = JSON.parse(host.dataset.activity!) as PlayProps;
  createRoot(host).render(<TrialGame game={game} contact={contact} />);
}
