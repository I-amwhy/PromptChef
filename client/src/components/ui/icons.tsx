// Chunky, square-capped strokes to sit well with the Windows 95 bevels.
const iconProps = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 3,
  strokeLinecap: 'square',
  strokeLinejoin: 'miter',
  'aria-hidden': true,
} as const

export function SearchIcon() {
  return (
    <svg {...iconProps}>
      <circle cx="10" cy="10" r="6" />
      <path d="m15 15 5 5" />
    </svg>
  )
}

export function BackIcon() {
  return (
    <svg {...iconProps}>
      <path d="M20 12H5M11 5l-7 7 7 7" />
    </svg>
  )
}

export function PlusIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 4v16M4 12h16" />
    </svg>
  )
}

export function CloseIcon() {
  return (
    <svg {...iconProps}>
      <path d="M5 5l14 14M19 5 5 19" />
    </svg>
  )
}

// Outline star; filled in when `filled` (e.g. the recipe is bookmarked).
export function StarIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg {...iconProps} strokeWidth={2} strokeLinejoin="round" fill={filled ? 'currentColor' : 'none'}>
      <path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5-4.9-4.5 6.6-.8z" />
    </svg>
  )
}

export function PencilIcon() {
  return (
    <svg {...iconProps} strokeWidth={2}>
      <path d="M4 20l1-5L16 4l4 4L9 19z" />
      <path d="M13 7l4 4" />
    </svg>
  )
}
