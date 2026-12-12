const VARIANT = {
  primary:   'text-on-primary bg-primary hover:brightness-105',
  secondary: 'text-text bg-tile border border-line hover:brightness-125',
  ghost:     'text-muted hover:bg-text/5',
}
export default function Button({ variant = 'primary', className = '', as: Tag = 'button', ...rest }) {
  return <Tag className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-quick active:scale-[0.97] disabled:opacity-50 ${VARIANT[variant]} ${className}`} {...rest} />
}
