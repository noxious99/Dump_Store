// Shared class strings, so fields, buttons and chips can't drift apart.

/** Width and spacing of every signed-in page. */
export const pageShell =
  'mx-auto max-w-6xl space-y-4 px-4 pb-10 pt-1 lg:space-y-6 lg:px-8 lg:pb-14 lg:pt-4 xl:pt-8 2xl:max-w-7xl'

export const fieldClass =
  'h-12 w-full rounded-xl border border-border bg-card px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none'

const button =
  'inline-flex h-12 items-center justify-center gap-2 [&_svg]:shrink-0 rounded-xl px-5 text-sm font-bold transition-[background-color,transform] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50'

export const primaryButton = `${button} bg-primary text-primary-foreground hover:bg-accent`
export const quietButton = `${button} bg-grey-x100 text-foreground hover:bg-grey-x200`
export const dangerButton = `${button} bg-error text-white hover:bg-error/90`

/** Smaller buttons that sit in headers and rows. */
export const smallButton =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-grey-x100 disabled:pointer-events-none disabled:opacity-50'

/** Text-only action beside a section title. */
export const textButton =
  'inline-flex items-center gap-1 rounded-md text-sm font-semibold text-primary hover:underline underline-offset-4'

export const chip = (active: boolean): string =>
  `inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors active:scale-[0.97] ${
    active ? 'bg-primary/10 text-primary ring-1 ring-inset ring-primary/40' : 'bg-grey-x100 text-foreground hover:bg-grey-x200'
  }`
