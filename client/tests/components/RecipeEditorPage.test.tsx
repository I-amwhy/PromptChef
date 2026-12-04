import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from '../../src/App'
import type { Recipe } from '../../src/data/recipes'
import RecipeEditorPage from '../../src/pages/RecipeEditorPage'
import { currentUrl, fakeApi, openAt } from '../helpers'

function setup() {
  const user = userEvent.setup()
  render(<RecipeEditorPage />)
  return { user }
}

async function addIngredient(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.type(screen.getByRole('combobox', { name: 'Add an ingredient' }), `${name}{Enter}`)
}

const save = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: 'Save' }))
const problems = () => within(screen.getByRole('alert')).getAllByRole('listitem').map((item) => item.textContent)

describe('RecipeEditorPage: making a new recipe', () => {
  it('saves a recipe and opens it, replacing the create page in the history', async () => {
    const api = fakeApi()
    openAt('/my-recipes/new')
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByRole('textbox', { name: 'Name' }), '  Cheesy Eggs  ')
    await user.type(screen.getByRole('textbox', { name: 'Cuisine' }), 'Breakfast')
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Quick and filling.')
    await addIngredient(user, 'eggs')
    await user.type(screen.getByRole('textbox', { name: 'Amount of Eggs' }), '3')
    await addIngredient(user, 'cheddar')
    await user.type(screen.getByRole('textbox', { name: 'Step 1' }), 'Whisk the eggs')
    await user.type(screen.getByRole('spinbutton', { name: 'Step 1 minutes' }), '2')
    await user.click(screen.getByRole('button', { name: 'Add step' }))
    await user.type(screen.getByRole('textbox', { name: 'Step 2' }), 'Cook with the cheese')
    await user.type(screen.getByRole('spinbutton', { name: 'Step 2 minutes' }), '5')
    await save(user)

    expect(await screen.findByRole('heading', { level: 1, name: 'Cheesy Eggs' })).toBeInTheDocument()
    expect(currentUrl()).toBe('/recipe/my_recipe_1')
    expect(window.history.length).toBe(1) // replaced, not pushed
    expect(screen.getByText('Breakfast · 7 min')).toBeInTheDocument()
    expect(api.recipes[0]).toEqual({
      id: 'my_recipe_1',
      name: 'Cheesy Eggs',
      cuisine: 'Breakfast',
      description: 'Quick and filling.',
      image: '',
      ingredientList: [
        { Ingredient: 'Eggs', amount: '3' },
        { Ingredient: 'Cheddar cheese', amount: '' },
      ],
      instructions: [
        { text: 'Whisk the eggs', timeRequired: 2 },
        { text: 'Cook with the cheese', timeRequired: 5 },
      ],
    })
  })

  it('adds up the step times as you type', async () => {
    const { user } = setup()
    await user.type(screen.getByRole('spinbutton', { name: 'Step 1 minutes' }), '10')
    await user.click(screen.getByRole('button', { name: 'Add step' }))
    await user.type(screen.getByRole('spinbutton', { name: 'Step 2 minutes' }), '15')
    expect(screen.getByText('25 min')).toBeInTheDocument()
  })

  it('lists everything that is missing instead of saving', async () => {
    const api = fakeApi()
    const { user } = setup()
    await save(user)
    expect(problems()).toEqual(['Give your recipe a name.', 'Add at least one ingredient.', 'Add at least one step.'])
    expect(api.requests.filter((request) => request.method === 'POST')).toEqual([])
  })

  it('wants instructions for a step that only has a time', async () => {
    const { user } = setup()
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Toast')
    await addIngredient(user, 'bread')
    await user.type(screen.getByRole('spinbutton', { name: 'Step 1 minutes' }), '3')
    await save(user)
    expect(problems()).toEqual(['Step 1 needs instructions.'])
  })

  it('rejects a step time that is not a whole number of minutes', async () => {
    const { user } = setup()
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Toast')
    await addIngredient(user, 'bread')
    await user.type(screen.getByRole('textbox', { name: 'Step 1' }), 'Toast it')
    await user.type(screen.getByRole('spinbutton', { name: 'Step 1 minutes' }), '1.5')
    await save(user)
    expect(problems()).toEqual(["Step 1's time must be a whole number of minutes, up to 1440."])
  })

  it('leaves out empty steps and counts a step with no time as 0 minutes', async () => {
    const api = fakeApi()
    const { user } = setup()
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Toast')
    await addIngredient(user, 'bread')
    await user.type(screen.getByRole('textbox', { name: 'Step 1' }), 'Toast it')
    await user.click(screen.getByRole('button', { name: 'Add step' }))
    await save(user)
    await waitFor(() => expect(api.recipes).toHaveLength(1))
    expect(api.recipes[0].instructions).toEqual([{ text: 'Toast it', timeRequired: 0 }])
  })

  it('removes ingredients and steps with their × buttons', async () => {
    const { user } = setup()
    await addIngredient(user, 'eggs')
    await addIngredient(user, 'milk')
    await user.click(screen.getByRole('button', { name: 'Remove Eggs' }))
    expect(screen.queryByText('Eggs')).not.toBeInTheDocument()
    expect(screen.getByText('Milk')).toBeInTheDocument()

    expect(screen.getByRole('button', { name: 'Remove step 1' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Add step' }))
    await user.type(screen.getByRole('textbox', { name: 'Step 2' }), 'Second')
    await user.click(screen.getByRole('button', { name: 'Remove step 1' }))
    expect(screen.getByRole('textbox', { name: 'Step 1' })).toHaveValue('Second')
    expect(screen.queryByRole('textbox', { name: 'Step 2' })).not.toBeInTheDocument()
  })

  it('does not offer an ingredient that is already in the list', async () => {
    const { user } = setup()
    await addIngredient(user, 'eggs')
    await user.type(screen.getByRole('combobox', { name: 'Add an ingredient' }), 'egg')
    const options = screen.getAllByRole('option').map((option) => option.textContent)
    expect(options).not.toContain('Eggs')
  })

  it('previews the chosen photo and uploads it with the recipe', async () => {
    const api = fakeApi()
    const { user } = setup()
    const photo = new File(['jpeg bytes'], 'toast.jpg', { type: 'image/jpeg' })
    await user.upload(screen.getByLabelText('Photo'), photo)
    expect(screen.getByRole('img', { name: 'Photo of your recipe' }).getAttribute('src')).toMatch(/^blob:/)
    expect(screen.getByRole('button', { name: 'Change photo' })).toBeInTheDocument()

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Toast')
    await addIngredient(user, 'bread')
    await user.type(screen.getByRole('textbox', { name: 'Step 1' }), 'Toast it')
    await save(user)

    await waitFor(() => expect(api.recipes).toHaveLength(1))
    expect(api.uploads).toEqual([photo])
    expect(api.recipes[0].image).toBe('/api/images/photo-1.jpg')
  })

  it('can take the photo away again', async () => {
    const { user } = setup()
    await user.upload(screen.getByLabelText('Photo'), new File(['x'], 'toast.png', { type: 'image/png' }))
    await user.click(screen.getByRole('button', { name: 'Remove photo' }))
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add photo' })).toBeInTheDocument()
  })

  it('turns away a file that is not a photo', async () => {
    const user = userEvent.setup({ applyAccept: false })
    render(<RecipeEditorPage />)
    await user.upload(screen.getByLabelText('Photo'), new File(['hi'], 'notes.txt', { type: 'text/plain' }))
    expect(screen.getByRole('alert')).toHaveTextContent('The photo must be a JPEG, PNG, WebP or GIF image.')
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('turns away a photo over 10 MB', async () => {
    const { user } = setup()
    const huge = new File([new Uint8Array(10 * 1024 * 1024 + 1)], 'huge.jpg', { type: 'image/jpeg' })
    await user.upload(screen.getByLabelText('Photo'), huge)
    expect(screen.getByRole('alert')).toHaveTextContent('The photo is too big. Pick one under 10 MB.')
  })

  it("shows the server's error and lets you try again", async () => {
    const api = fakeApi()
    const { user } = setup()
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Toast')
    await addIngredient(user, 'bread')
    await user.type(screen.getByRole('textbox', { name: 'Step 1' }), 'Toast it')
    api.failWith(500, 'server/db.json is not valid JSON')
    await save(user)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Couldn't save your recipe: server/db.json is not valid JSON",
    )

    api.recover()
    await save(user)
    await waitFor(() => expect(api.recipes).toHaveLength(1))
  })

  it('Cancel goes to My Recipes without saving when the page was opened directly', async () => {
    const api = fakeApi()
    openAt('/my-recipes/new')
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Toast')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(currentUrl()).toBe('/my-recipes')
    expect(api.recipes).toEqual([])
  })
})

describe('RecipeEditorPage: editing one of your recipes', () => {
  const toast: Recipe = {
    id: 'toast_abc123',
    name: 'Toast',
    cuisine: 'Breakfast',
    description: 'Crunchy.',
    image: '/api/images/toast.jpg',
    ingredientList: [
      { Ingredient: 'Bread', amount: '2 slices' },
      { Ingredient: 'Butter', amount: '' },
    ],
    instructions: [
      { text: 'Toast the bread', timeRequired: 3 },
      { text: 'Butter it', timeRequired: 1 },
    ],
  }

  // Opens the recipe page, then its edit page, as a user would.
  async function openEditor(recipes: Recipe[] = [toast]) {
    const api = fakeApi([], [], recipes)
    const user = userEvent.setup()
    openAt(`/recipe/${toast.id}`)
    render(<App />)
    await user.click(await screen.findByRole('link', { name: 'Edit recipe' }))
    await screen.findByRole('textbox', { name: 'Name' })
    return { api, user }
  }

  it('fills the form with the recipe as saved', async () => {
    await openEditor()
    expect(screen.getByText('PromptChef - Edit Recipe')).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Toast')
    expect(screen.getByRole('textbox', { name: 'Cuisine' })).toHaveValue('Breakfast')
    expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue('Crunchy.')
    expect(screen.getByRole('img', { name: 'Photo of your recipe' })).toHaveAttribute('src', '/api/images/toast.jpg')
    expect(screen.getByRole('textbox', { name: 'Amount of Bread' })).toHaveValue('2 slices')
    expect(screen.getByRole('textbox', { name: 'Amount of Butter' })).toHaveValue('')
    expect(screen.getByRole('textbox', { name: 'Step 2' })).toHaveValue('Butter it')
    expect(screen.getByRole('spinbutton', { name: 'Step 1 minutes' })).toHaveValue(3)
    expect(screen.getByText('4 min')).toBeInTheDocument()
  })

  it('saves the changes under the same id and goes back to the updated recipe', async () => {
    const { api, user } = await openEditor()
    const name = screen.getByRole('textbox', { name: 'Name' })
    await user.clear(name)
    await user.type(name, 'Cinnamon Toast')
    await addIngredient(user, 'cinnamon')
    await user.click(screen.getByRole('button', { name: 'Add step' }))
    await user.type(screen.getByRole('textbox', { name: 'Step 3' }), 'Sprinkle with cinnamon')
    await save(user)

    expect(await screen.findByRole('heading', { level: 1, name: 'Cinnamon Toast' })).toBeInTheDocument()
    expect(currentUrl()).toBe(`/recipe/${toast.id}`)
    expect(api.recipes).toHaveLength(1)
    expect(api.recipes[0]).toMatchObject({
      id: toast.id,
      name: 'Cinnamon Toast',
      image: '/api/images/toast.jpg',
      ingredientList: [...toast.ingredientList, { Ingredient: 'Cinnamon', amount: '' }],
      instructions: [...toast.instructions, { text: 'Sprinkle with cinnamon', timeRequired: 0 }],
    })
    expect(api.uploads).toEqual([])
  })

  it('uploads a replacement photo', async () => {
    const { api, user } = await openEditor()
    const photo = new File(['new'], 'better-toast.jpg', { type: 'image/jpeg' })
    await user.upload(screen.getByLabelText('Photo'), photo)
    await save(user)
    await waitFor(() => expect(api.recipes[0].image).toBe('/api/images/photo-1.jpg'))
    expect(api.uploads).toEqual([photo])
  })

  it('can remove the photo', async () => {
    const { api, user } = await openEditor()
    await user.click(screen.getByRole('button', { name: 'Remove photo' }))
    await save(user)
    await waitFor(() => expect(api.recipes[0].image).toBe(''))
  })

  it('Cancel goes back to the recipe without saving', async () => {
    const { api, user } = await openEditor()
    await user.clear(screen.getByRole('textbox', { name: 'Name' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Toast' })).toBeInTheDocument()
    expect(api.recipes[0]).toEqual(toast)
  })

  it('goes to the recipe after saving when the edit page was opened directly', async () => {
    const api = fakeApi([], [], [toast])
    const user = userEvent.setup()
    openAt(`/recipe/${toast.id}/edit`)
    render(<App />)
    await user.type(await screen.findByRole('textbox', { name: 'Cuisine' }), ' treat')
    await save(user)
    await waitFor(() => expect(currentUrl()).toBe(`/recipe/${toast.id}`))
    expect(api.recipes[0].cuisine).toBe('Breakfast treat')
  })

  it('does not offer editing for a built-in recipe', async () => {
    openAt('/recipe/beef_tacos')
    render(<App />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Bookmark' })).toBeEnabled())
    expect(screen.queryByRole('link', { name: 'Edit recipe' })).not.toBeInTheDocument()
  })

  it('refuses to edit a built-in recipe from its URL', async () => {
    openAt('/recipe/beef_tacos/edit')
    render(<App />)
    expect(await screen.findByText("Only recipes you've made can be edited.")).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument()
  })

  it('says so when the recipe does not exist', async () => {
    openAt('/recipe/nope/edit')
    render(<App />)
    expect(screen.getByText('Loading…')).toBeInTheDocument()
    expect(await screen.findByText("Sorry, that recipe couldn't be found.")).toBeInTheDocument()
  })
})
