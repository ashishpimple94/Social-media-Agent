"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import { ZorvynMarkSVG } from "./BrandLogo";
import { FacebookIcon, InstagramIcon, LinkedInIcon } from "./SocialIcons";
import { ArrowRight, Calendar, Check, LayoutDashboard, Tag, Wand2 } from "./Icons";

const SECTIONS = [
  { href: "#workflow", label: "How it works" },
  { href: "#workspace", label: "Workspace" },
  { href: "#publishing", label: "Publishing" },
  { href: "#faq", label: "FAQ" },
];

const WORKFLOW = [
  { title: "Set up your Brand Kit", description: "Save your tone, visual direction, and approved product facts.", Icon: Tag },
  { title: "Pick a post idea", description: "Start from a curated topic or an idea from your Product FAQ.", Icon: LayoutDashboard },
  { title: "Generate and review", description: "Create a visual and caption. Review your sources and edit the draft.", Icon: Wand2 },
  { title: "Approve and schedule", description: "Choose your connected accounts and publish time.", Icon: Calendar },
];

const SCREENS = [
  {
    id: "studio",
    label: "Draft review",
    title: "Review the post before it goes out",
    description: "Choose a generated visual, edit the caption and hashtags, and review the brand sources used in your draft. Then pick the accounts and publish time.",
    src: "/product/draft-review.webp",
    width: 580,
    height: 886,
    alt: "Creative Studio draft review with an image, caption, brand sources and publishing controls",
    tab: "create",
  },
  {
    id: "overview",
    label: "Post ideas",
    title: "Start with an idea",
    description: "Browse curated prompts by category or platform. Add a Product FAQ to see post ideas based on your own customer questions and product facts.",
    src: "/product/social-workspace.webp",
    width: 1180,
    height: 827,
    alt: "Social workspace showing brand-specific post ideas, platform filters, and recent drafts",
    tab: "dashboard",
  },
  {
    id: "brand",
    label: "Brand Kit",
    title: "Give drafts the facts you approve",
    description: "Add a Brand guide for tone, visuals, and hashtags. Save approved facts in a Product FAQ so matching details can appear in future captions.",
    src: "/product/brand-knowledge.webp",
    width: 840,
    height: 575,
    alt: "Brand knowledge editor with separate fields for the brand guide and product FAQ",
    tab: "brandkit",
  },
  {
    id: "scheduler",
    label: "Scheduler",
    title: "See what is scheduled and what published",
    description: "Review upcoming posts, check publishing results, or schedule a draft for a connected account.",
    src: "/product/post-scheduler.webp",
    width: 1060,
    height: 546,
    alt: "Post scheduler showing scheduled and published totals and a sample publishing queue",
    tab: "schedule",
  },
];

const FAQ = [
  {
    question: "Do I need to write a prompt?",
    answer: "You can choose a ready-to-use idea from the dashboard or browse the Creative Studio categories. The app fills in the prompt and selects a suggested platform. You can edit the prompt before generating.",
  },
  {
    question: "How does the app use my brand knowledge?",
    answer: "It uses your Brand guide for direction and retrieves relevant facts from your Product FAQ when drafting a caption. The draft review shows the sources used.",
  },
  {
    question: "Does generating a draft publish it?",
    answer: "Generated posts stay as drafts until you approve them. You can choose a future time or explicitly publish now from the review panel.",
  },
  {
    question: "Which platforms can I publish to?",
    answer: "LinkedIn, Instagram, and Facebook. Connect an account with valid publishing access and select it when you approve your post.",
  },
  {
    question: "Will a scheduled post publish when my browser is closed?",
    answer: "Yes. The background publishing service handles approved posts at their scheduled time. The Scheduler shows the outcome.",
  },
];

function LandingLogo() {
  return (
    <Link href="#top" className="logo product-logo" aria-label="Zorvyn AI home">
      <ZorvynMarkSVG size={32} />
      <span>Zorvyn</span><small>AI</small>
    </Link>
  );
}

