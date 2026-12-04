import { useId, useState } from 'react'
import type { KeyboardEvent, Ref } from 'react'
import { searchIngredients } from '../../data/ingredients'
import './IngredientCombobox.css'

type IngredientComboboxProps = {
  onPick: (name: string) => void
  // Ingredients already chosen, left out of the suggestions.
  exclude?: string[]
  inputRef?: Ref<HTMLInputElement>
  autoFocus?: boolean
  // Escape pressed while no suggestions are showing.
  onEscape?: () => void
  // Backspace pressed in the empty box.
  onBackspaceEmpty?: () => void
}

// Text box that suggests matching ingredients from the master list as you type.
function IngredientCombobox({
  onPick,
  exclude = [],
  inputRef,
  autoFocus,
  onEscape,
  onBackspaceEmpty,
}: IngredientComboboxProps) {
  const [query, setQuery] = useState('')
  const [listOpen, setListOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const listId = useId()

  const matches = searchIngredients(query, exclude)
  const showList = listOpen && matches.length > 0
  const showNoMatches = listOpen && query.trim() !== '' && matches.length === 0
  const active = Math.min(activeIndex, matches.length - 1)
  const optionId = (index: number) => `${listId}-option-${index}`

  function pick(name: string) {
    onPick(name)
    setQuery('')
    setActiveIndex(0)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        if (matches.length === 0) return
        event.preventDefault()
        setListOpen(true)
        const step = event.key === 'ArrowDown' ? 1 : -1
        setActiveIndex(Math.min(matches.length - 1, Math.max(0, active + step)))
        return
      }
      case 'Enter':
        // Enter picks the highlighted match; with nothing typed it does whatever the surrounding form does.
        if (showList) {
          event.preventDefault()
          pick(matches[active])
        } else if (query.trim()) {
          event.preventDefault()
        }
        return
      case 'Escape':
        // First Escape closes the suggestions; the next one goes to onEscape, or bubbles up
        // (in the search popup, that closes the popup).
        if (showList || showNoMatches) setListOpen(false)
        else if (onEscape) onEscape()
        else return
        event.preventDefault()
        event.stopPropagation()
        return
      case 'Backspace':
        if (query === '') onBackspaceEmpty?.()
    }
  }

  return (
    <div className="ingredient-combobox">
      <input
        ref={inputRef}
        type="text"
        className="field ingredient-combobox__input"
        placeholder="Add an ingredient…"
        aria-label="Add an ingredient"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-activedescendant={showList ? optionId(active) : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        enterKeyHint="done"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          setActiveIndex(0)
          setListOpen(true)
        }}
        onFocus={() => setListOpen(true)}
        onBlur={() => setListOpen(false)}
        onKeyDown={handleKeyDown}
      />

      {showList && (
        <ul id={listId} role="listbox" aria-label="Matching ingredients" className="dropdown-list">
          {matches.map((name, index) => (
            <li
              key={name}
              id={optionId(index)}
              role="option"
              aria-selected={index === active}
              className={index === active ? 'dropdown-option dropdown-option--active' : 'dropdown-option'}
              // Keep focus in the text box so the keyboard stays up on a phone.
              onPointerDown={(event) => event.preventDefault()}
              onPointerEnter={() => setActiveIndex(index)}
              onClick={() => pick(name)}
            >
              {name}
            </li>
          ))}
        </ul>
      )}

      {showNoMatches && (
        <p className="dropdown-list ingredient-combobox__no-matches" role="status">
          No matching ingredients
        </p>
      )}
    </div>
  )
}

export default IngredientCombobox
