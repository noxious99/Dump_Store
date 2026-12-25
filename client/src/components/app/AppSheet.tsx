import React from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

interface AppSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** Hide the title visually when the content already says what it is. */
  hideTitle?: boolean
  /** Stays pinned under the scrolling body, in thumb reach. */
  footer?: React.ReactNode
  /** Fill the screen height instead of hugging the content. */
  tall?: boolean
  className?: string
  bodyClassName?: string
  /** Children bring their own scrolling body and footer. */
  bare?: boolean
  children: React.ReactNode
}

/**
 * The one sheet layout: title on top, body scrolls, action pinned at the
 * bottom. A bottom sheet on phones, a centered dialog from md up.
 */
const AppSheet: React.FC<AppSheetProps> = ({
  open, onOpenChange, title, hideTitle, footer, tall, className, bodyClassName, bare, children,
}) => (
  <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent
      side="bottom"
      className={cn(
        'flex flex-col rounded-t-3xl p-0 max-h-[92dvh] md:max-h-[86dvh]',
        tall && 'h-[92dvh] md:h-auto',
        className
      )}
    >
      <SheetHeader className={hideTitle ? 'sr-only' : 'shrink-0 px-5 pb-3 pr-14 pt-6'}>
        <SheetTitle className="text-lg font-bold leading-7 text-foreground">{title}</SheetTitle>
      </SheetHeader>
      {bare ? children : (
        <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain px-5', hideTitle && 'pt-6', bodyClassName)}>
          {children}
        </div>
      )}
      {footer && <div className="shrink-0 px-5 pt-3">{footer}</div>}
    </SheetContent>
  </Sheet>
)

export default AppSheet
