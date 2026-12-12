/**
 * Small uppercase title for a card or stat tile. `color` overrides the muted default;
 * `as` picks the element (h2 for a card's heading).
 */
export default function CardLabel({ children, color, as: Tag = 'p' }) {
  return <Tag className="ct-label" style={color ? { color } : undefined}>{children}</Tag>
}
