import Link from '../components/ui/Link'
import SearchField from '../components/search/SearchField'
import Window from '../components/layout/Window'
import { featuredRecipes, recipeMeta } from '../data/recipes'
import './HomePage.css'

function HomePage() {
  return (
    <Window
      title="Home"
      footer={
        <nav className="home__nav">
          <Link to="/my-recipes" className="btn">
            My Recipes
          </Link>
          <Link to="/pantry" className="btn">
            My Pantry
          </Link>
          <Link to="/bookmarks" className="btn">
            Bookmarks
          </Link>
        </nav>
      }
    >
      <SearchField placeholder="Search" />

      <h1 id="featured-title" className="home__title">
        Featured
      </h1>
      <ul className="home__featured" aria-labelledby="featured-title">
        {featuredRecipes.map((recipe) => (
          <li key={recipe.id}>
            <Link to={`/recipe/${recipe.id}`} className="featured-card">
              <img className="featured-card__image" src={recipe.image} alt="" />
              <div className="featured-card__text">
                <p className="featured-card__name">{recipe.name}</p>
                <p className="featured-card__meta">{recipeMeta(recipe)}</p>
                <p className="featured-card__ingredients">
                  {recipe.ingredientList.map((item) => item.Ingredient).join(', ')}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Window>
  )
}

export default HomePage
