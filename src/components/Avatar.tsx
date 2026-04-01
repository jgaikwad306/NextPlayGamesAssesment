interface AvatarProps {
  name: string
  color: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizes = {
  sm: 'w-5 h-5 text-[8px]',
  md: 'w-7 h-7 text-[11px]',
  lg: 'w-9 h-9 text-sm',
}

export function Avatar({ name, color, size = 'md', className = '' }: AvatarProps) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div
      className={`${sizes[size]} rounded-full flex items-center justify-center font-bold flex-shrink-0 ring-2 ring-bg-base ${className}`}
      style={{ backgroundColor: color + '28', color }}
      title={name}
    >
      {initials}
    </div>
  )
}
