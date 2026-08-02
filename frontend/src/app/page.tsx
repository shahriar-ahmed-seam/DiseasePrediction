import { Demo } from "@/components/Demo";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";

export default function Home() {
  return (
    <main>
      <Hero />
      <Demo />
      <HowItWorks />
      <Footer />
    </main>
  );
}
