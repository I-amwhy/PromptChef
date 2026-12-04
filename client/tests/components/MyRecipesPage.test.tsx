import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App'
import type { Recipe } from '../../src/data/recipes'
import MyRecipesPage from '../../src/pages/MyRecipesPage'
import { currentUrl, fakeApi, openAt } from '../helpers'

const recipe = (id: string, name: string, image = ''): Recipe => ({
  id,
  name,
  cuisine: 'Homemade',
  description: '',
  image,
  ingredientList: [{ Ingredient: 'Eggs', amount: '2' }],
  instructions: [{ text: 'Cook', timeRequired: 10 }],
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('MyRecipesPage', () => {
  it('lists the recipes you made, and only those', async () => {
    fakeApi([], [], [recipe('omelette_1', 'Omelette'), recipe('toast_2', 'Toast', '/api/images/toast.jpg')])
    render(<MyRecipesPage />)
    expect(await screen.findByText('2 recipes')).toBeInTheDocument()
    const links = screen.getAllByRole('link', { name: /Omelette|Toast/ })
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/recipe/omelette_1', '/recipe/toast_2'])
    expect(screen.queryByText('Beef Tacos')).not.toBeInTheDocument()
  })

  it('says how to start when you have no recipes', async () => {
    render(<MyRecipesPage />)
    expect(screen.getByText('Loading…')).toBeInTheDocument()
    expect(await screen.findByText(/You haven't made any recipes yet/)).toBeInTheDocument()
  })

  it('opens the create page with the + button', async () => {
    const user = userEvent.setup()
    openAt('/my-recipes')
    render(<App />)
    await user.click(screen.getByRole('link', { name: 'New recipe' }))
    expect(currentUrl()).toBe('/my-recipes/new')
    expect(screen.getByText('PromptChef - New Recipe')).toBeInTheDocument()
  })

  it('deletes a recipe after you confirm', async () => {
    const user = userEvent.setup()
    const api = fakeApi([], [], [recipe('omelette_1', 'Omelette'), recipe('toast_2', 'Toast')])
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<MyRecipesPage />)
    await user.click(await screen.findByRole('button', { name: 'Remove Omelette' }))
    expect(confirm).toHaveBeenCalledWith('Delete "Omelette"? This can\'t be undone.')
    expect(await screen.findByText('1 recipe')).toBeInTheDocument()
    expect(api.recipes.map((r) => r.id)).toEqual(['toast_2'])
  })

  it('keeps the recipe when you cancel', async () => {
    const user = userEvent.setup()
    const api = fakeApi([], [], [recipe('omelette_1', 'Omelette')])
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<MyRecipesPage />)
    await user.click(await screen.findByRole('button', { name: 'Remove Omelette' }))
    expect(screen.getByText('1 recipe')).toBeInTheDocument()
    expect(api.recipes).toHaveLength(1)
  })

  it('offers to retry when the server cannot be reached', async () => {
    const user = userEvent.setup()
    const api = fakeApi([], [], [recipe('omelette_1', 'Omelette')])
    api.failWith(503)
    render(<MyRecipesPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't reach the recipes server")
    api.recover()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('1 recipe')).toBeInTheDocument()
  })
})
