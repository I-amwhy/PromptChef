import './ImagePlaceholder.css'

type ImagePlaceholderProps = { className?: string }

// Stand-in for a recipe photo until there are real images: a sunken grey well with a picture icon.
// Size it with the className passed in.
function ImagePlaceholder({ className }: ImagePlaceholderProps) {
  return (
    <div className={className ? `image-placeholder ${className}` : 'image-placeholder'} aria-hidden>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" shapeRendering="crispEdges">
        <rect x="3" y="5" width="18" height="14" />
        <circle cx="8.5" cy="9.5" r="1.5" shapeRendering="auto" />
        <path d="M3 17l5-5 3 3 4-4 6 6" shapeRendering="auto" />
      </svg>
    </div>
  )
}

export default ImagePlaceholder
