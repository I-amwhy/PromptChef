import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { createRecipe, MAX_PHOTO_BYTES, PHOTO_TYPES, updateRecipe, uploadPhoto, useRecipes } from '../api/recipes'
import TopBar from '../components/layout/TopBar'
import Window from '../components/layout/Window'
import IngredientCombobox from '../components/search/IngredientCombobox'
import ImagePlaceholder from '../components/ui/ImagePlaceholder'
import { CloseIcon, PlusIcon } from '../components/ui/icons'
import type { Recipe } from '../data/recipes'
import { goBack, navigate } from '../lib/router'
import './RecipePage.css'
import './RecipeEditorPage.css'

type IngredientRow = { name: string; amount: string }
type StepRow = { key: number; text: string; minutes: string }
// preview is what the frame shows: the saved photo's URL, or a blob: URL for a newly chosen file.
type Photo = { file: File | null; preview: string }

const MAX_STEP_MINUTES = 24 * 60

type RecipeEditorPageProps = {
  // The recipe to edit; leave it out to make a new one.
  id?: string
}

// /my-recipes/new makes a recipe; /recipe/:id/edit edits one of yours.
function RecipeEditorPage({ id }: RecipeEditorPageProps) {
  const recipes = useRecipes()
  if (id === undefined) return <RecipeEditor />

  const recipe = recipes.mine.find((item) => item.id === id)
  if (recipe) return <RecipeEditor recipe={recipe} />

  let message = "Sorry, that recipe couldn't be found."
  if (recipes.status === 'loading') message = 'Loading…'
  else if (recipes.status === 'error') message = `Couldn't reach the recipes server: ${recipes.message}`
  else if (recipes.find(id)) message = "Only recipes you've made can be edited."
  return (
    <Window title="Edit Recipe">
      <TopBar />
      <p className="page-message">{message}</p>
    </Window>
  )
}

