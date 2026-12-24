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
    <SmoothScroll>
      <div className="min-h-screen bg-[#09090B] text-[#F4F3EF]">
        <Navbar />
        <main>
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
  )
}

export default App
