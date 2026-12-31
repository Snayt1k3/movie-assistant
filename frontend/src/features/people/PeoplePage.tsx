import { useState } from "react";
import { useSearchParams } from "react-router";
import { searchSource } from "../../api/people";
import { SEARCH_MAX, SEARCH_MIN } from "../../api/titles";
import { Notice } from "../../components/Notice";
import type { NoticeValue } from "../../components/Notice";
import { QueryField } from "../../components/QueryField";
import { PeopleList } from "./PeopleList";

// Поиск людей. Запрос — в адресе: «назад» из профиля возвращает тот же список
export function PeoplePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [notice, setNotice] = useState<NoticeValue | null>(null);

  const typed = (searchParams.get("q") ?? "").trim().slice(0, SEARCH_MAX);
  const q = typed.length >= SEARCH_MIN ? typed : "";

  return (
    // min-h-dvh: короткий список не должен укорачивать страницу и сбивать прокрутку
    <main className="min-h-dvh max-w-180 pt-6 pb-16 md:pt-11">
      <h1 className="text-text mb-6 font-serif text-[40px] leading-none md:mb-8 md:text-[56px]">
        Люди
      </h1>
      <QueryField
        label="Имя или @имя"
        q={q}
        // replace: «назад» уводит со страницы, а не перебирает каждый запрос
        onSearch={(next) => setSearchParams(next === "" ? {} : { q: next }, { replace: true })}
        autoFocus={q === ""}
      />
      <div className="mt-6">
        {q === "" ? (
          <p className="text-sm leading-relaxed">
            Подпишитесь на друзей, и в ленте появятся их просмотры, оценки и рецензии.
          </p>
        ) : (
          <PeopleList
            source={searchSource(q)}
            empty="Никого не нашлось. Проверьте имя или спросите у друга его @имя."
            notify={(text) => setNotice({ text })}
          />
        )}
      </div>
      <Notice notice={notice} onHide={() => setNotice(null)} />
    </main>
  );
}
