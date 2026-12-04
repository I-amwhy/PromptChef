import { useRecipes } from '../api/recipes'
import TopBar from '../components/layout/TopBar'
import Window from '../components/layout/Window'
import RecipeList from '../components/recipes/RecipeList'
import Link from '../components/ui/Link'
import { PlusIcon } from '../components/ui/icons'

// The recipes you've made in the app. + opens the create page; × deletes one after asking.
function MyRecipesPage() {
  const recipes = useRecipes()

  function remove(id: string) {
    const recipe = recipes.mine.find((item) => item.id === id)
    if (recipe && window.confirm(`Delete "${recipe.name}"? This can't be undone.`)) recipes.remove(id)
  }

  return (
    <Window title="My Recipes">
      <TopBar>
        <div className="top-bar__heading">
          <h1 className="top-bar__title">My Recipes</h1>
          {recipes.status !== 'loading' && (
            <p className="top-bar__subtitle">
              {recipes.mine.length} {recipes.mine.length === 1 ? 'recipe' : 'recipes'}
            </p>
          )}
        </div>
        <Link to="/my-recipes/new" className="btn btn--icon top-bar__end" aria-label="New recipe" title="New recipe">
          <PlusIcon />
        </Link>
      </TopBar>

      {recipes.status === 'error' && (
        <div className="error-banner" role="alert">
          <span>Couldn't reach the recipes server: {recipes.message}</span>
          <button type="button" className="btn" onClick={recipes.reload}>
            Retry
          </button>
        </div>
      )}

      {recipes.mine.length === 0 ? (
        recipes.status !== 'error' && (
          <p className="page-message">
            {recipes.status === 'loading' ? 'Loading…' : "You haven't made any recipes yet. Press + to make one."}
          </p>
        )
      ) : (
        <RecipeList recipes={recipes.mine} onRemove={remove} />
      )}
    </Window>
  )
}

export default MyRecipesPage
