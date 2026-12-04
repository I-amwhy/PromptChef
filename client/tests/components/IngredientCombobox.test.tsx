import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import IngredientCombobox from '../../src/components/search/IngredientCombobox'

function setup(props: Partial<Parameters<typeof IngredientCombobox>[0]> = {}) {
  const onPick = vi.fn()
  const user = userEvent.setup()
  render(<IngredientCombobox onPick={onPick} {...props} />)
  const input = screen.getByRole('combobox', { name: 'Add an ingredient' })
  const options = () => screen.queryAllByRole('option').map((option) => option.textContent)
  return { user, input, onPick, options }
}

describe('IngredientCombobox', () => {
  it('shows no suggestions until something is typed', async () => {
    const { user, input } = setup()
    await user.click(input)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(input).toHaveAttribute('aria-expanded', 'false')
  })

  it('suggests matching ingredients as you type', async () => {
    const { user, input, options } = setup()
    await user.type(input, 'apple')
    expect(options()).toEqual(['Apple', 'Apple cider vinegar', 'Pineapple'])
    expect(input).toHaveAttribute('aria-expanded', 'true')
  })

  it('leaves out excluded ingredients', async () => {
    const { user, input, options } = setup({ exclude: ['Apple'] })
    await user.type(input, 'apple')
    expect(options()).toEqual(['Apple cider vinegar', 'Pineapple'])
  })

  it('says so when nothing matches', async () => {
    const { user, input } = setup()
    await user.type(input, 'zzz')
    expect(screen.getByRole('status')).toHaveTextContent('No matching ingredients')
  })

  it('picks the first match on Enter and clears the box', async () => {
    const { user, input, onPick } = setup()
    await user.type(input, 'apple{Enter}')
    expect(onPick).toHaveBeenCalledWith('Apple')
    expect(input).toHaveValue('')
  })

  it('moves the highlight with the arrow keys, stopping at the ends', async () => {
    const { user, input, onPick } = setup()
    await user.type(input, 'apple')
    const selected = () => screen.getByRole('option', { selected: true })

    expect(selected()).toHaveTextContent('Apple')
    await user.keyboard('{ArrowDown}')
    expect(selected()).toHaveTextContent('Apple cider vinegar')
    expect(input).toHaveAttribute('aria-activedescendant', selected().id)
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}')
    expect(selected()).toHaveTextContent('Pineapple')
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowDown}')
    expect(selected()).toHaveTextContent('Apple cider vinegar')

    await user.keyboard('{Enter}')
    expect(onPick).toHaveBeenCalledWith('Apple cider vinegar')
  })

  it('picks an ingredient when it is clicked', async () => {
    const { user, input, onPick } = setup()
    await user.type(input, 'egg')
    await user.click(screen.getByRole('option', { name: 'Eggplant' }))
    expect(onPick).toHaveBeenCalledWith('Eggplant')
    expect(input).toHaveFocus()
  })

  it('does not submit the surrounding form on Enter while text is typed with no match', async () => {
    const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault())
    const user = userEvent.setup()
    render(
      <form onSubmit={(event) => onSubmit(event.nativeEvent as SubmitEvent)}>
        <IngredientCombobox onPick={vi.fn()} />
      </form>,
    )
    await user.type(screen.getByRole('combobox'), 'zzz{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('closes the suggestions on the first Escape and calls onEscape on the second', async () => {
    const onEscape = vi.fn()
    const { user, input } = setup({ onEscape })
    await user.type(input, 'egg')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(onEscape).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')
    expect(onEscape).toHaveBeenCalledOnce()
  })

  it('calls onBackspaceEmpty only when the box is empty', async () => {
    const onBackspaceEmpty = vi.fn()
    const { user, input } = setup({ onBackspaceEmpty })
    await user.type(input, 'ab{Backspace}{Backspace}')
    expect(onBackspaceEmpty).not.toHaveBeenCalled()
    await user.keyboard('{Backspace}')
    expect(onBackspaceEmpty).toHaveBeenCalledOnce()
  })

  it('hides the suggestions when focus leaves', async () => {
    const { user, input } = setup()
    await user.type(input, 'egg')
    await user.tab()
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
