"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface HeroSlide {
  eyebrow: string;
  title: string;
  description: string;
  outfitName: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  modelSrc: string;
}

const SLIDE_DURATION_MS = 5500;
const STATIC_BG_SRC = "/images/Background.png";

const DEFAULT_SLIDES: HeroSlide[] = [
  {
    eyebrow: "Modern Fashion Store",
    title: "Quiet style,\nbuilt for daily wear.",
    description:
      "Timeless pieces. Effortless looks. Delivered Cash on Delivery nationwide.",
    outfitName: "Relaxed Knit Pullover",
    primaryCta: { label: "Shop Collection", href: "/shop" },
    secondaryCta: { label: "New Arrivals", href: "/collection/new-arrivals" },
    modelSrc: "/images/Chic Fashion Portrait with Sunglasses and Bag.png",
  },
  {
    eyebrow: "Summer Drop",
    title: "Breathable layers\nfor warm days.",
    description:
      "Lightweight linen blends and 220 GSM combed cotton cut for Dhaka weather.",
    outfitName: "Olive Linen Overshirt",
    primaryCta: { label: "Explore Summer", href: "/collection/summer-drop" },
    secondaryCta: { label: "Shop All", href: "/shop" },
    modelSrc: "/images/2.png",
  },
  {
    eyebrow: "Best Sellers",
    title: "Everyday staples\nworth repeating.",
    description:
      "Most-loved tees, shirts, and minimalist kurtis with easy 7-day size exchange.",
    outfitName: "Tailored Black Blazer",
    primaryCta: {
      label: "View Best Sellers",
      href: "/collection/best-sellers",
    },
    secondaryCta: { label: "Track Order", href: "/track-order" },
    modelSrc: "/images/3.png",
  },
];

export function HeroCarousel1({
  slides = DEFAULT_SLIDES,
  backgroundSrc = STATIC_BG_SRC,
}: {
  slides?: HeroSlide[];
  backgroundSrc?: string;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = slides.length;
  const active = slides[index] ?? slides[0];

  useEffect(() => {
    if (paused || count <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, SLIDE_DURATION_MS);
    return () => clearInterval(timer);
  }, [paused, count, index]);

  function prev() {
    setIndex((i) => (i - 1 + count) % count);
  }

  function next() {
    setIndex((i) => (i + 1) % count);
  }

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden border-b border-border bg-white"
    >
      {/* LOCKED STATIC BACKGROUND */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
      >
        <Image
          src={backgroundSrc}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>

      {/* MOBILE: text top, model bottom | DESKTOP: text left, model right */}
      <div className="relative z-10 mx-auto flex min-h-[calc(100svh-96px)] max-w-7xl flex-col justify-between lg:flex-row lg:items-stretch lg:px-8">
        {/* TEXT & CONTROLS (top on mobile, left on desktop) */}
        <div className="relative z-20 flex flex-col justify-between px-4 pt-10 pb-4 sm:px-6 sm:pt-12 lg:w-[48%] lg:px-0 lg:py-16">
          <div key={index} className="max-w-xl lg:my-auto">
            <div className="flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2 duration-700 fill-mode-both">
              <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-espresso/75">
                {active.eyebrow}
              </span>
              <span className="h-px w-10 bg-espresso/25" />
            </div>

            <h1 className="mt-4 capitalize whitespace-pre-line font-serif text-4xl font-semibold leading-[1.03] tracking-tight text-espresso animate-in fade-in slide-in-from-bottom-3 duration-700 delay-75 fill-mode-both sm:text-5xl lg:mt-5 lg:text-[66px]">
              {active.title}
            </h1>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-espresso/70 animate-in fade-in slide-in-from-bottom-3 duration-700 delay-150 fill-mode-both sm:text-base">
              {active.description}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-700 delay-200 fill-mode-both">
              <Link
                href={active.primaryCta.href}
                className="inline-flex items-center gap-2 rounded-lg bg-espresso px-6 py-3 text-sm font-medium text-white transition hover:bg-espresso-soft"
              >
                {active.primaryCta.label}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={active.secondaryCta.href}
                className="inline-flex items-center rounded-lg border border-espresso/20 bg-white/85 px-6 py-3 text-sm font-medium text-espresso backdrop-blur-sm transition hover:border-espresso hover:bg-white"
              >
                {active.secondaryCta.label}
              </Link>
            </div>
          </div>

          {/* Counter + Progress Line + Arrows */}
          <div className="mt-8 flex items-center gap-5 lg:mt-12">
            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="font-semibold text-espresso">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="relative h-px w-14 overflow-hidden bg-espresso/20">
                <div
                  key={`${index}-${paused}`}
                  className="h-full origin-left bg-espresso"
                  style={{
                    animation: paused
                      ? "none"
                      : `hero-progress ${SLIDE_DURATION_MS}ms linear forwards`,
                  }}
                />
              </div>
              <span className="text-taupe">
                {String(count).padStart(2, "0")}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={prev}
                aria-label="Previous slide"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-espresso/10 bg-white/80 text-espresso backdrop-blur-sm transition hover:border-espresso/30 hover:bg-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next slide"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-espresso/10 bg-white/80 text-espresso backdrop-blur-sm transition hover:border-espresso/30 hover:bg-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* MODEL STAGE (bottom on mobile, right on desktop — only model animates) */}
        <div className="relative h-[380px] w-full sm:h-[460px] lg:h-auto lg:w-[54%]">
          {slides.map((slide, i) => {
            const isActive = i === index;
            return (
              <div
                key={slide.modelSrc}
                aria-hidden={!isActive}
                className={cn(
                  "pointer-events-none absolute inset-x-0 bottom-0 top-2 flex items-end justify-center transition-all duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] lg:top-6 lg:justify-end",
                  isActive
                    ? "translate-y-0 scale-100 opacity-100 lg:translate-x-0"
                    : "translate-y-4 scale-[0.98] opacity-0 lg:translate-y-0 lg:translate-x-7",
                )}
              >
                <div className="relative h-full w-full max-w-[460px] lg:max-w-none">
                  <Image
                    src={slide.modelSrc}
                    alt={slide.outfitName}
                    fill
                    priority={i === 0}
                    sizes="(max-width: 1024px) 95vw, 55vw"
                    className="object-contain object-bottom"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style jsx>{`
        @keyframes hero-progress {
          from {
            transform: scaleX(0);
          }
          to {
            transform: scaleX(1);
          }
        }
      `}</style>
    </section>
  );
}
