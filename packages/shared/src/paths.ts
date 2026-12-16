export function normalizePath(path: string): string {
  return (
    path
      .split(/[?#]/, 1)[0]
      .replace(/\/+$/, '')
      .split('/')
      .map((segment) => (/^c[a-z0-9]{20,}$/.test(segment) ? '[id]' : segment))
      .join('/') || '/'
  );
}
