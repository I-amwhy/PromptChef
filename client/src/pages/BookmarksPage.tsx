import { useBookmarks } from '../api/bookmarks'
import { useRecipes } from '../api/recipes'
import TopBar from '../components/layout/TopBar'
import Window from '../components/layout/Window'
import RecipeList from '../components/recipes/RecipeList'
import type { Recipe } from '../data/recipes'

function BookmarksPage() {
  const bookmarks = useBookmarks()
  const allRecipes = useRecipes()
  // Skips bookmarks of recipes that no longer exist.
  const recipes = bookmarks.items.map(allRecipes.find).filter((recipe): recipe is Recipe => recipe !== undefined)
  const loading = bookmarks.status === 'loading' || allRecipes.status === 'loading'

  return (
    <Window title="Bookmarks">
      <TopBar>
        <div className="top-bar__heading">
          <h1 className="top-bar__title">Bookmarks</h1>
          {!loading && (
            <p className="top-bar__subtitle">
              {recipes.length} bookmarked {recipes.length === 1 ? 'recipe' : 'recipes'}
            </p>
          )}
        </div>
      </TopBar>

      {bookmarks.status === 'error' && (
        <div className="error-banner" role="alert">
          <span>Couldn't reach the bookmarks server: {bookmarks.message}</span>
          <button type="button" className="btn" onClick={bookmarks.reload}>
            Retry
          </button>
        </div>
      )}

      {recipes.length === 0 ? (
        bookmarks.status !== 'error' && (
          <p className="page-message">
            {loading
              ? 'Loading…'
              : 'No bookmarks yet. Press the star on a recipe to save it here.'}
          </p>
        )
      ) : (
        <RecipeList recipes={recipes} onRemove={bookmarks.remove} />
      )}
    </Window>
  )
}

export default BookmarksPage
