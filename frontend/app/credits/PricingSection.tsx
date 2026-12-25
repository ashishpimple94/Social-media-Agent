"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { Check } from "../../components/Icons";
import styles from "./credits.module.css";

export type Pack = { credits: number; rupees: number };
export const imageCount = (credits: number) => Math.max(0, Math.floor(credits / 10));
export const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);

/** One-shot reveal, with a visible fallback and reduced-motion support. */
export function FadeUp({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        node.dataset.reveal = "visible";
        observer.disconnect();
      }
    }, { threshold: 0.3 });
    node.dataset.reveal = "waiting";
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={`${styles.fadeUp} ${className}`} style={{ transitionDelay: `${delay}s` }}>{children}</div>;
}

function setSpotlight(event: PointerEvent<HTMLLabelElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--spot-x", `${event.clientX - box.left}px`);
  event.currentTarget.style.setProperty("--spot-y", `${event.clientY - box.top}px`);
}

function clearSpotlight(event: PointerEvent<HTMLLabelElement>) {
  event.currentTarget.style.removeProperty("--spot-x");
  event.currentTarget.style.removeProperty("--spot-y");
}

function Feature({ children }: { children: ReactNode }) {
  return <span role="listitem"><span className={styles.featureIcon}><Check size={12} /></span>{children}</span>;
}

type PricingSectionProps = {
  packs: Record<string, Pack>;
  selected: string;
  onSelect: (pack: string) => void;
  busy: boolean;
};

export function PricingSection({ packs, selected, onSelect, busy }: PricingSectionProps) {
  const cardList = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    const root = cardList.current;
    if (!root || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = root.querySelectorAll<HTMLElement>("[data-pricing-card]");
    const observer = new IntersectionObserver((visible) => {
      for (const entry of visible) {
        if (!entry.isIntersecting) continue;
        (entry.target as HTMLElement).dataset.reveal = "visible";
        observer.unobserve(entry.target);
      }
    }, { threshold: .3 });
    cards.forEach(card => { card.dataset.reveal = "waiting"; observer.observe(card); });
    return () => observer.disconnect();
  }, [packs]);
  const entries = Object.entries(packs);
  const rate = (pack: Pack) => imageCount(pack.credits) > 0 ? pack.rupees / imageCount(pack.credits) : Infinity;
  const baseRate = packs.starter ? rate(packs.starter) : Infinity;
  const best = entries.reduce<[string, Pack] | undefined>((current, item) =>
    !current || rate(item[1]) < rate(current[1]) ? item : current, undefined);
  const featured = best && Number.isFinite(rate(best[1])) && entries.some(([, item]) => rate(item) > rate(best[1])) ? best[0] : undefined;

  return <section id="pricing" className={styles.purchase} aria-labelledby="pack-heading">
    <div className={styles.pricingHeader}>
      <div>
        <FadeUp><span className={styles.eyebrow}><span /> Pricing</span></FadeUp>
        <FadeUp delay={0.1}><h2 id="pack-heading">Clear pricing plans<br className={styles.headingBreak} /> that scale with you.</h2></FadeUp>
      </div>
      <FadeUp delay={0.2} className={styles.pricingDescription}>
        <p>One-time credit top-ups. Choose the pack that fits your next campaign.</p>
      </FadeUp>
    </div>
    <fieldset ref={cardList} className={styles.packs} aria-labelledby="pack-heading">
      {entries.map(([name, item]) => {
        const perImage = rate(item);
        const savings = Number.isFinite(baseRate) && baseRate > 0 && Number.isFinite(perImage) ? Math.max(0, Math.round((1 - perImage / baseRate) * 100)) : 0;
        const isFeatured = name === featured;
        const isSelected = name === selected;
        return <label key={name} data-pricing-card className={`${styles.spotlight} ${isSelected ? styles.selected : ""} ${isFeatured ? styles.featured : ""}`}
          onPointerMove={setSpotlight} onPointerLeave={clearSpotlight}>
          <input className={styles.radio} type="radio" name="pack" value={name} aria-label={`${name}, ${money(item.rupees)}, ${item.credits} credits`} checked={isSelected} disabled={busy} onChange={() => onSelect(name)} />
          <span className={styles.pack}>
            {isFeatured && <span className={styles.bestBadge}>Best Value</span>}
            <span className={styles.packTop}><span className={styles.packName}>{name}</span><span className={styles.check} aria-hidden="true">{isSelected && <Check size={12} />}</span></span>
            <span className={styles.rule} />
            <span className={styles.priceBlock}><strong className={styles.price}>{money(item.rupees)}</strong></span>
            <span className={styles.packDescription}>{Number.isFinite(perImage) ? `₹${perImage.toFixed(2)} per image` : "Credit top-up"}{savings > 0 && <span className={styles.savings}>{savings}% less per image vs. Starter</span>}</span>
            <span className={styles.selectText}><span className={styles.animatedText}><span>{isSelected ? "Selected" : "Select pack"}</span><span aria-hidden="true">{isSelected ? "Selected" : "Select pack"}</span></span>{isSelected ? <Check size={14} /> : <span aria-hidden="true">↗</span>}</span>
            <span role="list" className={styles.features}>
              <Feature>{item.credits.toLocaleString("en-IN")} image credits</Feature>
              <Feature>Up to {imageCount(item.credits).toLocaleString("en-IN")} images</Feature>
              <Feature>One-time top-up</Feature>
            </span>
          </span>
        </label>;
      })}
      {!entries.length && <p className={styles.empty}>Credit packs are currently unavailable.</p>}
    </fieldset>
  </section>;
}
