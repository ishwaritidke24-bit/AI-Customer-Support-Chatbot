import { AuthProvider } from './context/AuthContext'
import { SmoothScroll } from './components/layout/SmoothScroll'
import { Navbar } from './components/layout/Navbar'
import { Footer } from './components/layout/Footer'
import { HeroSection } from './components/sections/HeroSection'
import { ProblemSection } from './components/sections/ProblemSection'
import { SolutionSection } from './components/sections/SolutionSection'
import { HowItWorksSection } from './components/sections/HowItWorksSection'
import { FeaturesSection } from './components/sections/FeaturesSection'
import { InteractiveDemoSection } from './components/sections/InteractiveDemoSection'
import { FinalCTASection } from './components/sections/FinalCTASection'

export function App() {
  return (
    <AuthProvider>
      <SmoothScroll>
      <div className="min-h-screen bg-[#09090B] text-[#F4F3EF] overflow-x-clip">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:bg-[#FF4D1C] focus:text-[#09090B] focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:uppercase focus:tracking-[0.14em]"
        >
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content" tabIndex={-1} className="focus:outline-none">
          <HeroSection />
          <ProblemSection />
          <SolutionSection />
          <HowItWorksSection />
          <FeaturesSection />
          <InteractiveDemoSection />
          <FinalCTASection />
        </main>
        <Footer />
      </div>
    </SmoothScroll>
    </AuthProvider>
  )
}

export default App
