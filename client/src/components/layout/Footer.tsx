import { useSmoothScroll } from './SmoothScroll'

export function Footer() {
  const { scrollTo } = useSmoothScroll()

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, target: string) => {
    e.preventDefault()
    scrollTo(target, -48)
  }

  return (
    <footer className="bg-[#09090B] text-[#71717A] border-t border-[#27272A] py-12">
      <div className="mx-auto max-w-[1440px] px-6 md:px-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 font-mono text-xs">
        <div className="flex items-center gap-3 text-[#F4F3EF]">
          <span className="inline-block h-2 w-2 bg-[#FF4D1C]" />
          <span className="uppercase tracking-[0.18em] font-semibold">Kairo</span>
          <span className="text-[#71717A]">— AI Customer Support Platform</span>
        </div>

        <div className="flex flex-wrap gap-6 uppercase tracking-[0.14em]">
          <a href="#problem" onClick={(e) => handleLink(e, '#problem')} className="hover:text-[#F4F3EF]">
            Why Kairo
          </a>
          <a href="#solution" onClick={(e) => handleLink(e, '#solution')} className="hover:text-[#F4F3EF]">
            How It Helps
          </a>
          <a href="#workflow" onClick={(e) => handleLink(e, '#workflow')} className="hover:text-[#F4F3EF]">
            How It Works
          </a>
          <a href="#features" onClick={(e) => handleLink(e, '#features')} className="hover:text-[#F4F3EF]">
            Features
          </a>
          <a href="#demo" onClick={(e) => handleLink(e, '#demo')} className="hover:text-[#F4F3EF]">
            Ask Support
          </a>
        </div>
      </div>
    </footer>
  )
}
