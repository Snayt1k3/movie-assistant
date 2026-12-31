import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { followSource } from "../../api/people";
import type { FollowList } from "../../api/people";
import type { Profile, ProfileStats } from "../../api/types";
import { Dialog } from "../../components/Dialog";
import { Notice } from "../../components/Notice";
import type { NoticeValue } from "../../components/Notice";
import { formatNumber } from "../../format";
import { PeopleList } from "../people/PeopleList";
import { followLists, followsHref, followsLabels } from "./follows";

type Props = {
  profile: Profile;
  stats: ProfileStats;
  list: FollowList;
  onChanged: () => void; // подписались или отписались: счётчики профиля поменялись
  onClose: () => void;
};

// Подписчики и подписки. Какой список открыт — в адресе: «назад» из профиля вернёт сюда же
export function FollowsDialog({ profile, stats, list, onChanged, onClose }: Props) {
  const [searchParams] = useSearchParams();
  // Своё уведомление: общее осталось бы под окном
  const [notice, setNotice] = useState<NoticeValue | null>(null);

  return (
    <Dialog labelledBy="follows-title" size="md" onClose={onClose}>
      <div className="flex h-full flex-col sm:h-[min(40rem,calc(100dvh-4rem))]">
        <div className="flex items-center justify-between gap-4 px-5 pt-5 pb-4 sm:px-7 sm:pt-6">
          <h2
            id="follows-title"
            className="text-text min-w-0 truncate font-serif text-[30px] leading-tight sm:text-4xl"
          >
            {profile.display_name}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="bg-raised hover:text-text focus-visible:outline-accent grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl focus-visible:outline-2"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-4.5"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav aria-label="Списки" className="border-line flex gap-7 border-b px-5 sm:px-7">
          {followLists.map((l) => (
            <Link
              key={l}
              to={followsHref(searchParams, l)}
              replace // «назад» закрывает окно, а не перебирает вкладки
              aria-current={l === list ? "page" : undefined}
              className="group text-subtle hover:text-text aria-[current=page]:text-text aria-[current=page]:border-accent focus-visible:outline-accent -mb-px flex items-center gap-2 border-b-2 border-transparent pt-2 pb-3.5 text-[15px] font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 aria-[current=page]:font-bold"
            >
              {followsLabels[l]}
              <span className="text-faint group-aria-[current=page]:text-accent tabular-nums">
                {formatNumber(stats[l])}
              </span>
            </Link>
          ))}
        </nav>

        <div className="flex-1 overflow-y-auto px-5 py-2 sm:px-7">
          <PeopleList
            source={followSource(profile.id, list)}
            empty={list === "followers" ? "Подписчиков пока нет." : "Подписок пока нет."}
            onFollowed={onChanged}
            notify={(text) => setNotice({ text })}
          />
        </div>
      </div>
      <Notice notice={notice} onHide={() => setNotice(null)} />
    </Dialog>
  );
}
