// Ссылка на профиль: по @имени, если оно есть, иначе по id
export function profilePath(user: { id: number; username: string | null }): string {
  return `/u/${user.username ?? user.id}`;
}