export function LandingPage() {
  const { isAuthenticated, logout } = useAuth();
  const [screenId, setScreenId] = useState("studio");
  const [menuOpen, setMenuOpen] = useState(false);
  const screen = SCREENS.find(({ id }) => id === screenId) ?? SCREENS[0];
  const workspaceLink = isAuthenticated ? "/dashboard" : "/signup";

  return (
    <div className="landing-body product-landing" id="top" data-theme="light">
      <header className="product-nav">
        <div className="wrap">
          <nav aria-label="Main navigation">
            <LandingLogo />
            <div className="product-nav-links">
              {SECTIONS.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}
            </div>
            <div className="product-nav-actions">
              {isAuthenticated ? (
                <button type="button" className="product-signout" onClick={() => void logout()}>Sign out</button>
              ) : <Link className="product-signin" href="/login">Sign in</Link>}
              <Link className="product-button primary" href={workspaceLink}>{isAuthenticated ? "Open dashboard" : "Create account"}</Link>
              <button type="button" className="product-menu-toggle" aria-expanded={menuOpen} aria-controls="product-mobile-navigation" onClick={() => setMenuOpen((open) => !open)}>
                {menuOpen ? "Close" : "Menu"}
              </button>
            </div>
          </nav>
          {menuOpen && (
            <nav id="product-mobile-navigation" className="product-mobile-nav" aria-label="Mobile navigation">
              {SECTIONS.map(({ href, label }) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
              {isAuthenticated ? <button type="button" className="product-signout" onClick={() => { setMenuOpen(false); void logout(); }}>Sign out</button>
                : <Link href="/login">Sign in</Link>}
            </nav>
          )}
        </div>
      </header>

      <main>
        <section className="product-hero">
          <div className="wrap product-hero-grid">
            <div className="product-hero-copy">
              <h1>Create and schedule posts for your brand</h1>
              <p>Pick a post idea, generate a visual and caption, then review what goes out before it’s scheduled.</p>
              <div className="product-actions">
                <Link className="product-button primary" href={workspaceLink}>{isAuthenticated ? "Open dashboard" : "Create account"} <ArrowRight size={17} /></Link>
                <a className="product-button secondary" href="#workflow">See how it works</a>
              </div>
            </div>
            <figure className="product-screen product-hero-screen">
              <Image src="/product/social-workspace.webp" alt="Zorvyn AI dashboard showing post ideas, recent drafts, and workspace tools" width={1180} height={827} priority unoptimized />
              <figcaption>
                <span>Social workspace with sample brand data</span>
                <a href="/product/social-workspace.webp" target="_blank" rel="noreferrer">View full size</a>
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="product-section" id="workflow">
          <div className="wrap">
            <h2>From post idea to publish</h2>
            <ol className="product-steps">
              {WORKFLOW.map(({ title, description, Icon }) => (
                <li key={title}>
                  <Icon size={22} aria-hidden="true" />
                  <h3>{title}</h3>
                  <p>{description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="product-section product-tinted" id="workspace">
          <div className="wrap">
            <h2>Explore the workspace</h2>
            <div className="product-screen-selector" role="group" aria-label="Product screen">
              {SCREENS.map(({ id, label }) => <button key={id} type="button" aria-pressed={screenId === id} onClick={() => setScreenId(id)}>{label}</button>)}
            </div>
            <div className="product-feature" aria-live="polite">
              <div className="product-feature-copy">
                <h3>{screen.title}</h3>
                <p>{screen.description}</p>
                <Link className="product-text-link" href={isAuthenticated ? `/dashboard?tab=${screen.tab}` : "/signup"}>
                  {isAuthenticated ? `Open ${screen.label.toLowerCase()}` : "Create an account"} <ArrowRight size={16} />
                </Link>
              </div>
              <figure className={`product-screen product-feature-screen ${screen.id === "studio" ? "product-screen-narrow" : ""}`}>
                <Image key={screen.id} src={screen.src} alt={screen.alt} width={screen.width} height={screen.height} unoptimized />
                <figcaption>
                  <span>{screen.label} with sample data</span>
                  <a href={screen.src} target="_blank" rel="noreferrer">View full size</a>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section className="product-section" id="publishing">
          <div className="wrap product-publishing">
            <div>
              <h2>Publish to connected accounts</h2>
              <p>Choose your destinations when you approve the draft. The scheduler sends approved posts at the selected time and shows their status.</p>
            </div>
            <ul className="product-channels">
              <li><LinkedInIcon size={21} /> LinkedIn <Check size={15} aria-hidden="true" /></li>
              <li><InstagramIcon size={21} /> Instagram <Check size={15} aria-hidden="true" /></li>
              <li><FacebookIcon size={21} /> Facebook <Check size={15} aria-hidden="true" /></li>
            </ul>
          </div>
        </section>

        <section className="product-section product-tinted" id="faq">
          <div className="wrap product-faq">
            <h2>Frequently asked questions</h2>
            <div>
              {FAQ.map(({ question, answer }) => (
                <details key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="product-section">
          <div className="wrap">
            <div className="product-final">
              <h2>Build your first post draft</h2>
              <Link className="product-button primary" href={workspaceLink}>
                {isAuthenticated ? "Open dashboard" : "Create account"} <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="product-footer">
        <div className="wrap">
          <LandingLogo />
          <nav aria-label="Footer navigation">
            <a href="#workflow">Workflow</a>
            <a href="#workspace">Workspace</a>
            <a href="#faq">FAQ</a>
            <Link href={isAuthenticated ? "/dashboard" : "/login"}>{isAuthenticated ? "Dashboard" : "Sign in"}</Link>
            <a href="mailto:hello@metrova.com">Contact</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
