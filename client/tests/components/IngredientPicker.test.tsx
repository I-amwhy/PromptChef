import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import IngredientPicker from '../../src/components/search/IngredientPicker'
import { fakeApi } from '../helpers'

// IngredientPicker is controlled, so wrap it in the state its parent would keep.
function Harness({ initial = [] as string[] }) {
  const [selected, setSelected] = useState(initial)
  return (
    <form aria-label="search">
      <IngredientPicker selected={selected} onChange={setSelected} />
    </form>
  )
}

const chips = () =>
  screen.queryAllByRole('button', { name: /^Remove / }).map((chip) => chip.getAttribute('aria-label')!.slice(7))
const submittedIngredients = () =>
  new FormData(screen.getByRole('form', { name: 'search' }) as HTMLFormElement).getAll('ingredient')

describe('IngredientPicker', () => {
  it('turns each pick into a chip and a hidden form field', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.type(screen.getByRole('combobox'), 'eggs{Enter}')
    await user.type(screen.getByRole('combobox'), 'milk{Enter}')
    expect(chips()).toEqual(['Eggs', 'Milk'])
    expect(submittedIngredients()).toEqual(['Eggs', 'Milk'])
  })

  it('does not suggest ingredients that are already picked', async () => {
    const user = userEvent.setup()
    render(<Harness initial={['Eggs']} />)
    await user.type(screen.getByRole('combobox'), 'egg')
    expect(screen.queryByRole('option', { name: 'Eggs' })).not.toBeInTheDocument()
  })

  it('removes a chip when it is clicked and puts focus back in the box', async () => {
    const user = userEvent.setup()
    render(<Harness initial={['Eggs', 'Milk']} />)
    await user.click(screen.getByRole('button', { name: 'Remove Eggs' }))
    expect(chips()).toEqual(['Milk'])
    expect(screen.getByRole('combobox')).toHaveFocus()
  })

  it('removes the last chip on Backspace in the empty box', async () => {
    const user = userEvent.setup()
    render(<Harness initial={['Eggs', 'Milk']} />)
    await user.click(screen.getByRole('combobox'))
    await user.keyboard('{Backspace}')
    expect(chips()).toEqual(['Eggs'])
  })

  it('adds the pantry items that are not picked yet with "Use my pantry"', async () => {
    fakeApi(['Eggs', 'Rice', 'Butter'])
    const user = userEvent.setup()
    render(<Harness initial={['Eggs']} />)
    const button = screen.getByRole('button', { name: 'Use my pantry' })
    await waitFor(() => expect(button).toBeEnabled())
    await user.click(button)
    expect(chips()).toEqual(['Eggs', 'Rice', 'Butter'])
    expect(button).toBeDisabled()
  })

  it('disables "Use my pantry" when the pantry is empty', async () => {
    render(<Harness />)
    expect(screen.getByRole('button', { name: 'Use my pantry' })).toBeDisabled()
  })
})
