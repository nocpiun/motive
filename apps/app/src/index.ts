import "@motive/ui/style.css";
import "@/style/main.css";

import { getVersionString } from "./common/global";
import { $ } from "./common/i18n";
import { Settings } from "./common/settings";
import { Motive } from "./simulator";
import { toastProvider } from "./ui/toast";

const codeFont = getComputedStyle(document.documentElement).getPropertyValue("--mt-fonts-mono");
const consoleText = `font-family: ${codeFont};font-size: 8pt;color: white`;
console.log(
  `\n%cMotive%c${getVersionString()} | Nocpiun Org\n`
  + "%cA web-based physics simulator.\n\n"
  + "%cWebpage: https://motive.nocp.space\n"
  + "%cGithub Repo: https://github.com/nocpiun/motive\n\n"
  + "%cDonate: https://nocp.space/donate\n",
  `font-family: ${codeFont};font-size: 17pt;font-weight: bold;padding: 10px`,
  `font-family: ${codeFont};font-size: 8pt;color: gray`,
  consoleText,
  consoleText,
  consoleText,
  consoleText
);

const root = document.getElementById("root");

new Motive(root);
if(Settings.get().isFirstRun) {
  toastProvider.showTitleToast($("welcome.title"), $("welcome.initialized"), Infinity);
}
