import { Nav } from "@/components/Nav";
import { HeroCine } from "@/components/hero/HeroCine";
import { Dust } from "@/components/dust/Dust";
import { Problem } from "@/components/sections/Problem";
import { Alethia } from "@/components/sections/Alethia";
import { Capabilities } from "@/components/sections/Capabilities";
import { Impact } from "@/components/sections/Impact";
import { Market } from "@/components/sections/Market";
import { BusinessModel } from "@/components/sections/BusinessModel";
import { Contact } from "@/components/sections/Contact";
import { Footer } from "@/components/Footer";
import { SkipLink } from "@/components/SkipLink";
import { Paper } from "@/components/Paper";

export default function Home() {
  return (
    <>
      <SkipLink />
      <Nav />
      <main id="main">
        <HeroCine />
        <Dust />
        <Paper>
          <Problem />
          <Alethia />
          <Capabilities />
          <Impact />
          <Market />
          <BusinessModel />
          <Contact />
        </Paper>
      </main>
      <Footer />
    </>
  );
}
