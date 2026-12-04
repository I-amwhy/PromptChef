// The bookmark star on the recipe page, and the Bookmarks page.
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import BookmarksPage from '../../src/pages/BookmarksPage'
import RecipePage from '../../src/pages/RecipePage'
import { fakeApi } from '../helpers'

async function renderRecipe(id: string) {
  const user = userEvent.setup()
  render(<RecipePage id={id} />)
  const star = screen.getByRole('button', { name: 'Bookmark' })
  await waitFor(() => expect(star).toBeEnabled())
  return { user, star }
}

describe('bookmark star on the recipe page', () => {
  it('is off for a recipe that is not bookmarked', async () => {
    fakeApi([], ['pad_thai'])
    const { star } = await renderRecipe('beef_tacos')
    expect(star).toHaveAttribute('aria-pressed', 'false')
  })

  it('is on for a bookmarked recipe', async () => {
    fakeApi([], ['beef_tacos'])
    const { star } = await renderRecipe('beef_tacos')
    expect(star).toHaveAttribute('aria-pressed', 'true')
  })

  it('bookmarks the recipe when pressed', async () => {
    const api = fakeApi()
    const { user, star } = await renderRecipe('beef_tacos')
    await user.click(star)
    await waitFor(() => expect(star).toHaveAttribute('aria-pressed', 'true'))
    expect(api.bookmarks).toEqual(['beef_tacos'])
  })

  it('removes the bookmark when pressed again', async () => {
    const api = fakeApi([], ['pad_thai', 'beef_tacos'])
    const { user, star } = await renderRecipe('beef_tacos')
    await user.click(star)
    await waitFor(() => expect(star).toHaveAttribute('aria-pressed', 'false'))
    expect(api.bookmarks).toEqual(['pad_thai'])
  })

  it('is disabled until the bookmarks have loaded', () => {
    render(<RecipePage id="beef_tacos" />)
    expect(screen.getByRole('button', { name: 'Bookmark' })).toBeDisabled()
  })

  it('says so when the bookmarks server cannot be reached', async () => {
    fakeApi().failWith(503)
    render(<RecipePage id="beef_tacos" />)
    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't reach the bookmarks server")
  })

  it('is not shown for a recipe that does not exist', () => {
    render(<RecipePage id="no_such_recipe" />)
    expect(screen.queryByRole('button', { name: 'Bookmark' })).not.toBeInTheDocument()
  })
})

describe('BookmarksPage', () => {
  it('lists the bookmarked recipes, in the order they were bookmarked', async () => {
    fakeApi([], ['shakshuka', 'beef_tacos'])
    render(<BookmarksPage />)
    expect(await screen.findByText('2 bookmarked recipes')).toBeInTheDocument()
    const links = screen.getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/recipe/shakshuka', '/recipe/beef_tacos'])
  })

  it('removes a bookmark when its × is pressed', async () => {
    const user = userEvent.setup()
    const api = fakeApi([], ['shakshuka', 'beef_tacos'])
    render(<BookmarksPage />)
    await user.click(await screen.findByRole('button', { name: 'Remove Shakshuka' }))
    expect(await screen.findByText('1 bookmarked recipe')).toBeInTheDocument()
    expect(screen.queryByText('Shakshuka')).not.toBeInTheDocument()
    expect(api.bookmarks).toEqual(['beef_tacos'])
  })

  it('shows a message when there are no bookmarks', async () => {
    render(<BookmarksPage />)
    expect(screen.getByText('Loading…')).toBeInTheDocument()
    expect(await screen.findByText(/No bookmarks yet/)).toBeInTheDocument()
    expect(screen.getByText('0 bookmarked recipes')).toBeInTheDocument()
  })

  it('skips bookmarks of recipes that no longer exist', async () => {
    fakeApi([], ['deleted_recipe', 'beef_tacos'])
    render(<BookmarksPage />)
    expect(await screen.findByText('1 bookmarked recipe')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Beef Tacos/ })).toBeInTheDocument()
  })

  it('offers to retry when the server cannot be reached', async () => {
    const user = userEvent.setup()
    const api = fakeApi([], ['beef_tacos'])
    api.failWith(503)
    render(<BookmarksPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('the API server is not running')

    api.recover()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('1 bookmarked recipe')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
