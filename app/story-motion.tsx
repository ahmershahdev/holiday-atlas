"use client";

import { useEffect } from "react";

export default function StoryMotion() {
  useEffect(() => {
    const section = document.querySelector(".calendar-story");
    if (!section || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let disposed = false;
    let revert: (() => void) | undefined;
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      try {
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")]);
        if (disposed) return;
        gsap.registerPlugin(ScrollTrigger);
        const context = gsap.context(() => {
          for (const rule of section.querySelectorAll(".story-rule")) {
            gsap.fromTo(rule, { scaleX: 0 }, {
              scaleX: 1,
              ease: "none",
              scrollTrigger: { trigger: rule, start: "top 97%", end: "top 65%", scrub: true },
            });
          }
        }, section);
        revert = () => context.revert();
      } catch {
        return;
      }
    }, { rootMargin: "180px 0px" });
    observer.observe(section);
    return () => {
      disposed = true;
      observer.disconnect();
      revert?.();
    };
  }, []);
  return null;
}
