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
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  imageSrc?: string;
}

const SLIDE_DURATION_MS = 6000;

const DEFAULT_SLIDES: HeroSlide[] = [
  {
    eyebrow: "Modern Fashion Store",
    title: "Quiet style,\nbuilt for daily wear.",
    description:
      "Timeless pieces. Effortless looks. Delivered Cash on Delivery nationwide.",
    primaryCta: { label: "Shop Collection", href: "/shop" },
    secondaryCta: { label: "New Arrivals", href: "/collection/new-arrivals" },
    imageSrc: "/images/Untitled Design2.png",
  },
  {
    eyebrow: "Summer Drop",
    title: "Breathable layers\nfor warm days.",
    description:
      "Lightweight linen blends and 220 GSM combed cotton cut for Dhaka weather.",
    primaryCta: { label: "Explore Summer", href: "/collection/summer-drop" },
    secondaryCta: { label: "Shop All", href: "/shop" },
    imageSrc: "/images/Untitled Design (1).png",
  },
  {
    eyebrow: "Best Sellers",
    title: "Everyday staples\nworth repeating.",
    description:
      "Most-loved tees, shirts, and minimalist kurtis with easy 7-day size exchange.",
    primaryCta: {
      label: "View Best Sellers",
      href: "/collection/best-sellers",
    },
    secondaryCta: { label: "Track Order", href: "/track-order" },
    imageSrc: "/images/Untitled Design1.png",
  },
];

export function HeroCarousel({
  slides = DEFAULT_SLIDES,
}: {
  slides?: HeroSlide[];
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
      className="relative overflow-hidden border-b border-border bg-[#F7F6F4]"
    >
      {/* Crossfading Background Layers with Subtle Ken Burns Zoom */}
      {slides.map((slide, i) => {
        const isActive = i === index;
        if (!slide.imageSrc) return null;

        return (
          <div
            key={slide.imageSrc}
            aria-hidden={!isActive}
            className={cn(
              "pointer-events-none absolute inset-0 transition-opacity duration-1000 ease-in-out",
              isActive ? "opacity-100" : "opacity-0",
            )}
          >
            <Image
              src={slide.imageSrc}
              alt={slide.title}
              fill
              priority={i === 0}
              sizes="100vw"
              className={cn(
                "object-cover object-center transition-transform duration-[6000ms] ease-out",
                isActive ? "scale-100" : "scale-105",
              )}
            />
          </div>
        );
      })}

      {/* Soft, Lighter White Scrim (keeps photography vivid) */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/70 via-white/25 to-transparent"
        aria-hidden="true"
      />

      <div className="relative mx-auto flex min-h-[calc(100svh-96px)] max-w-7xl flex-col justify-between px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {/* Soft Staggered Slide Copy */}
        <div key={index} className="my-auto max-w-xl">
          <div className="flex items-center gap-4 animate-in fade-in slide-in-from-bottom-2 duration-700 fill-mode-both">
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-espresso/75">
              {active.eyebrow}
            </span>
            <span className="h-px w-12 bg-espresso/25" />
          </div>

          <h1 className="mt-5 capitalize  whitespace-pre-line font-serif text-5xl font-semibold leading-[1.03] tracking-tight text-espresso animate-in fade-in slide-in-from-bottom-3 duration-700 delay-100 fill-mode-both sm:text-6xl lg:text-[68px]">
            {active.title}
          </h1>

          <p className="mt-5 max-w-md text-sm leading-relaxed text-espresso/75 animate-in fade-in slide-in-from-bottom-3 duration-700 delay-200 fill-mode-both sm:text-base">
            {active.description}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-700 delay-300 fill-mode-both">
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

        {/* Bottom Controls + Progress Bar */}
        <div className="mt-12 flex items-center gap-6">
          <div className="flex items-center gap-3 text-xs tabular-nums">
            <span className="font-semibold text-espresso">
              {String(index + 1).padStart(2, "0")}
            </span>

            <div className="relative h-px w-14 overflow-hidden bg-espresso/20">
              <div
                key={`${index}-${paused}`}
                className="h-full bg-espresso origin-left"
                style={{
                  animation: paused
                    ? "none"
                    : `hero-progress ${SLIDE_DURATION_MS}ms linear forwards`,
                }}
              />
            </div>

            <span className="text-espresso/60">
              {String(count).padStart(2, "0")}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous slide"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/60 text-espresso backdrop-blur-sm transition hover:bg-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next slide"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/60 text-espresso backdrop-blur-sm transition hover:bg-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Tiny inline keyframe for the progress bar */}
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
