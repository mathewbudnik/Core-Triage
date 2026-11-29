/**
 * The chosen body area at the top of the injury check, with a link to pick
 * a different one.
 *
 * Props:
 *   region:          string, display name ("Wrist", "Lower Back")
 *   onChangeRegion:  () => void
 */
export default function TriageRegionPill({ region, onChangeRegion }) {
  return (
    <div className="flex items-baseline justify-between gap-3 mb-6">
      <h1 className="ct-display">{region}</h1>
      <button
        type="button"
        onClick={onChangeRegion}
        className="text-[14px] font-medium text-accent underline underline-offset-4 hover:text-accent-deep"
      >
        Change area
      </button>
    </div>
  )
}