// Laid out like a recipe page, with fields in place of the text.
// Saving uploads a newly chosen photo (if any), saves the recipe, and shows it.
function RecipeEditor({ recipe }: { recipe?: Recipe }) {
  const editing = recipe !== undefined
  const [name, setName] = useState(recipe?.name ?? '')
  const [cuisine, setCuisine] = useState(recipe?.cuisine ?? '')
  const [description, setDescription] = useState(recipe?.description ?? '')
  const [photo, setPhoto] = useState<Photo | null>(recipe?.image ? { file: null, preview: recipe.image } : null)
  const [ingredients, setIngredients] = useState<IngredientRow[]>(
    recipe?.ingredientList.map((item) => ({ name: item.Ingredient, amount: item.amount })) ?? [],
  )
  const [steps, setSteps] = useState<StepRow[]>(
    recipe?.instructions.map((step, index) => ({ key: index, text: step.text, minutes: String(step.timeRequired) })) ?? [
      { key: 0, text: '', minutes: '' },
    ],
  )
  const nextStepKey = useRef(steps.length)
  const [problems, setProblems] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const problemsRef = useRef<HTMLDivElement>(null)

  // Frees a chosen file's preview when the photo changes or the page closes.
  useEffect(() => () => (photo?.file ? URL.revokeObjectURL(photo.preview) : undefined), [photo])

  useEffect(() => {
    if (problems.length > 0) problemsRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [problems])

  const totalMinutes = steps.reduce((total, step) => total + (Number(step.minutes) || 0), 0)

  // Where Cancel goes, and where saving an edit returns to, when the app was opened on this page.
  const leave = () => goBack(recipe ? `/recipe/${recipe.id}` : '/my-recipes')

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so picking the same file again still counts as a change
    if (!file) return
    if (!PHOTO_TYPES.includes(file.type)) {
      setProblems(['The photo must be a JPEG, PNG, WebP or GIF image.'])
    } else if (file.size > MAX_PHOTO_BYTES) {
      setProblems(['The photo is too big. Pick one under 10 MB.'])
    } else {
      setProblems([])
      setPhoto({ file, preview: URL.createObjectURL(file) })
    }
  }

  function updateStep(key: number, change: Partial<StepRow>) {
    setSteps((current) => current.map((step) => (step.key === key ? { ...step, ...change } : step)))
  }

  function addStep() {
    setSteps((current) => [...current, { key: nextStepKey.current++, text: '', minutes: '' }])
  }

  // Lists what still needs fixing, in the order it appears on the page.
  function check(filledSteps: StepRow[]) {
    const found: string[] = []
    if (!name.trim()) found.push('Give your recipe a name.')
    if (ingredients.length === 0) found.push('Add at least one ingredient.')
    if (filledSteps.length === 0) found.push('Add at least one step.')
    filledSteps.forEach((step, index) => {
      if (!step.text.trim()) found.push(`Step ${index + 1} needs instructions.`)
      const minutes = Number(step.minutes || 0)
      if (!Number.isInteger(minutes) || minutes < 0 || minutes > MAX_STEP_MINUTES) {
        found.push(`Step ${index + 1}'s time must be a whole number of minutes, up to ${MAX_STEP_MINUTES}.`)
      }
    })
    return found
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // Steps left completely empty are dropped rather than complained about.
    const filledSteps = steps.filter((step) => step.text.trim() || step.minutes.trim())
    const found = check(filledSteps)
    setProblems(found)
    if (found.length > 0 || saving) return

    setSaving(true)
    try {
      const image = photo ? (photo.file ? await uploadPhoto(photo.file) : photo.preview) : ''
      const draft = {
        name: name.trim(),
        cuisine: cuisine.trim(),
        description: description.trim(),
        image,
        ingredientList: ingredients.map((item) => ({ Ingredient: item.name, amount: item.amount.trim() })),
        instructions: filledSteps.map((step) => ({ text: step.text.trim(), timeRequired: Number(step.minutes || 0) })),
      }
      if (recipe) {
        await updateRecipe(recipe.id, draft)
        // Back to the recipe page this was opened from, which loads the saved changes.
        leave()
      } else {
        const created = await createRecipe(draft)
        // Replace this page, so Back from the new recipe returns to where you started.
        navigate(`/recipe/${created.id}`, { replace: true })
      }
    } catch (error) {
      setProblems([`Couldn't save your recipe: ${(error as Error).message}`])
      setSaving(false)
    }
  }

  return (
    <Window
      title={editing ? 'Edit Recipe' : 'New Recipe'}
      footer={
        <div className="recipe-editor__actions">
          <button type="button" className="btn" onClick={leave}>
            Cancel
          </button>
          <button type="submit" form="recipe-editor" className="btn" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      }
    >
      <TopBar>
        <div className="top-bar__heading">
          <h1 className="top-bar__title">{editing ? 'Edit Recipe' : 'New Recipe'}</h1>
        </div>
      </TopBar>

      <form id="recipe-editor" className="recipe-editor" onSubmit={save} noValidate>
        <input
          className="field recipe-editor__input recipe-editor__name"
          aria-label="Name"
          placeholder="Recipe name"
          maxLength={100}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <div className="recipe-editor__meta">
          <input
            className="field recipe-editor__input"
            aria-label="Cuisine"
            placeholder="Cuisine, e.g. Italian"
            maxLength={50}
            value={cuisine}
            onChange={(event) => setCuisine(event.target.value)}
          />
          <span className="recipe-editor__total" aria-live="polite">
            {totalMinutes} min
          </span>
        </div>

        <div className="recipe-editor__photo">
          {photo ? (
            <img className="recipe-page__image" src={photo.preview} alt="Photo of your recipe" />
          ) : (
            <ImagePlaceholder className="recipe-page__image" />
          )}
          <div className="recipe-editor__photo-actions">
            <button type="button" className="btn" onClick={() => fileInputRef.current?.click()}>
              {photo ? 'Change photo' : 'Add photo'}
            </button>
            {photo && (
              <button type="button" className="btn" onClick={() => setPhoto(null)}>
                Remove photo
              </button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept={PHOTO_TYPES.join(',')}
            aria-label="Photo"
            hidden
            onChange={choosePhoto}
          />
        </div>

        <textarea
          className="field recipe-editor__input recipe-editor__description"
          aria-label="Description"
          placeholder="Describe your recipe"
          maxLength={1000}
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />

        <section className="group-box">
          <h2 className="group-box__title">Ingredients</h2>
          {ingredients.length > 0 && (
            <ul className="recipe-page__ingredients recipe-editor__ingredients">
              {ingredients.map((item) => (
                <li key={item.name}>
                  <span className="recipe-editor__ingredient-name">{item.name}</span>
                  <input
                    className="field recipe-editor__input recipe-editor__amount"
                    aria-label={`Amount of ${item.name}`}
                    placeholder="Amount"
                    maxLength={50}
                    value={item.amount}
                    onChange={(event) =>
                      setIngredients((current) =>
                        current.map((row) => (row.name === item.name ? { ...row, amount: event.target.value } : row)),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="btn btn--icon btn--small"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => setIngredients((current) => current.filter((row) => row.name !== item.name))}
                  >
                    <CloseIcon />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <IngredientCombobox
            exclude={ingredients.map((item) => item.name)}
            onPick={(picked) => setIngredients((current) => [...current, { name: picked, amount: '' }])}
          />
        </section>

        <section className="group-box">
          <h2 className="group-box__title">Steps</h2>
          <ol className="recipe-editor__steps">
            {steps.map((step, index) => (
              <li key={step.key}>
                <span className="recipe-editor__step-number" aria-hidden>
                  {index + 1}.
                </span>
                <textarea
                  className="field recipe-editor__input recipe-editor__step-text"
                  aria-label={`Step ${index + 1}`}
                  placeholder="What to do"
                  maxLength={500}
                  rows={2}
                  value={step.text}
                  onChange={(event) => updateStep(step.key, { text: event.target.value })}
                />
                <div className="recipe-editor__step-side">
                  <label className="recipe-editor__minutes">
                    <input
                      className="field recipe-editor__input"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={MAX_STEP_MINUTES}
                      step={1}
                      aria-label={`Step ${index + 1} minutes`}
                      placeholder="0"
                      value={step.minutes}
                      onChange={(event) => updateStep(step.key, { minutes: event.target.value })}
                    />
                    min
                  </label>
                  <button
                    type="button"
                    className="btn btn--icon btn--small"
                    aria-label={`Remove step ${index + 1}`}
                    disabled={steps.length === 1}
                    onClick={() => setSteps((current) => current.filter((row) => row.key !== step.key))}
                  >
                    <CloseIcon />
                  </button>
                </div>
              </li>
            ))}
          </ol>
          <button type="button" className="btn recipe-editor__add-step" onClick={addStep}>
            <PlusIcon />
            Add step
          </button>
        </section>

        {problems.length > 0 && (
          <div ref={problemsRef} className="recipe-editor__problems" role="alert">
            <ul>
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </div>
        )}
      </form>
    </Window>
  )
}

export default RecipeEditorPage
