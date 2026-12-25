import { BookMarked, HandCoins, Info, SquareArrowOutUpRight } from "lucide";

import { type ComponentLike, type ContextMenuItemInfo, type IModal, Modal } from "@motive/ui";
import { getVersionString, version } from "@/common/global";
import { $ } from "@/common/i18n";

const repository = "https://github.com/nocpiun/motive";

function linkItem(key: string, url: string): ContextMenuItemInfo {
  return {
    text: $("modal.about.ctx.donate.links."+ key),
    icon: SquareArrowOutUpRight,
    action: () => window.open(url, "_blank")
  };
}

interface IAboutModal extends IModal {
  show(): void
}

export class AboutModal extends Modal implements IAboutModal {
  private readonly _list = <div className="info-list-container"/> as HTMLDivElement;

  public constructor(target: ComponentLike) {
    super(target, {
      closeLabel: $("common.close"),
      id: "about",
      title: $("modal.about.title"),
      icon: Info
    });

    // Footer Actions

    const donate = $("modal.about.ctx.donate");
    this._addFooterButton("donate", {
      text: donate,
      color: "primary",
      icon: HandCoins,
      contextMenuItems: [
        {
          text: donate,
          icon: HandCoins,
          action: () => window.open("https://github.com/sponsors/nocpiun", "_blank")
        },
        { separator: true },
        {
          text: $("modal.about.ctx.donate.links"),
          subItems: [
            linkItem("repo", repository),
            linkItem("homepage", "https://github.com/NriotHrreion"),
            linkItem("website", "https://nocp.space")
          ]
        }
      ]
    }, "left", () => window.open("https://nocp.space/donate", "_blank"));

    this._addFooterButton("changelog", {
      text: $("modal.about.changelog"),
      variant: "outline",
      icon: BookMarked
    });

    // Project Information

    this._container.appendChild(
      <div className="basic-info-container">
        <div className="title-container">
          <h2>{$("app.name")}</h2>
          <span className="version-number">v{version}</span>
        </div>
        <div className="copyright-container">
          <span>By Nocpiun Org / Copyright (c) {new Date().getFullYear()} NriotHrreion</span>
        </div>
      </div>
    );

    this._container.appendChild(this._list);
    this._addInfoListItem($("modal.about.version"), getVersionString());
    this._addInfoListItem($("modal.about.repo"), "nocpiun/motive", repository);
    this._addInfoListItem(
      $("modal.about.license"),
      "GPL-3.0-only",
      "https://www.gnu.org/licenses/gpl-3.0.html"
    );
  }

  private _addInfoListItem(name: string, content: string, link?: string): void {
    const value = (
      link
      ? (
        <a
          className="info-list-item-content"
          href={link}
          target="_blank"
          rel="noreferrer"
        >
          {content}
        </a>
      )
      : <span className="info-list-item-content">{content}</span>
    );

    this._list.appendChild(
      <div className="info-list-item">
        <span className="info-list-item-name">{name}</span>
        {value}
      </div>
    );
  }
}
