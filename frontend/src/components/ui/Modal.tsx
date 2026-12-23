import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from './Button'

interface ModalProps {
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  width?: 'wide' | 'normal'
}

export function Modal({ title, description, onClose, children, width = 'normal' }: ModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section aria-describedby={description ? 'modal-description' : undefined} aria-labelledby="modal-title" aria-modal="true" className={`max-h-[94vh] w-full overflow-y-auto rounded-t-3xl border border-white/80 bg-white shadow-2xl shadow-slate-950/20 sm:rounded-3xl ${width === 'wide' ? 'max-w-3xl' : 'max-w-xl'}`} role="dialog">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:px-7">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-950" id="modal-title">{title}</h2>
            {description && <p className="mt-1 text-sm leading-5 text-slate-500" id="modal-description">{description}</p>}
          </div>
          <Button aria-label="Close dialog" className="size-9 min-h-9 p-0" icon={<X size={17} />} onClick={onClose} variant="ghost" />
        </header>
        <div className="px-5 py-5 sm:px-7 sm:py-6">{children}</div>
      </section>
    </div>
  )
}
