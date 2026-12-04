import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import Link from '../../src/components/ui/Link'
import { currentUrl } from '../helpers'

describe('Link', () => {
  it('renders a real link with an href', () => {
    render(<Link to="/pantry">Pantry</Link>)
    expect(screen.getByRole('link', { name: 'Pantry' })).toHaveAttribute('href', '/pantry')
  })

  it('navigates within the app on a normal click', async () => {
    render(<Link to="/pantry">Pantry</Link>)
    await userEvent.click(screen.getByRole('link'))
    expect(currentUrl()).toBe('/pantry')
  })

  it('passes other props through and still calls onClick', async () => {
    const onClick = vi.fn()
    render(
      <Link to="/pantry" className="btn" onClick={onClick}>
        Pantry
      </Link>,
    )
    await userEvent.click(screen.getByRole('link'))
    expect(screen.getByRole('link')).toHaveClass('btn')
    expect(onClick).toHaveBeenCalledOnce()
  })

  it.each([
    ['ctrl-click', { ctrlKey: true }],
    ['cmd-click', { metaKey: true }],
    ['shift-click', { shiftKey: true }],
    ['middle-click', { button: 1 }],
  ])('leaves %s to the browser', (_label, options) => {
    render(<Link to="/pantry">Pantry</Link>)
    // Record whether Link let the click through, then stop jsdom from trying to follow the link itself.
    let leftToBrowser = false
    const afterLink = (event: Event) => {
      leftToBrowser = !event.defaultPrevented
      event.preventDefault()
    }
    document.addEventListener('click', afterLink)
    fireEvent.click(screen.getByRole('link'), options)
    document.removeEventListener('click', afterLink)

    expect(leftToBrowser).toBe(true)
    expect(currentUrl()).toBe('/')
  })

  it('does not navigate when onClick prevents it', async () => {
    render(
      <Link to="/pantry" onClick={(event) => event.preventDefault()}>
        Pantry
      </Link>,
    )
    await userEvent.click(screen.getByRole('link'))
    expect(currentUrl()).toBe('/')
  })
})
