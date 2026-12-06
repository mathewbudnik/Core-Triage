import { useState } from 'react'

const ASPECT = {
  hero: 'aspect-[4/3]',
  banner: 'aspect-[16/7]',
  square: 'aspect-square',
}

/**
 * A photo from public/photos, already printed in the warm mono duotone
 * (scripts/duotone_photos.py). The shape is fixed before the image loads,
 * so the page doesn't jump: a paper block shows first and the photo fades
 * in over it. Decorative by default; pass alt when it carries meaning.
 */
export default function Photo({ name, shape = 'banner', alt = '', className = '' }) {
  const [loaded, setLoaded] = useState(false)
  return (
    <div className={`relative overflow-hidden rounded-xl bg-side shadow-frost ${ASPECT[shape]} ${className}`}>
      <img
        src={`/photos/${name}.webp`}
        alt={alt}
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-standard ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  )
}
