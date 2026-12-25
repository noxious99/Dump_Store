import React from 'react'
import { Link } from 'react-router-dom'

const linkClass = 'text-sm text-grey-x200 transition-colors hover:text-white dark:text-muted-foreground dark:hover:text-foreground'
const headingClass = 'mb-3 text-sm font-semibold text-white dark:text-foreground'

const Footer: React.FC = () => (
  <footer className="bg-grey dark:bg-sidebar">
    <div className="mx-auto max-w-7xl px-6 py-12 lg:px-8">
      <div className="flex flex-col gap-8 sm:flex-row sm:justify-between">
        <div>
          <Link to="/home" className="text-xl font-bold text-white dark:text-foreground">Tracero</Link>
          <p className="mt-3 max-w-xs text-sm text-grey-x200 dark:text-muted-foreground">
            Expenses, goals and IOUs in one place.
          </p>
        </div>
        <div className="flex gap-16">
          <nav aria-label="Product">
            <p className={headingClass}>Product</p>
            <ul className="space-y-2">
              <li><a href="#toolkit-heading" className={linkClass}>What's inside</a></li>
              <li><a href="#how-it-works-heading" className={linkClass}>How it works</a></li>
              <li><a href="#day-heading" className={linkClass}>In practice</a></li>
            </ul>
          </nav>
          <nav aria-label="Account">
            <p className={headingClass}>Account</p>
            <ul className="space-y-2">
              <li><Link to="/auth?mode=signin" className={linkClass}>Sign in</Link></li>
              <li><Link to="/auth?mode=signup" className={linkClass}>Create account</Link></li>
              <li><Link to="/reset-password" className={linkClass}>Reset password</Link></li>
            </ul>
          </nav>
        </div>
      </div>
      <p className="mt-10 border-t border-grey-x300/20 pt-6 text-sm text-grey-x200 dark:border-border dark:text-muted-foreground">
        © {new Date().getFullYear()} Tracero. All rights reserved.
      </p>
    </div>
  </footer>
)

export default Footer
