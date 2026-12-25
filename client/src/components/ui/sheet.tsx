import * as React from "react"
import * as SheetPrimitive from "@radix-ui/react-dialog"
import { cva, type VariantProps } from "class-variance-authority"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

const Sheet = SheetPrimitive.Root

const SheetTrigger = SheetPrimitive.Trigger

const SheetClose = SheetPrimitive.Close

const SheetPortal = SheetPrimitive.Portal

const SheetOverlay = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Overlay
    className={cn("overlay-fade fixed inset-0 z-50 bg-black/50", className)}
    {...props}
    ref={ref}
  />
))
SheetOverlay.displayName = SheetPrimitive.Overlay.displayName

// A "bottom" sheet is a phone pattern. From md up the same content sits in a
// centered dialog, so no caller has to build both.
const sheetVariants = cva("fixed z-50 bg-card shadow-xl outline-none", {
  variants: {
    side: {
      top: "sheet-top inset-x-0 top-0 border-b p-6",
      bottom:
        "sheet-bottom inset-x-0 bottom-0 p-6 md:inset-x-0 md:top-1/2 md:bottom-auto md:mx-auto md:max-w-md md:rounded-2xl md:border",
      left: "sheet-left inset-y-0 left-0 h-full w-3/4 border-r p-6 sm:max-w-sm",
      right: "sheet-right inset-y-0 right-0 h-full w-3/4 border-l p-6 sm:max-w-sm",
    },
  },
  defaultVariants: {
    side: "right",
  },
})

interface SheetContentProps
  extends React.ComponentPropsWithoutRef<typeof SheetPrimitive.Content>,
    VariantProps<typeof sheetVariants> {}

/** Pull distance that counts as "let go to close". */
const DISMISS_PX = 90

const SheetContent = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Content>,
  SheetContentProps
>(({ side = "right", className, children, ...props }, ref) => {
  const closeRef = React.useRef<HTMLButtonElement>(null)
  const drag = React.useRef<{ startY: number; sheet: HTMLElement } | null>(null)

  // The grab handle works like a native sheet: pull down to close
  const onDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    const sheet = e.currentTarget.closest<HTMLElement>("[role=dialog]")
    if (!sheet) return
    drag.current = { startY: e.clientY, sheet }
    e.currentTarget.setPointerCapture(e.pointerId)
    sheet.style.transition = "none"
  }
  const onDragMove = (e: React.PointerEvent) => {
    if (!drag.current) return
    const dy = Math.max(e.clientY - drag.current.startY, 0)
    drag.current.sheet.style.transform = `translateY(${dy}px)`
  }
  const onDragEnd = (e: React.PointerEvent) => {
    if (!drag.current) return
    const { sheet, startY } = drag.current
    drag.current = null
    if (e.clientY - startY > DISMISS_PX) {
      closeRef.current?.click()
      return
    }
    sheet.style.transition = "transform 200ms ease"
    sheet.style.transform = ""
  }

  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        ref={ref}
        aria-describedby={undefined}
        className={cn(sheetVariants({ side }), className)}
        {...props}
      >
        {side === "bottom" && (
          <div
            aria-hidden
            onPointerDown={onDragStart}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragEnd}
            className="md:hidden absolute inset-x-0 top-0 z-10 mx-auto flex h-6 w-32 cursor-grab touch-none justify-center pt-2"
          >
            <span className="h-1 w-9 rounded-full bg-grey-x300" />
          </div>
        )}
        {children}
        <SheetPrimitive.Close
          ref={closeRef}
          className="absolute right-3 top-3.5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-grey-x100 text-muted-foreground transition-colors hover:bg-grey-x200 hover:text-foreground"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPortal>
  )
})
SheetContent.displayName = SheetPrimitive.Content.displayName

const SheetHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-2 text-left",
      className
    )}
    {...props}
  />
)
SheetHeader.displayName = "SheetHeader"

const SheetFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
      className
    )}
    {...props}
  />
)
SheetFooter.displayName = "SheetFooter"

const SheetTitle = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Title>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Title
    ref={ref}
    className={cn("text-lg font-semibold text-foreground", className)}
    {...props}
  />
))
SheetTitle.displayName = SheetPrimitive.Title.displayName

const SheetDescription = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Description>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
))
SheetDescription.displayName = SheetPrimitive.Description.displayName

export {
  Sheet,
  SheetPortal,
  SheetOverlay,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
