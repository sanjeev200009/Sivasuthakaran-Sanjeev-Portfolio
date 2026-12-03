import React, {useEffect, useState} from 'react';
import gsap from "gsap";
import {ScrollTrigger} from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import {ThemeProvider} from "./context/ThemeContext.jsx";
import Preloader from "./components/Preloader.jsx";
import Navbar from "./components/Navbar.jsx";
import HeroSection from "./components/Sections/HeroSection.jsx";
import LiveCursorSection from "./components/Sections/LiveCursorSection.jsx";
import TrustedBuildersSection from "./components/Sections/TrustedBuildersSection.jsx";
import SkillSection from "./components/Sections/SkillSection.jsx";
import ProjectSection from './components/Sections/ProjectSection.jsx';
import AboutSection from './components/Sections/AboutSection.jsx';
import ContactSection from './components/Sections/ContactSection.jsx';
import Footer from './components/Footer.jsx';

const App = () => {
    const [isLoading, setIsLoading] = useState(true);

    // Smooth, eased scrolling for the whole page, driven by GSAP's clock so every
    // scroll animation stays in step with it. Skipped for reduced motion.
    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
        const lenis = new Lenis({lerp: 0.09});
        const tick = (time) => lenis.raf(time * 1000);
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);
        return () => {
            gsap.ticker.remove(tick);
            lenis.destroy();
        };
    }, []);

    return (
        <ThemeProvider>
            {isLoading && <Preloader onComplete={() => setIsLoading(false)}/>}
            <div
                className="min-h-screen"
                aria-hidden={isLoading ? "true" : undefined}
                inert={isLoading ? true : undefined}
            >
                    <Navbar/>
                    <HeroSection/>
                    {/* Opaque panel that slides up over the sticky hero */}
                    <div className="scroll-curtain">
                        <LiveCursorSection/>
                        <TrustedBuildersSection/>
                        <SkillSection/>
                        <ProjectSection/>
                        <AboutSection/>
                        <ContactSection/>
                        <Footer/>
                    </div>
                </div>
        </ThemeProvider>
    );
};
export default App;
