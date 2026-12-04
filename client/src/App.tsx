import BookmarksPage from './pages/BookmarksPage'
import HomePage from './pages/HomePage'
import MyRecipesPage from './pages/MyRecipesPage'
import PantryPage from './pages/PantryPage'
import RecipeEditorPage from './pages/RecipeEditorPage'
import RecipePage from './pages/RecipePage'
import ResultsPage from './pages/ResultsPage'
import { useLocation } from './lib/router'

function App() {
  const { pathname, searchParams } = useLocation()

  if (pathname === '/results') {
    return (
      <ResultsPage
        key={searchParams.toString()}
        query={searchParams.get('q') ?? ''}
        ingredients={searchParams.getAll('ingredient')}
      />
    )
  }
  if (pathname.startsWith('/recipe/') && pathname.endsWith('/edit')) {
    const id = decodeURIComponent(pathname.slice('/recipe/'.length, -'/edit'.length))
    return <RecipeEditorPage key={`edit-${id}`} id={id} />
  }
  if (pathname.startsWith('/recipe/')) {
    const id = decodeURIComponent(pathname.slice('/recipe/'.length))
    return <RecipePage key={id} id={id} />
  }
  if (pathname === '/pantry') return <PantryPage />
  if (pathname === '/my-recipes') return <MyRecipesPage />
  if (pathname === '/my-recipes/new') return <RecipeEditorPage key="new" />
  if (pathname === '/bookmarks') return <BookmarksPage />
  return <HomePage />
}

export default App
