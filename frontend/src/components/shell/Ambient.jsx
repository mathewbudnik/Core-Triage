const PHOTO = { home: 'home', train: 'train', coach: 'coach', recover: 'recover' }

// Fades the glow out to the page background so no hard edge shows.
const FADE = 'linear-gradient(to bottom, black 40%, transparent)'

/**
 * Ambient: a faint, heavily blurred photo fixed behind the page so the glass
 * panels have something to blur. Decorative only; hidden under reduced
 * transparency (see .ct-ambient in index.css).
 */
export default function Ambient({ tab }) {
  if (tab === 'triage') return null // the injury check shows no photo
  const name = PHOTO[tab] ?? 'home'
  return (
    <div
      aria-hidden="true"
      className="ct-ambient fixed inset-x-0 top-0 h-[460px] -z-10 pointer-events-none"
      style={{ WebkitMaskImage: FADE, maskImage: FADE }}
    >
      <img
        src={`/photos/${name}.webp`}
        alt=""
        className="w-full h-full object-cover"
        style={{ filter: 'blur(70px) saturate(1.4)', opacity: 0.22 }}
      />
    </div>
  )
}
