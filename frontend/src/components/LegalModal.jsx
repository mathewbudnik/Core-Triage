import Modal from './ui/Modal'

/**
 * Long-form legal text (Privacy Policy, Terms of Service). Pass `document`
 * from data/legal.js.
 */
export default function LegalModal({ document, onClose }) {
  return (
    <Modal
      title={document.title}
      subtitle={`Effective ${document.effective}`}
      onClose={onClose}
      size="lg"
      footer={
        <div className="flex justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">Close</button>
        </div>
      }
    >
      <p className="ct-body-soft">{document.intro}</p>
      {document.sections.map((section) => (
        <section key={section.heading} className="mt-6">
          <h3 className="text-[15px] font-semibold text-ink">{section.heading}</h3>
          <div className="mt-1.5 space-y-2">
            {section.body.map((para, j) => (
              <p key={j} className="ct-body-soft">{para}</p>
            ))}
          </div>
        </section>
      ))}
    </Modal>
  )
}
