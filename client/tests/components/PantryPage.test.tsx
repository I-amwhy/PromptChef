import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import PantryPage from '../../src/pages/PantryPage'
import { fakeApi } from '../helpers'

const pantryItems = () =>
  within(screen.getByRole('list'))
    .getAllByRole('listitem')
    .map((item) => item.textContent)

describe('PantryPage', () => {
  it('shows Loading… and then the saved items', async () => {
    fakeApi(['Eggs', 'Milk'])
    render(<PantryPage />)
    expect(screen.getByText('Loading…')).toBeInTheDocument()
    await waitFor(() => expect(pantryItems()).toEqual(['Eggs', 'Milk']))
  })

  it('says how to add items when the pantry is empty', async () => {
    render(<PantryPage />)
    expect(await screen.findByText('Your pantry is empty. Press + to add ingredients.')).toBeInTheDocument()
  })

  it('adds ingredients through the + button', async () => {
    const api = fakeApi(['Eggs'])
    const user = userEvent.setup()
    render(<PantryPage />)
    const plus = screen.getByRole('button', { name: 'Add ingredient' })

    await user.click(plus)
    expect(plus).toHaveAttribute('aria-pressed', 'true')
    const combobox = screen.getByRole('combobox')
    expect(combobox).toHaveFocus()

    await user.type(combobox, 'butter{Enter}')
    await waitFor(() => expect(pantryItems()).toEqual(['Eggs', 'Butter']))
    expect(api.items).toEqual(['Eggs', 'Butter'])
  })

  it('does not suggest what is already in the pantry', async () => {
    fakeApi(['Eggs'])
    const user = userEvent.setup()
    render(<PantryPage />)
    await screen.findByText('Eggs')
    await user.click(screen.getByRole('button', { name: 'Add ingredient' }))
    await user.type(screen.getByRole('combobox'), 'egg')
    expect(screen.queryByRole('option', { name: 'Eggs' })).not.toBeInTheDocument()
  })

  it('closes the add row with Done or Escape and puts focus back on +', async () => {
    const user = userEvent.setup()
    render(<PantryPage />)
    const plus = screen.getByRole('button', { name: 'Add ingredient' })

    await user.click(plus)
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(plus).toHaveFocus()

    await user.click(plus)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(plus).toHaveFocus()
  })

  it('removes an ingredient with its × button', async () => {
    const api = fakeApi(['Eggs', 'Milk'])
    const user = userEvent.setup()
    render(<PantryPage />)
    await user.click(await screen.findByRole('button', { name: 'Remove Eggs' }))
    await waitFor(() => expect(pantryItems()).toEqual(['Milk']))
    expect(api.items).toEqual(['Milk'])
  })

  it('shows an error with a Retry button when the server is down', async () => {
    const api = fakeApi(['Eggs'])
    api.failWith(502)
    const user = userEvent.setup()
    render(<PantryPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't reach the pantry server: the API server is not running",
    )
    expect(screen.queryByText('Loading…')).not.toBeInTheDocument()

    api.recover()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() => expect(pantryItems()).toEqual(['Eggs']))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
