interface SectionIndexProps {
  index: string
  label: string
  theme?: 'dark' | 'light'
}

export function SectionIndex({ index, label, theme = 'dark' }: SectionIndexProps) {
  const borderColor = theme === 'dark' ? 'border-[#27272A]' : 'border-[#D4D3CE]'
  const textColor = theme === 'dark' ? 'text-[#A1A1AA]' : 'text-[#52525B]'

  return (
    <div className={`inline-flex items-center gap-3 border-b pb-2 font-mono text-xs uppercase tracking-[0.2em] ${borderColor} ${textColor}`}>
      <span className="text-[#FF4D1C] font-semibold">{index}</span>
      <span>/</span>
      <span>{label}</span>
    </div>
  )
}
