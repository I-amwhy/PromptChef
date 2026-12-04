import { useRef } from 'react'
import { usePantry } from '../../api/pantry'
import { CloseIcon } from '../ui/icons'
import IngredientCombobox from './IngredientCombobox'
import './IngredientPicker.css'

type IngredientPickerProps = {
  selected: string[]
  onChange: (selected: string[]) => void
}

// Type to find an ingredient among hundreds; each pick becomes a removable chip.
// The picks are submitted with the surrounding form as hidden "ingredient" fields.
function IngredientPicker({ selected, onChange }: IngredientPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const pantry = usePantry()
  const missingPantryItems = pantry.items.filter((name) => !selected.includes(name))

  function remove(name: string) {
    onChange(selected.filter((item) => item !== name))
    inputRef.current?.focus()
  }

  return (
    <div className="ingredient-picker">
      {selected.length > 0 && (
        <ul className="ingredient-picker__chips" aria-label="Picked ingredients">
          {selected.map((name) => (
            <li key={name}>
              <button type="button" className="btn chip" onClick={() => remove(name)} aria-label={`Remove ${name}`}>
                {name}
                <CloseIcon />
              </button>
              <input type="hidden" name="ingredient" value={name} />
            </li>
          ))}
        </ul>
      )}

      <IngredientCombobox
        inputRef={inputRef}
        exclude={selected}
        onPick={(name) => onChange([...selected, name])}
        onBackspaceEmpty={() => selected.length > 0 && remove(selected[selected.length - 1])}
      />

      <button
        type="button"
        className="btn ingredient-picker__pantry"
        onClick={() => onChange([...selected, ...missingPantryItems])}
        disabled={missingPantryItems.length === 0}
      >
        Use my pantry
      </button>
    </div>
  )
}

export default IngredientPicker
