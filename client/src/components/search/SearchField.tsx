import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { navigate } from '../../lib/router'
import IngredientPicker from './IngredientPicker'
import { SearchIcon } from '../ui/icons'
import './SearchField.css'

type SearchFieldProps = {
  placeholder: string
  defaultValue?: string
  defaultIngredients?: string[]
}

// A search field whose ingredient filters drop down beneath it while it's in use.
// Submitting (Enter, the phone keyboard's Search key, or the Search button) opens the results page.
function SearchField({ placeholder, defaultValue, defaultIngredients = [] }: SearchFieldProps) {
  const [open, setOpen] = useState(false)
  const [ingredients, setIngredients] = useState(defaultIngredients)
  const formRef = useRef<HTMLFormElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const popupId = useId()

  // Close when the user taps or clicks anywhere outside.
  useEffect(() => {
    if (!open) return
    function handlePointerDown(event: PointerEvent) {
      if (!formRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [open])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const params = new URLSearchParams()
    params.set('q', data.get('q')?.toString().trim() ?? '')
    for (const ingredient of data.getAll('ingredient')) params.append('ingredient', ingredient.toString())
    setOpen(false)
    inputRef.current?.blur()
    navigate(`/results?${params}`)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
      inputRef.current?.focus()
    }
  }

  return (
    <form ref={formRef} className="search-box" role="search" onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
      <div className="field search-field">
        <SearchIcon />
        <input
          ref={inputRef}
          type="search"
          name="q"
          placeholder={placeholder}
          defaultValue={defaultValue}
          enterKeyHint="search"
          aria-label={placeholder}
          aria-expanded={open}
          aria-controls={popupId}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
        />
      </div>

      {/* Kept mounted while hidden so picked ingredients are still submitted with the form. */}
      <div id={popupId} className="search-box__popup" hidden={!open}>
        <section className="group-box">
          <h2 className="group-box__title">Ingredients</h2>
          <IngredientPicker selected={ingredients} onChange={setIngredients} />
        </section>

        <div className="search-box__actions">
          <button type="button" className="btn" onClick={() => setIngredients([])} disabled={ingredients.length === 0}>
            Clear
          </button>
          <button type="submit" className="btn">
            Search
          </button>
        </div>
      </div>
    </form>
  )
}

export default SearchField
