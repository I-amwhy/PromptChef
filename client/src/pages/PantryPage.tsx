import { useRef, useState } from 'react'
import { usePantry } from '../api/pantry'
import TopBar from '../components/layout/TopBar'
import Window from '../components/layout/Window'
import IngredientCombobox from '../components/search/IngredientCombobox'
import { CloseIcon, PlusIcon } from '../components/ui/icons'
import './PantryPage.css'

function PantryPage() {
  const [adding, setAdding] = useState(false)
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const pantry = usePantry()

  function closeAddRow() {
    setAdding(false)
    addButtonRef.current?.focus()
  }

  return (
    <Window title="My Pantry">
      <TopBar>
        <button
          ref={addButtonRef}
          type="button"
          className={adding ? 'btn btn--icon btn--pressed top-bar__end' : 'btn btn--icon top-bar__end'}
          aria-label="Add ingredient"
          aria-pressed={adding}
          onClick={() => (adding ? closeAddRow() : setAdding(true))}
        >
          <PlusIcon />
        </button>
      </TopBar>

      {adding && (
        <div className="pantry-page__add">
          <IngredientCombobox autoFocus exclude={pantry.items} onPick={pantry.add} onEscape={closeAddRow} />
          <button type="button" className="btn" onClick={closeAddRow}>
            Done
          </button>
        </div>
      )}

      {pantry.status === 'error' && (
        <div className="pantry-page__error" role="alert">
          <span>Couldn't reach the pantry server: {pantry.message}</span>
          <button type="button" className="btn" onClick={pantry.reload}>
            Retry
          </button>
        </div>
      )}

      {pantry.items.length === 0 ? (
        pantry.status !== 'error' && (
          <p className="pantry-page__message">
            {pantry.status === 'loading' ? 'Loading…' : 'Your pantry is empty. Press + to add ingredients.'}
          </p>
        )
      ) : (
        <ul className="field pantry-page__list">
          {pantry.items.map((name) => (
            <li key={name}>
              <span>{name}</span>
              <button
                type="button"
                className="btn btn--icon btn--small"
                aria-label={`Remove ${name}`}
                onClick={() => pantry.remove(name)}
              >
                <CloseIcon />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Window>
  )
}

export default PantryPage
