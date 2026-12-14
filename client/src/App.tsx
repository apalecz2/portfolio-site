import React from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import About from "./components/About";
import Skills from "./components/Skills";
import Projects from "./components/Projects";
import Experience from "./components/Experience";
import Contact from "./components/Contact";
import FadeInSection from "./components/FadeInSection";
import Footer from "./components/Footer";
import Education from "./components/Education";
import TopoIslands from "./components/TopoIslands";
import TopoTuner from "./components/TopoTuner";
import PalettePicker from "./components/PalettePicker";
import { TUNER_ENABLED } from "./topo/params";
import { syncFaviconToSystemTheme } from "./favicon";

const App: React.FC = () => {
    React.useEffect(() => syncFaviconToSystemTheme(), []);
    const rootRef = React.useRef<HTMLDivElement | null>(null);

    return (
        // overflow-clip (not hidden) so the sticky header still sticks while margin islands are clipped
        <div id="top" ref={rootRef} className="relative min-h-screen overflow-clip bg-paper font-serif text-ink">
            <div aria-hidden="true" className="paper absolute inset-0 z-[1]" />
            <TopoIslands rootRef={rootRef} />

            <Header />

            <main className="relative z-[2] mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)]">
                <FadeInSection><Hero /></FadeInSection>
                <FadeInSection><About /></FadeInSection>
                <FadeInSection><Experience /></FadeInSection>
                <FadeInSection><Skills /></FadeInSection>
                <FadeInSection><Projects /></FadeInSection>
                <FadeInSection><Education /></FadeInSection>
                <FadeInSection><Contact /></FadeInSection>
            </main>

            <Footer />
            {TUNER_ENABLED && <TopoTuner />}
            <PalettePicker />
        </div>
    );
};

export default App;
