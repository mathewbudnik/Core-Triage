/**
 * Small uppercase title for a card or stat tile. `color` overrides the muted default.
 */
export default function CardLabel({ children, color }) {
  return <p className="ct-label" style={color ? { color } : undefined}>{children}</p>
}
