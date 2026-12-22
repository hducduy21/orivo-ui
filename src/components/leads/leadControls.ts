export const inputClass =
  'box-border w-full rounded-lg border border-(--app-border) bg-(--app-bg) px-3 py-2 text-[13.5px] text-(--app-ink) aria-invalid:border-red-600'

export function errorId(field: string): string {
  return `lead-${field}-error`
}

/** Id and ARIA of the control for `field`. */
export function controlProps(field: string, error: string | undefined) {
  return {
    id: `lead-${field}`,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId(field) : undefined,
  }
}
