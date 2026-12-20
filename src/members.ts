export interface Member {
  id: string;
  name: string;
}

export function validMembers(value: unknown): Member[] {
  if (!Array.isArray(value)) return [];
  const ids = new Set<string>();
  return value
    .filter((m): m is Member => {
      if (
        !m ||
        typeof m.id !== "string" ||
        typeof m.name !== "string" ||
        !m.name.trim() ||
        ids.has(m.id)
      )
        return false;
      ids.add(m.id);
      return true;
    })
    .map((m) => ({ id: m.id, name: m.name.trim().slice(0, 20) }));
}
export function createMember(name: string): Member {
  return { id: crypto.randomUUID(), name: name.trim().slice(0, 10) };
}
export function memberNameError(name: string, members: Member[], exceptId?: string): string | null {
  if (!name.trim()) return "名前を入力してね";
  if (Array.from(name.trim()).length > 10) return "名前は10文字までです";
  if (
    members.some(
      (m) =>
        m.id !== exceptId &&
        m.name.normalize("NFKC").toLocaleLowerCase() ===
          name.trim().normalize("NFKC").toLocaleLowerCase(),
    )
  )
    return "同じ名前が登録されています";
  return null;
}
