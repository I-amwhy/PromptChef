import type { ReactNode } from 'react'
import './Window.css'

type WindowProps = {
  title: string
  children: ReactNode
  // Stays pinned to the bottom of the window while the body scrolls.
  footer?: ReactNode
}

// Every screen is one full-height Windows 95 window: title bar, scrolling body, optional footer.
function Window({ title, children, footer }: WindowProps) {
  return (
    <div className="window">
      <div className="window__title-bar">PromptChef - {title}</div>
      <main className="window__body">{children}</main>
      {footer && <div className="window__footer">{footer}</div>}
    </div>
  )
}

export default Window
