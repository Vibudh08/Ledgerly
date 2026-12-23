import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { classNames } from '../../utils/classNames'

export const controlClassName = 'min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-100 disabled:text-slate-500'

interface FieldProps {
  id: string
  label: string
  error?: string
  hint?: string
  required?: boolean
  children: ReactNode
}

export function Field({ id, label, error, hint, required, children }: FieldProps) {
  const helpId = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div className="min-w-0">
      <label className="mb-1.5 block text-sm font-semibold text-slate-700" htmlFor={id}>
        {label}{required && <span className="ml-1 text-rose-500">*</span>}
      </label>
      {children}
      {error ? <p className="mt-1.5 text-xs font-medium text-rose-600" id={helpId}>{error}</p> : hint ? <p className="mt-1.5 text-xs text-slate-500" id={helpId}>{hint}</p> : null}
    </div>
  )
}

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  id: string
  label: string
  error?: string
  hint?: string
  required?: boolean
}

export function TextField({ id, label, error, hint, required, className, ...props }: TextFieldProps) {
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required}>
      <input aria-describedby={error || hint ? `${id}-${error ? 'error' : 'hint'}` : undefined} aria-invalid={Boolean(error)} className={classNames(controlClassName, className)} id={id} {...props} />
    </Field>
  )
}

interface SelectOption {
  label: string
  value: string
}

interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  id: string
  label: string
  options: SelectOption[]
  error?: string
  hint?: string
  required?: boolean
  placeholder?: string
}

export function SelectField({ id, label, options, error, hint, required, placeholder, className, ...props }: SelectFieldProps) {
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required}>
      <select aria-describedby={error || hint ? `${id}-${error ? 'error' : 'hint'}` : undefined} aria-invalid={Boolean(error)} className={classNames(controlClassName, className)} id={id} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </Field>
  )
}

interface TextAreaFieldProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  id: string
  label: string
  error?: string
  hint?: string
  required?: boolean
}

export function TextAreaField({ id, label, error, hint, required, className, ...props }: TextAreaFieldProps) {
  return (
    <Field id={id} label={label} error={error} hint={hint} required={required}>
      <textarea aria-describedby={error || hint ? `${id}-${error ? 'error' : 'hint'}` : undefined} aria-invalid={Boolean(error)} className={classNames(controlClassName, 'min-h-24 resize-y', className)} id={id} {...props} />
    </Field>
  )
}

interface CheckFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> {
  id: string
  label: string
  description?: string
}

export function CheckField({ id, label, description, ...props }: CheckFieldProps) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5" htmlFor={id}>
      <input className="mt-0.5 size-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" id={id} type="checkbox" {...props} />
      <span>
        <span className="block text-sm font-semibold text-slate-800">{label}</span>
        {description && <span className="mt-0.5 block text-xs leading-5 text-slate-500">{description}</span>}
      </span>
    </label>
  )
}
