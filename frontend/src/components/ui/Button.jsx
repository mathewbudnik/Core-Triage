const VARIANT = {
  primary:   'text-cream bg-accent hover:bg-accent-deep shadow-[inset_0_1px_0_rgba(255,255,255,0.3),inset_0_-1px_0_rgba(0,0,0,0.16),0_1px_0_rgba(31,90,64,0.35),0_6px_16px_rgba(47,125,91,0.26)]',
  secondary: 'text-ink bg-card/60 backdrop-blur-[10px] border border-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(28,26,22,0.08)] hover:bg-card hover:border-accent/50 hover:text-accent-deep',
  ghost:     'text-ink-soft hover:bg-[rgba(28,26,22,0.05)]',
}
export default function Button({ variant = 'primary', className = '', as: Tag = 'button', ...rest }) {
  return <Tag className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-quick active:scale-[0.97] disabled:opacity-50 ${VARIANT[variant]} ${className}`} {...rest} />
}
