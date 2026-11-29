import Modal from './ui/Modal'

const POINTS = [
  'CoreTriage is not a medical diagnosis tool. It does not replace advice, diagnosis, or treatment from a professional.',
  'What it shows you is general information about common climbing injuries.',
  'See a qualified healthcare professional about any injury or medical concern.',
  'CoreTriage is not liable for decisions you make based on what it shows you.',
  'If an injury is serious or getting worse, stop using the app and get medical care.',
]

const PRIVACY_POINTS = [
  'Your data is never sold. It is shared only with the service providers listed in the Privacy Policy.',
  'You can ask for your data to be deleted at any time.',
]

export default function DisclaimerModal({ onAccept, onExit, readOnly = false }) {
  const footer = readOnly ? (
    <button type="button" onClick={onExit} className="btn-secondary w-full">Close</button>
  ) : (
    <div className="flex flex-col sm:flex-row-reverse gap-2">
      <button type="button" onClick={onAccept} className="btn-primary flex-1">I understand and agree</button>
      <button type="button" onClick={onExit} className="btn-secondary flex-1">Leave</button>
    </div>
  )

  return (
    <Modal
      title="Before you start"
      subtitle="CoreTriage gives general injury guidance, not medical care."
      onClose={readOnly ? onExit : undefined}
      footer={footer}
    >
      <p className="pl-3 border-l-4 border-danger text-[15px] font-semibold text-danger">
        In an emergency, call 911. Don&apos;t use this app.
      </p>

      <p className="text-[14px] font-semibold text-ink mt-5">By continuing you agree that:</p>
      <ul className="mt-1 border-t border-line">
        {POINTS.map((point) => (
          <li key={point} className="py-2 border-b border-line text-[14px] text-ink-soft leading-relaxed">{point}</li>
        ))}
      </ul>

      {!readOnly && (
        <>
          <p className="text-[14px] font-semibold text-ink mt-5">If you save data:</p>
          <ul className="mt-1 border-t border-line">
            {PRIVACY_POINTS.map((point) => (
              <li key={point} className="py-2 border-b border-line text-[14px] text-ink-soft leading-relaxed">{point}</li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  )
}
