interface AvatarProps {
  name: string
  color: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizes = { sm: 'w-5 h-5 text-[9px]', md: 'w-7 h-7 text-xs', lg: 'w-9 h-9 text-sm' }

export function Avatar({ name, color, size = 'md', className = '' }: AvatarProps) {
  const initials = name
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div
      className={`${sizes[size]} rounded-full flex items-center justify-center font-semibold border-2 border-bg-primary flex-shrink-0 ${className}`}
      style={{ backgroundColor: color + '33', color, borderColor: '#0D0D12' }}
      title={name}
    >
      {initials}
    </div>
  )
}
