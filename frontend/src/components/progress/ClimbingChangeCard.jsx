import PentagonMorphTimeline from '../identity/PentagonMorphTimeline'
import HubStyleStrip from '../hub/HubStyleStrip'
import CardLabel from '../ui/CardLabel'

/** How the pentagon and climbing style have shifted. Hidden until there is something to show. */
export default function ClimbingChangeCard({ snapshots, styleProfile }) {
  const hasSnapshots = snapshots.length >= 2
  if (!hasSnapshots && !(styleProfile && styleProfile.confidence !== 'low')) return null
  return (
    <div className="card p-5">
      <CardLabel>HOW YOUR CLIMBING HAS CHANGED</CardLabel>
      <div className="mt-4 grid md:grid-cols-[1fr,280px] gap-8 items-start">
        {hasSnapshots ? <PentagonMorphTimeline snapshots={snapshots} /> : <div />}
        <HubStyleStrip profile={styleProfile} />
      </div>
    </div>
  )
}
