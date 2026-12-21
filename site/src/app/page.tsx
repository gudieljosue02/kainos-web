import { Nav } from "@/components/Nav";
import { Onda } from "@/components/onda/Onda";
import { Hero } from "@/components/sections/Hero";
import { Problem } from "@/components/sections/Problem";
import { How } from "@/components/sections/How";
import { Sees } from "@/components/sections/Sees";
import { Statement } from "@/components/sections/Statement";
import { Market } from "@/components/sections/Market";
import { Routes } from "@/components/sections/Routes";
import { Contact } from "@/components/sections/Contact";
import { Footer } from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />
        <Problem />
        <How />
        <Sees />
        <Statement />
        <Market />
        <Routes />
        <Contact />
      </main>
      <Footer />
      <Onda />
    </>
  );
}
