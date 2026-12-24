import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useSmoothScroll } from './SmoothScroll'

const NAV_LINKS = [
  { label: 'Why Kairo', href: '#problem' },
  { label: 'How It Helps', href: '#solution' },
  { label: 'How It Works', href: '#workflow' },
  { label: 'Features', href: '#features' },
  { label: 'Ask Support', href: '#demo' },
]

export function Navbar() {
  const { scrollTo } = useSmoothScroll()
  const { user, isAuthenticated } = useAuth()
  const [progress, setProgress] = useState(0)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const firstMobileLinkRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0
      setProgress(pct)
      setScrolled(scrollTop > 40)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    if (!mobileOpen) return

    firstMobileLinkRef.current?.focus()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false)
        menuButtonRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [mobileOpen])

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault()
    setMobileOpen(false)
    scrollTo(href, -48)
  }

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300 ${
        scrolled ? 'bg-[#09090B]/90 backdrop-blur-md border-b border-[#27272A]' : 'bg-transparent'
      }`}
    >
      {/* Scroll progress hairline */}
      <div
        className="absolute bottom-0 left-0 h-[2px] bg-[#FF4D1C] transition-[width] duration-75"
        style={{ width: `${progress}%` }}
        aria-hidden="true"
      />

      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-6 md:px-12">
        <a
          href="#hero"
          onClick={(e) => handleNavClick(e, '#hero')}
          className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-[#F4F3EF]"
        >
          <span className="inline-block h-2.5 w-2.5 bg-[#FF4D1C]" aria-hidden="true" />
          <span className="font-mono uppercase tracking-[0.18em]">Kairo</span>
          <span className="hidden sm:inline font-mono text-[10px] text-[#71717A] border border-[#27272A] px-1.5 py-0.5">
            HELP CENTER
          </span>
        </a>

        <nav className="hidden md:flex items-center gap-8" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              className="font-mono text-xs uppercase tracking-[0.14em] text-[#A1A1AA] hover:text-[#F4F3EF] transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href="#demo"
            onClick={(e) => handleNavClick(e, '#demo')}
            className="hidden sm:inline-flex items-center gap-2 border border-[#FF4D1C] bg-[#FF4D1C]/10 px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-[#F4F3EF] hover:bg-[#FF4D1C] hover:text-[#09090B] transition-colors"
          >
            <span>{isAuthenticated && user ? user.name.split(' ')[0] : 'Get Help'}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center border border-[#27272A] p-2 text-[#F4F3EF] hover:border-[#FF4D1C]"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav"
          className="md:hidden border-b border-[#27272A] bg-[#09090B] px-6 py-6"
        >
          <nav className="flex flex-col gap-4" aria-label="Mobile navigation">
            {NAV_LINKS.map((link, idx) => (
              <a
                key={link.href}
                ref={idx === 0 ? firstMobileLinkRef : undefined}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="font-mono text-sm uppercase tracking-[0.16em] text-[#A1A1AA] hover:text-[#FF4D1C] py-1"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  )
}
