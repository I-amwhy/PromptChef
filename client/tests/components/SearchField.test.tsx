import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import SearchField from '../../src/components/search/SearchField'
import { currentUrl } from '../helpers'

function setup(props: Partial<Parameters<typeof SearchField>[0]> = {}) {
  const user = userEvent.setup()
  render(
    <>
      <SearchField placeholder="Search" {...props} />
      <p>Outside</p>
    </>,
  )
  const search = screen.getByRole('searchbox', { name: 'Search' })
  // The popup is hidden, not unmounted, so look it up by the id the search box points to.
  const popup = () => document.getElementById(search.getAttribute('aria-controls')!)!
  return { user, search, popup }
}

describe('SearchField', () => {
  it('opens the ingredient filters when the search box is focused', async () => {
    const { user, search, popup } = setup()
    expect(popup()).not.toBeVisible()
    await user.click(search)
    expect(popup()).toBeVisible()
    expect(search).toHaveAttribute('aria-expanded', 'true')
  })

  it('closes on Escape and keeps focus in the search box', async () => {
    const { user, search, popup } = setup()
    await user.click(search)
    await user.keyboard('{Escape}')
    expect(popup()).not.toBeVisible()
    expect(search).toHaveFocus()
  })

  it('closes when you click outside it', async () => {
    const { user, search, popup } = setup()
    await user.click(search)
    await user.click(screen.getByText('Outside'))
    expect(popup()).not.toBeVisible()
  })

  it('opens the results page with the trimmed query on Enter', async () => {
    const { user, search } = setup()
    await user.type(search, '  pasta bake  {Enter}')
    expect(currentUrl()).toBe('/results?q=pasta+bake')
  })

  it('includes the picked ingredients in the results URL', async () => {
    const { user, search } = setup()
    await user.type(search, 'soup')
    await user.type(screen.getByRole('combobox'), 'eggs{Enter}')
    await user.type(screen.getByRole('combobox'), 'olive oil{Enter}')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(currentUrl()).toBe('/results?q=soup&ingredient=Eggs&ingredient=Olive+oil')
  })

  it('starts with the query and ingredients it was given', () => {
    setup({ defaultValue: 'curry', defaultIngredients: ['Rice'] })
    expect(screen.getByRole('searchbox')).toHaveValue('curry')
    expect(screen.getByRole('button', { name: 'Remove Rice', hidden: true })).toBeInTheDocument()
  })

  it('Clear removes every picked ingredient', async () => {
    const { user, search } = setup({ defaultIngredients: ['Rice', 'Eggs'] })
    await user.click(search)
    const clear = screen.getByRole('button', { name: 'Clear' })
    await user.click(clear)
    expect(screen.queryByRole('button', { name: /^Remove / })).not.toBeInTheDocument()
    expect(clear).toBeDisabled()
  })
})
