import type { ReactNode } from 'react'
import { goBack } from '../../lib/router'
import { BackIcon } from '../ui/icons'
import './TopBar.css'

// Toolbar under the title bar: a back button, then whatever the screen adds.
type TopBarProps = { children?: ReactNode }

function TopBar({ children }: TopBarProps) {
  return (
    <div className="top-bar">
      <button type="button" className="btn btn--icon" onClick={() => goBack()} aria-label="Back">
        <BackIcon />
      </button>
      {children}
    </div>
  )
}

export default TopBar
