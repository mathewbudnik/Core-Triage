const VARIANT = {
  primary:   'text-cream bg-accent hover:bg-accent-deep shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_12px_rgba(39,71,168,0.22)]',
  secondary: 'text-ink bg-card/70 border border-line-strong hover:bg-card hover:border-accent/50 hover:text-accent-deep',
  ghost:     'text-ink-soft hover:bg-[rgba(28,26,22,0.05)]',
}
export default function Button({ variant = 'primary', className = '', as: Tag = 'button', ...rest }) {
  return <Tag className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-150 active:scale-[0.97] disabled:opacity-50 ${VARIANT[variant]} ${className}`} {...rest} />
}
