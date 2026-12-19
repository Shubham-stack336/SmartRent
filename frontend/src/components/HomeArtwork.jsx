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
  terrace: {
    src: '/homes/terrace.jpg',
    alt: 'Luxury modern apartment living room with L-shaped sofa and balcony trees view',
  },
  coastal: {
    src: '/homes/coastal.jpg',
    alt: 'Contemporary 2 BHK living-dining room with marble floors and panoramic windows',
  },
  courtyard: {
    src: '/homes/courtyard.jpg',
    alt: 'Calm Scandinavian-Indian studio apartment with warm wood credenza and daylight',
  },
  parkview: {
    src: '/homes/parkview.jpg',
    alt: 'Modern 2 BHK living room with olive linen sofa and park-facing balcony doors',
  },
  lakeside: {
    src: '/homes/lakeside.jpg',
    alt: 'Lakeside high-rise apartment living room overlooking water at golden hour',
  },
  horizon: {
    src: '/homes/horizon.jpg',
    alt: 'Quiet modern corner 2 BHK living room bathed in golden sunset light',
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
