export const SEARCH_INPUT_ID = "title-search";

// Поле поиска стоит в шапке каждой страницы
export function focusSearch() {
  document.getElementById(SEARCH_INPUT_ID)?.focus();
}
