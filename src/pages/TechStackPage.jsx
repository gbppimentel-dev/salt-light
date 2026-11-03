import {
  BookOpen,
  Code2,
  Database,
  Globe,
  Layers,
  Shield,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ChapterIntro, Reveal } from "@/components/ui/Atelier";
import Brand from "@/components/layout/Brand";
import "@/styles/guide.css";
const layers = [
  {
    name: "The Experience",
    subtitle: "What You See & Feel",
    icon: Layers,
    tools: [
      ["React", "Components and application state"],
      ["React Router", "Pages, protected routes, and navigation"],
      ["Framer Motion", "Spring gestures, entrances, and transitions"],
      ["Radix UI + Lucide", "Accessible controls and interface icons"],
      ["DM Sans · Manrope · Fraunces", "Readable controls and expressive character"],
    ],
  },
  {
    name: "The Foundation",
    subtitle: "What Holds Your Story",
    icon: Database,
    tools: [
      ["Supabase + PostgreSQL", "Goals, reflections, characters, and community"],
      ["Supabase Auth + Google", "Sign-in and account sessions"],
      ["Row Level Security", "Per-user access policies in the database"],
      ["TanStack Query", "Shared server state, refresh, and caching"],
    ],
  },
  {
    name: "The Word & the Craft",
    subtitle: "What Gives It Meaning",
    icon: BookOpen,
    tools: [
      ["API.Bible", "Available translations and passage previews"],
      ["World English Bible", "The daily verse reading collection"],
      ["React Bits", "Inspiration for elastic, swipe, and spring interactions"],
      ["Canvas 2D", "Your downloadable Journey card"],
      ["Flat RPG Artwork", "Distinct crests, skill glyphs, objects, and award medals"],
    ],
  },
  {
    name: "The Way It Reaches You",
    subtitle: "Built to Go Along",
    icon: Globe,
    tools: [
      ["Vite + JavaScript", "Local development and production builds"],
      ["Tailwind CSS + Custom CSS", "Responsive layouts and the visual system"],
      ["PWA + Workbox", "Installable web experience and service worker"],
      ["Capacitor", "The bridge to native mobile packaging"],
      ["Vercel", "Web hosting and deployment"],
    ],
  },
];
export default function TechStackPage() {
  return (
    <div className="atelier-page about-page">
      <ChapterIntro
        eyebrow="Faith in the Everyday · Care in the Details"
        title="About Salt & Light"
        icon={Code2}
      >
        A daily companion for meaningful goals, reflection, and a little more light.
      </ChapterIntro>
      <Reveal className="about-manifesto">
        <Brand />
        <h2>
          Small Steps.
          <br />
          <em>A Bigger Adventure.</em>
        </h2>
        <p>
          Rooted in faith. Built around the belief that growth often looks like a small, ordinary
          step taken again.
        </p>
        <span>LifeCity Church of Christ</span>
        <div className="about-thread" aria-hidden="true">
          <Sprig />
        </div>
      </Reveal>
      <div className="about-system-heading">
        <span className="atelier-eyebrow">Built for the Adventure</span>
        <h2>The Tools Behind the Journey</h2>
        <p>The tools and ideas that make this space possible.</p>
      </div>
      <div className="about-layers">
        {layers.map((layer, index) => (
          <Reveal key={layer.name} className="about-layer" delay={index * 0.04}>
            <div className="about-layer-number">{String(index + 1).padStart(2, "0")}</div>
            <header>
              <layer.icon size={25} strokeWidth={1.1} />
              <div>
                <span>{layer.subtitle}</span>
                <h3>{layer.name}</h3>
              </div>
            </header>
            <dl>
              {layer.tools.map(([name, detail]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{detail}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        ))}
      </div>
      <section className="about-principles">
        {[
          [
            Shield,
            "Your Words Are Yours",
            "Private reflections belong in your journal, not on public friend cards.",
          ],
          [
            Sparkles,
            "A Little Delight",
            "Warm colour, meaningful motion, and room for small victories.",
          ],
          [
            Smartphone,
            "Along for the Day",
            "A responsive web app with installation and mobile packaging support.",
          ],
        ].map(([Icon, title, text]) => (
          <div key={title}>
            <Icon size={21} />
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </section>
      <footer className="about-credits">
        <p>
          Interface patterns inspired by{" "}
          <a href="https://reactbits.dev" target="_blank" rel="noreferrer">
            React Bits
          </a>
          . Scripture previews provided through{" "}
          <a href="https://scripture.api.bible" target="_blank" rel="noreferrer">
            API.Bible
          </a>
          . Artwork, typography, and interactions brought together for Salt & Light.
        </p>
        <Link to="/settings#feedback">Leave a Note for the Makers ↗</Link>
      </footer>
    </div>
  );
}
function Sprig() {
  return (
    <svg viewBox="0 0 200 260" fill="none">
      <path d="M100 250C90 180 135 100 110 10" stroke="currentColor" />
      <path
        d="M103 200C45 185 34 145 32 120C80 130 109 154 103 200ZM110 145C160 122 174 96 173 64C125 80 104 109 110 145ZM115 77C75 55 70 33 76 10C107 25 120 46 115 77Z"
        fill="currentColor"
      />
    </svg>
  );
}
