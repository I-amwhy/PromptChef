import { useBookmarks } from '../api/bookmarks'
import { useRecipes } from '../api/recipes'
import TopBar from '../components/layout/TopBar'
import Window from '../components/layout/Window'
import ImagePlaceholder from '../components/ui/ImagePlaceholder'
import Link from '../components/ui/Link'
import { PencilIcon, StarIcon } from '../components/ui/icons'
import { recipeMeta } from '../data/recipes'
import './RecipePage.css'

type RecipePageProps = { id: string }

function RecipePage({ id }: RecipePageProps) {
  const recipes = useRecipes()
  const recipe = recipes.find(id)
  const bookmarks = useBookmarks()
  const bookmarked = bookmarks.items.includes(id)
  // Only recipes made in the app can be edited.
  const mine = recipes.mine.some((item) => item.id === id)

  if (!recipe) {
    return (
      <Window title="Recipe">
        <TopBar />
        <p className="recipe-page__missing">
          {recipes.status === 'loading' ? 'Loading…' : "Sorry, that recipe couldn't be found."}
        </p>
      </Window>
    )
  }

  return (
    <Window title={recipe.name}>
      <TopBar>
        {mine && (
          <Link
            to={`/recipe/${encodeURIComponent(id)}/edit`}
            className="btn btn--icon top-bar__end"
            aria-label="Edit recipe"
            title="Edit recipe"
          >
            <PencilIcon />
          </Link>
        )}
        <button
          type="button"
          className={`btn btn--icon recipe-page__star${mine ? '' : ' top-bar__end'}${bookmarked ? ' btn--pressed' : ''}`}
          aria-label="Bookmark"
          aria-pressed={bookmarked}
          title={bookmarked ? 'Remove bookmark' : 'Bookmark this recipe'}
          disabled={bookmarks.status === 'loading'}
          onClick={() => (bookmarked ? bookmarks.remove(id) : bookmarks.add(id))}
        >
          <StarIcon filled={bookmarked} />
        </button>
      </TopBar>

      {bookmarks.status === 'error' && (
        <p className="recipe-page__error" role="alert">
          Couldn't reach the bookmarks server: {bookmarks.message}
        </p>
      )}

      <h1 className="recipe-page__name">{recipe.name}</h1>
      <p className="recipe-page__meta">{recipeMeta(recipe)}</p>
      {recipe.image ? (
        <img className="recipe-page__image" src={recipe.image} alt={recipe.name} />
      ) : (
        <ImagePlaceholder className="recipe-page__image" />
      )}
      {recipe.description && <p className="recipe-page__description">{recipe.description}</p>}

      <section className="group-box">
        <h2 className="group-box__title">Ingredients</h2>
        <ul className="recipe-page__ingredients">
          {recipe.ingredientList.map((item) => (
            <li key={item.Ingredient}>
              <span>{item.Ingredient}</span>
              <span className="recipe-page__amount">{item.amount}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="group-box">
        <h2 className="group-box__title">Steps</h2>
        <ol className="recipe-page__steps">
          {recipe.instructions.map((step, index) => (
            <li key={index}>
              {step.text}
              {step.timeRequired > 0 && <span className="recipe-page__step-time"> ({step.timeRequired} min)</span>}
            </li>
          ))}
        </ol>
      </section>
    </Window>
  )
}

export default RecipePage
