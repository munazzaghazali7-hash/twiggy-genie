'use client';

import { useEffect } from 'react';

export function RevealObserver() {
  useEffect(() => {
    const targets = document.querySelectorAll<HTMLElement>('[data-reveal]');
    targets.forEach(target => { target.dataset.observe = 'true'; });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      targets.forEach(target => target.dataset.revealed = 'true');
      return;
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        (entry.target as HTMLElement).dataset.revealed = 'true';
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.16 });
    targets.forEach(target => observer.observe(target));
    return () => observer.disconnect();
  }, []);
  return null;
}

export function TypedDemo() {
  useEffect(() => {
    const node = document.querySelector<HTMLElement>('[data-typed-demo]');
    if (!node) return;
    const phrase = 'Something spicy under ₹350, no peanuts';
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      node.textContent = phrase;
      return;
    }
    let index = 0;
    let deleting = false;
    let paused = false;
    const timer = window.setInterval(() => {
      if (paused) return;
      index += deleting ? -1 : 1;
      node.textContent = phrase.slice(0, index);
      if (index >= phrase.length) {
        deleting = true;
        paused = true;
        window.setTimeout(() => { paused = false; }, 1300);
      } else if (index <= 0) {
        deleting = false;
      }
    }, 72);
    return () => window.clearInterval(timer);
  }, []);
  return <span data-typed-demo>Something spicy under ₹350, no peanuts</span>;
}

export function CountUp({ value }: { value: number }) {
  useEffect(() => {
    const node = document.querySelector<HTMLElement>('[data-total-counter]');
    if (!node) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      node.textContent = `₹${value}`;
      return;
    }
    const start = Number(node.dataset.value ?? value);
    const began = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - began) / 260);
      const current = Math.round(start + (value - start) * progress);
      node.textContent = `₹${current}`;
      if (progress < 1) frame = requestAnimationFrame(tick);
      else node.dataset.value = String(value);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span className="t-short-copy" data-total-counter data-value={value}>₹{value}</span>;
}
