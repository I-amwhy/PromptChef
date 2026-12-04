import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from '../../src/App'
import { getRecipe, recipes } from '../../src/data/recipes'
import type { Recipe } from '../../src/data/recipes'
import { currentUrl, fakeApi, openAt } from '../helpers'

const myRecipe: Recipe = {
  id: 'toast_abc123',
  name: 'Toast',
  cuisine: '',
  description: '',
  image: '',
  ingredientList: [{ Ingredient: 'Bread', amount: '2 slices' }],
  instructions: [{ text: 'Toast the bread', timeRequired: 5 }],
}

const windowTitle = () => screen.getByText(/^PromptChef - /).textContent

describe('App routing', () => {
  it.each([
    ['/', 'PromptChef - Home'],
    ['/results?q=soup', 'PromptChef - Recipes'],
    ['/recipe/beef_tacos', 'PromptChef - Beef Tacos'],
    ['/recipe/no_such_recipe', 'PromptChef - Recipe'],
    ['/pantry', 'PromptChef - My Pantry'],
    ['/my-recipes', 'PromptChef - My Recipes'],
    ['/bookmarks', 'PromptChef - Bookmarks'],
    ['/no-such-page', 'PromptChef - Home'],
  ])('shows the right screen for %s', (url, title) => {
    openAt(url)
    render(<App />)
    expect(windowTitle()).toBe(title)
  })

  it('fills the results search box from the URL', () => {
    openAt('/results?q=soup&ingredient=Eggs&ingredient=Milk')
    render(<App />)
    expect(screen.getByRole('searchbox')).toHaveValue('soup')
    expect(screen.getByRole('button', { name: 'Remove Eggs', hidden: true })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove Milk', hidden: true })).toBeInTheDocument()
  })

  it('lists the recipes that match the search', () => {
    openAt('/results?q=italian')
    render(<App />)
    const italian = recipes.filter((r) => r.cuisine === 'Italian')
    expect(screen.getByRole('status')).toHaveTextContent(`${italian.length} recipes found`)
    const links = within(screen.getByRole('list')).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href')).sort()).toEqual(
      italian.map((r) => `/recipe/${r.id}`).sort(),
    )
  })

  it('only lists recipes that have every ingredient picked in the URL', () => {
    openAt('/results?q=&ingredient=Spaghetti&ingredient=Eggs')
    render(<App />)
    expect(screen.getByRole('link', { name: /Spaghetti Carbonara/ })).toBeInTheDocument()
    // Has eggs but no spaghetti.
    expect(screen.queryByRole('link', { name: /Shakshuka/ })).not.toBeInTheDocument()
  })

  it('says so when nothing matches', () => {
    openAt('/results?q=zzzz')
    render(<App />)
    expect(screen.getByRole('status')).toHaveTextContent('0 recipes found')
    expect(screen.getByText(/No recipes match your search/)).toBeInTheDocument()
  })

  it('moves between screens with links and the back button', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('link', { name: 'My Pantry' }))
    expect(currentUrl()).toBe('/pantry')
    expect(windowTitle()).toBe('PromptChef - My Pantry')

    // jsdom's history.back() is asynchronous, so wait for the screen to change.
    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(await screen.findByText('PromptChef - Home')).toBeInTheDocument()
  })

  it('features 3 to 5 real recipes on the home page, each linking to its recipe', () => {
    render(<App />)
    const featured = within(screen.getByRole('list', { name: 'Featured' })).getAllByRole('link')
    expect(featured.length).toBeGreaterThanOrEqual(3)
    expect(featured.length).toBeLessThanOrEqual(5)
    for (const link of featured) {
      const recipe = recipes.find((r) => link.getAttribute('href') === `/recipe/${r.id}`)
      expect(recipe).toBeDefined()
      expect(link).toHaveTextContent(recipe!.name)
    }
  })

  it('shows a recipe with its photo, ingredients and steps', () => {
    openAt('/recipe/spaghetti_carbonara')
    render(<App />)
    const recipe = getRecipe('spaghetti_carbonara')!

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Spaghetti Carbonara')
    expect(screen.getByRole('img', { name: 'Spaghetti Carbonara' })).toHaveAttribute('src', recipe.image)
    expect(screen.getByText(recipe.description)).toBeInTheDocument()

    const ingredients = within(screen.getByRole('heading', { name: 'Ingredients' }).parentElement!).getAllByRole(
      'listitem',
    )
    expect(ingredients).toHaveLength(recipe.ingredientList.length)
    expect(ingredients[0]).toHaveTextContent('Spaghetti400 grams')

    const steps = within(screen.getByRole('heading', { name: 'Steps' }).parentElement!).getAllByRole('listitem')
    expect(steps).toHaveLength(recipe.instructions.length)
    expect(steps[0]).toHaveTextContent('(10 min)')
  })

  it('says so when the recipe does not exist, once your recipes have loaded', async () => {
    openAt('/recipe/no_such_recipe')
    render(<App />)
    expect(screen.getByText('Loading…')).toBeInTheDocument()
    expect(await screen.findByText(/couldn't be found/)).toBeInTheDocument()
  })

  it('opens a recipe you made, with a placeholder when it has no photo', async () => {
    fakeApi([], [], [myRecipe])
    openAt(`/recipe/${myRecipe.id}`)
    render(<App />)
    expect(await screen.findByRole('heading', { level: 1, name: 'Toast' })).toBeInTheDocument()
    expect(screen.getByText('5 min')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('finds recipes you made when searching', async () => {
    fakeApi([], [], [myRecipe])
    openAt('/results?q=toast')
    render(<App />)
    expect(await screen.findByRole('link', { name: /Toast/ })).toHaveAttribute('href', `/recipe/${myRecipe.id}`)
  })

  it('opens a featured recipe from the home page', async () => {
    const user = userEvent.setup()
    render(<App />)
    const first = within(screen.getByRole('list', { name: 'Featured' })).getAllByRole('link')[0]
    const href = first.getAttribute('href')!
    await user.click(first)
    expect(currentUrl()).toBe(href)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(getRecipe(href.split('/')[2])!.name)
  })

  it('bookmarks a recipe with the star and lists it on the Bookmarks page', async () => {
    const user = userEvent.setup()
    openAt('/recipe/shakshuka')
    render(<App />)
    const star = screen.getByRole('button', { name: 'Bookmark' })
    await waitFor(() => expect(star).toBeEnabled())
    await user.click(star)
    await waitFor(() => expect(star).toHaveAttribute('aria-pressed', 'true'))

    cleanup()
    openAt('/bookmarks')
    render(<App />)
    expect(await screen.findByText('1 bookmarked recipe')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Shakshuka/ })).toHaveAttribute('href', '/recipe/shakshuka')
  })

  it('goes from a search on the home page to the results page', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByRole('searchbox'), 'pasta{Enter}')
    expect(windowTitle()).toBe('PromptChef - Recipes')
    expect(screen.getByRole('searchbox')).toHaveValue('pasta')
  })
})
