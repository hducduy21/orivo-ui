import type { ReactNode } from 'react'
import { errorId } from './leadControls'

export function FieldError({ field, error }: { field: string; error?: string }) {
  if (!error) return null
  return (
    <div id={errorId(field)} className="mt-1 text-[12.5px] text-red-600">
      {error}
    </div>
  )
}

export function Field({
  field,
  label,
  error,
  required,
  wide,
  children,
}: {
  field: string
  label: string
  error?: string
  required?: boolean
  wide?: boolean
  children: ReactNode
}) {
  return (
    <div className={`min-w-0 ${wide ? 'sm:col-span-2' : ''}`}>
      <label
        htmlFor={`lead-${field}`}
        className="mb-1 block text-[12px] font-semibold text-(--app-ink2)"
      >
        {label}
        {required && ' *'}
      </label>
      {children}
      <FieldError field={field} error={error} />
    </div>
  )
}
