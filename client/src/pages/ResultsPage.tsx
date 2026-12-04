import { useRecipes } from '../api/recipes'
import TopBar from '../components/layout/TopBar'
import Window from '../components/layout/Window'
import RecipeList from '../components/recipes/RecipeList'
import SearchField from '../components/search/SearchField'
import { searchRecipes } from '../data/search'
import './ResultsPage.css'

type ResultsPageProps = { query: string; ingredients: string[] }

function ResultsPage({ query, ingredients }: ResultsPageProps) {
  const recipes = useRecipes()
  const results = searchRecipes(recipes.all, { query, ingredients })

  return (
    <Window title="Recipes">
      <TopBar>
        <div className="results-page__field">
          <SearchField placeholder="Search" defaultValue={query} defaultIngredients={ingredients} />
        </div>
      </TopBar>

      <p className="results-page__count" role="status">
        {results.length} {results.length === 1 ? 'recipe' : 'recipes'} found
      </p>
      {results.length === 0 ? (
        <p className="results-page__empty">
          No recipes match your search.
          {ingredients.length > 0 && ' Try removing an ingredient.'}
        </p>
      ) : (
        <RecipeList recipes={results} />
      )}
    </Window>
  )
}

export default ResultsPage
