import { recipeMeta } from '../../data/recipes'
import type { Recipe } from '../../data/recipes'
import ImagePlaceholder from '../ui/ImagePlaceholder'
import Link from '../ui/Link'
import { CloseIcon } from '../ui/icons'
import './RecipeList.css'

type RecipeListProps = {
  recipes: Recipe[]
  // When given, each row gets an × button that calls this with the recipe's id.
  onRemove?: (id: string) => void
}

// White, sunken list box of recipes; each row opens that recipe.
function RecipeList({ recipes, onRemove }: RecipeListProps) {
  return (
    <ul className="field recipe-list">
      {recipes.map((recipe) => (
        <li key={recipe.id}>
          <Link to={`/recipe/${recipe.id}`} className="recipe-row">
            {recipe.image ? (
              <img className="recipe-row__image" src={recipe.image} alt="" />
            ) : (
              <ImagePlaceholder className="recipe-row__image" />
            )}
            <div className="recipe-row__text">
              <p className="recipe-row__name">{recipe.name}</p>
              <p className="recipe-row__meta">{recipeMeta(recipe)}</p>
              <p className="recipe-row__ingredients">
                {recipe.ingredientList.map((item) => item.Ingredient).join(', ')}
              </p>
            </div>
          </Link>
          {onRemove && (
            <button
              type="button"
              className="btn btn--icon btn--small recipe-list__remove"
              aria-label={`Remove ${recipe.name}`}
              onClick={() => onRemove(recipe.id)}
            >
              <CloseIcon />
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}

export default RecipeList
