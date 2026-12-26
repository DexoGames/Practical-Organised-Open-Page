import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { GAMES_DATA } from "../data/games";
import { PROJECTS_DATA } from "../data/projects";
import { gameToCard, projectToCard } from "../lib/cards";
import { Navbar } from "../components/Navbar/Navbar";
import { Hero } from "../components/Hero/Hero";
import { FeaturedSlider } from "../components/FeaturedSlider/FeaturedSlider";
import { About } from "../components/About/About";
import { ProjectStack } from "../components/ProjectStack/ProjectStack";
import { PhotosStrip } from "../components/PhotosStrip/PhotosStrip";
import { Contact } from "../components/Contact/Contact";
import { Footer } from "../components/Footer/Footer";

const gameCards = GAMES_DATA.map(gameToCard);
const projectCards = PROJECTS_DATA.map(projectToCard);

export function HomePage() {
  const location = useLocation();

  // Scroll to a hash target (e.g. /#about) once sections have rendered.
  useEffect(() => {
    if (location.hash) {
      const id = setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView(), 0);
      return () => clearTimeout(id);
    }
  }, [location.hash]);

  return (
    <>
      <Navbar variant="home" />
      <main>
        <Hero />
        <FeaturedSlider />
        <About />
        <ProjectStack id="projects" cards={projectCards} />
        <ProjectStack id="games" cards={gameCards} />
        <PhotosStrip />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
