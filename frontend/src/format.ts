const pluralRules = new Intl.PluralRules("ru");
const numberFormat = new Intl.NumberFormat("ru");

// Формы слова для 1, 2 и 5: ["подписчик", "подписчика", "подписчиков"]
export type WordForms = readonly [one: string, few: string, many: string];

// Только слово: 21 → «подписчик», 64 → «подписки»
export function pluralWord(n: number, forms: WordForms): string {
  const rule = pluralRules.select(n);
  if (rule === "one") return forms[0];
  if (rule === "few") return forms[1];
  return forms[2];
}

// Число со словом: «1 248 серий»
export function plural(n: number, forms: WordForms): string {
  return `${formatNumber(n)} ${pluralWord(n, forms)}`;
}

// Разряды через неразрывный пробел: 1 248
export function formatNumber(n: number): string {
  return numberFormat.format(n);
}

// «марта 2024» — месяц в родительном падеже, для фраз «с марта 2024»
export function monthYear(iso: string): string {
  const date = new Date(iso);
  // Родительный падеж месяц получает только рядом с днём: «1 марта»
  const month = new Intl.DateTimeFormat("ru", { day: "numeric", month: "long" })
    .formatToParts(date)
    .find((part) => part.type === "month")?.value;
  return `${month ?? ""} ${date.getFullYear()}`;
}
