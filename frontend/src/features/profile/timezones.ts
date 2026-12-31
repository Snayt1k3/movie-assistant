export type Zone = {
  id: string; // IANA: Europe/Belgrade — это и уходит на сервер
  city: string; // Belgrade — русских названий городов в браузере нет
  name: string; // «Центральная Европа» — русское название зоны от Intl
  offset: string; // UTC+1
  search: string; // всё вместе в нижнем регистре, по нему ищем
};

let cache: Zone[] | null = null;

// Список поясов браузера (~420). current — пояс пользователя: в списке браузера его может не быть
// (например, «UTC»), а показать его в форме нужно.
export function allZones(current: string): Zone[] {
  if (cache === null) {
    const ids = Intl.supportedValuesOf("timeZone");
    if (!ids.includes("UTC")) ids.push("UTC");
    cache = ids.map(describe).sort((a, b) => offsetMinutes(a.offset) - offsetMinutes(b.offset));
  }
  if (cache.some((zone) => zone.id === current)) return cache;
  return [describe(current), ...cache];
}

export function findZone(zones: Zone[], id: string): Zone | undefined {
  return zones.find((zone) => zone.id === id);
}

// Каждое слово запроса должно найтись — как есть или латиницей: «моск» → Москва,
// «бел» → Belgrade, «europe bel» → Europe/Belgrade. Сначала те, где с запроса начинается
// город или русское название, потом остальные совпадения.
export function searchZones(zones: Zone[], query: string): Zone[] {
  const words = query.toLocaleLowerCase("ru").split(/\s+/).filter(Boolean);
  if (words.length === 0) return zones;

  const variants = words.map((word) => [word, transliterate(word)]);
  const found = zones.filter((zone) =>
    variants.every((forms) => forms.some((form) => zone.search.includes(form))),
  );
  const [first] = variants;
  const startsWith = (zone: Zone) =>
    first.some(
      (form) =>
        zone.city.toLocaleLowerCase("ru").startsWith(form) ||
        zone.name.toLocaleLowerCase("ru").startsWith(form),
    );
  return [...found.filter(startsWith), ...found.filter((zone) => !startsWith(zone))];
}

const latin: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "e",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "kh",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
};

function transliterate(word: string): string {
  return Array.from(word, (char) => latin[char] ?? char).join("");
}

function describe(id: string): Zone {
  const city = (id.split("/").at(-1) ?? id).replaceAll("_", " ");
  const name = zonePart(id, "longGeneric").replace(/^GMT.*/, "Всемирное время");
  const offset = zonePart(id, "shortOffset").replace("GMT", "UTC").replace(/^UTC$/, "UTC+0");
  return {
    id,
    city,
    name,
    offset,
    search: `${id} ${city} ${name} ${offset}`.toLocaleLowerCase("ru"),
  };
}

function zonePart(id: string, style: "longGeneric" | "shortOffset"): string {
  try {
    const parts = new Intl.DateTimeFormat("ru", {
      timeZone: id,
      timeZoneName: style,
    }).formatToParts();
    return parts.find((part) => part.type === "timeZoneName")?.value ?? id;
  } catch {
    return id; // пояс, которого браузер не знает
  }
}

// «UTC+5:30» → 330, для сортировки с запада на восток
function offsetMinutes(offset: string): number {
  const match = /([+-−])(\d+)(?::(\d+))?/.exec(offset);
  if (match === null) return 0;
  const sign = match[1] === "+" ? 1 : -1;
  return sign * (Number(match[2]) * 60 + Number(match[3] ?? 0));
}
