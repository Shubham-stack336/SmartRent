const PHOTO_MAP = {
  glasshouse: {
    src: '/homes/glasshouse.jpg',
    alt: 'Modern two-story glasshouse residence surrounded by trees at twilight',
  },
  sunlit: {
    src: '/homes/sunlit.jpg',
    alt: 'Sunlit modern 2 BHK apartment living room with warm oak floors and balcony',
  },
  loft: {
    src: '/homes/loft.jpg',
    alt: 'Skyline glass loft living space with floor-to-ceiling city view windows',
  },
  minimal: {
    src: '/homes/minimal.jpg',
    alt: 'Minimal serene apartment interior with arched balcony windows and warm tones',
  },
}

export function HomeArtwork({ variant = 'glasshouse', className = 'h-full w-full', alt }) {
  const photo = PHOTO_MAP[variant] ?? PHOTO_MAP.glasshouse
  return (
    <img
      src={photo.src}
      alt={alt ?? photo.alt}
      loading={variant === 'glasshouse' ? 'eager' : 'lazy'}
      decoding="async"
      className={`object-cover ${className}`}
    />
  )
}
