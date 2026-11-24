export function getPublicMediaUrl(value?: string | null): string | null {
  if (!value) return null;

  return value.startsWith("http")
    ? value
    : `/uploads/${value.replace(/^\/?uploads\//, "")}`;
}
