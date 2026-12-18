'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Cpu,
  Cog,
  Gauge,
  Radio,
  ShieldCheck,
  Wrench,
  Zap,
  Package,
} from 'lucide-react';

export interface BankCardDetails {
  number: string;
  name: string;
  cvv: string;
  video?: string;
  image?: string;
  slug?: string;
  tagline?: string;
  count?: number;
  etaText?: string;
  specs?: string;
  iconKey?: string;
}

export interface BankCardCarouselProps {
  cards?: BankCardDetails[];
  className?: string;
  onSelectCard?: (card: BankCardDetails, index: number) => void;
  onActiveChange?: (card: BankCardDetails, index: number) => void;
  activeIndex?: number;
}

const DEFAULT_CARD_IMAGES = [
  '/images/categories/electrical.jpg',
  '/images/categories/fasteners.jpg',
  '/gear.png',
  '/images/categories/sensors-belts.jpg',
  '/images/categories/valves.jpg',
];

const DEFAULT_CARD_DETAILS: BankCardDetails[] = [
  {
    number: 'PR-CAT-04 · 240V–415V',
    name: 'ELECTRICAL PARTS',
    cvv: 'DIN/IEC',
    image: DEFAULT_CARD_IMAGES[0],
    slug: 'electrical-parts',
    tagline: 'Contactors, MCBs, SMPS & relays',
    iconKey: 'zap',
  },
  {
    number: 'PR-CAT-05 · M4–M24 SS304',
    name: 'SCREWS & NUTS',
    cvv: 'DIN-933',
    image: DEFAULT_CARD_IMAGES[1],
    slug: 'screws-and-nuts',
    tagline: 'Hex bolts, Allen screws & locknuts',
    iconKey: 'wrench',
  },
  {
    number: 'PR-CAT-00 · SKF / FAG / NTN',
    name: 'BEARINGS',
    cvv: 'ISO-15',
    image: DEFAULT_CARD_IMAGES[2],
    slug: 'bearings',
    tagline: 'Deep groove & pillow block units',
    iconKey: 'cog',
  },
  {
    number: 'PR-CAT-01 · 10–30V DC PNP',
    name: 'SENSORS & PLC',
    cvv: 'IP67',
    image: DEFAULT_CARD_IMAGES[3],
    slug: 'sensors',
    tagline: 'Inductive proximity & RTD probes',
    iconKey: 'radio',
  },
  {
    number: 'PR-CAT-03 · 1/4"-2" BSP',
    name: 'VALVES & FITTINGS',
    cvv: 'PN40',
    image: DEFAULT_CARD_IMAGES[4],
    slug: 'valves-and-pneumatics',
    tagline: 'Brass ball & pneumatic solenoids',
    iconKey: 'gauge',
  },
];

function CategoryGlyph({ iconKey }: { iconKey?: string }) {
  const cls = 'w-5 h-5 text-[#9cc29f]';
  switch (iconKey) {
    case 'zap':
      return <Zap className={cls} />;
    case 'wrench':
      return <Wrench className={cls} />;
    case 'cog':
      return <Cog className={cls} />;
    case 'radio':
      return <Radio className={cls} />;
    case 'gauge':
      return <Gauge className={cls} />;
    case 'shield':
      return <ShieldCheck className={cls} />;
    case 'cpu':
      return <Cpu className={cls} />;
    default:
      return <Package className={cls} />;
  }
}

export function Component({
  cards = DEFAULT_CARD_DETAILS,
  className = '',
  onSelectCard,
  onActiveChange,
  activeIndex,
}: BankCardCarouselProps) {
  const cardCount = cards.length;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardsRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frameId = useRef<number>(0);

  const progress = useRef<number>(activeIndex ?? 0);
  const targetProgress = useRef<number>(activeIndex ?? 0);
  const lastScrollTime = useRef<number>(0);
  const touchStartY = useRef<number | null>(null);
  const isTouching = useRef<boolean>(false);
  const lastReportedIdx = useRef<number>(activeIndex ?? 0);

  const mouse = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  const [metrics, setMetrics] = useState({
    cardW: 370,
    cardH: 232,
  });

  const [currentIdx, setCurrentIdx] = useState(activeIndex ?? 0);

  useEffect(() => {
    if (typeof activeIndex === 'number' && !Number.isNaN(activeIndex)) {
      const normalizedCur = ((Math.round(targetProgress.current) % cardCount) + cardCount) % cardCount;
      if (normalizedCur !== activeIndex) {
        let diff = activeIndex - normalizedCur;
        if (diff > cardCount / 2) diff -= cardCount;
        if (diff < -cardCount / 2) diff += cardCount;
        targetProgress.current = Math.round(targetProgress.current) + diff;
        lastScrollTime.current = performance.now();
      }
    }
  }, [activeIndex, cardCount]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const rx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const ry = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
      mouse.current.targetX = Math.max(-1, Math.min(1, rx));
      mouse.current.targetY = Math.max(-1, Math.min(1, ry));
    };

    const handleMouseLeave = () => {
      mouse.current.targetX = 0;
      mouse.current.targetY = 0;
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 32;
      else if (e.deltaMode === 2) delta *= window.innerHeight;
      if (Math.abs(delta) < 0.01 && Math.abs(e.deltaX) > 0.01) {
        delta = e.deltaX;
      }
      targetProgress.current -= delta * 0.002;
      lastScrollTime.current = performance.now();
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        isTouching.current = true;
        touchStartY.current = e.touches[0].clientY;
        lastScrollTime.current = performance.now();
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (touchStartY.current === null || e.touches.length === 0) return;
      e.preventDefault();
      const currentY = e.touches[0].clientY;
      const dy = currentY - touchStartY.current;
      touchStartY.current = currentY;
      targetProgress.current += dy * 0.0045;
      lastScrollTime.current = performance.now();
    };

    const handleTouchEnd = () => {
      isTouching.current = false;
      touchStartY.current = null;
      lastScrollTime.current = performance.now();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)
      ) {
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        targetProgress.current -= 1;
        lastScrollTime.current = performance.now();
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        targetProgress.current += 1;
        lastScrollTime.current = performance.now();
      }
    };

    el.addEventListener('mousemove', handleMouseMove);
    el.addEventListener('mouseleave', handleMouseLeave);
    el.addEventListener('wheel', handleWheel, { passive: false });
    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd);
    el.addEventListener('touchcancel', handleTouchEnd);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      el.removeEventListener('mousemove', handleMouseMove);
      el.removeEventListener('mouseleave', handleMouseLeave);
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      const w = containerRef.current?.clientWidth || window.innerWidth;
      const h = containerRef.current?.clientHeight || window.innerHeight;

      let cardW = Math.round(w * 0.24 + 150);
      const heightFactor = Math.min(1.0, Math.max(0.68, h / 650));
      cardW = Math.round(cardW * heightFactor);
      cardW = Math.min(390, Math.max(220, cardW));
      const cardH = Math.round(cardW / 1.5925);

      setMetrics({ cardW, cardH });
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const renderLoop = () => {
      const now = performance.now();
      if (!isTouching.current && now - lastScrollTime.current > 180) {
        const nearestCard = Math.round(targetProgress.current);
        targetProgress.current += (nearestCard - targetProgress.current) * 0.09;
      }

      progress.current += (targetProgress.current - progress.current) * 0.11;
      mouse.current.x += (mouse.current.targetX - mouse.current.x) * 0.08;
      mouse.current.y += (mouse.current.targetY - mouse.current.y) * 0.08;

      const normalized = ((Math.round(progress.current) % cardCount) + cardCount) % cardCount;
      if (normalized !== lastReportedIdx.current) {
        lastReportedIdx.current = normalized;
        setCurrentIdx(normalized);
        if (onActiveChange && cards[normalized]) {
          onActiveChange(cards[normalized], normalized);
        }
      }

      const cardEls = cardsRefs.current;
      const h = containerRef.current?.clientHeight || window.innerHeight;
      const { cardH } = metrics;
      const virtualActiveIndex = progress.current;

      for (let i = 0; i < cardCount; i++) {
        const card = cardEls[i];
        if (!card) continue;

        let offset = i - virtualActiveIndex;
        const halfCount = cardCount / 2;
        while (offset > halfCount) offset -= cardCount;
        while (offset < -halfCount) offset += cardCount;

        const absOffset = Math.abs(offset);
        const sign = Math.sign(offset);

        if (absOffset > 3.0) {
          card.style.visibility = 'hidden';
          continue;
        } else {
          card.style.visibility = 'visible';
        }

        const gap = 36;
        const peekAmount = -52;
        const D = 1350;

        let y = 0;
        let z = 0;
        let rot = 0;

        if (absOffset <= 1) {
          const t = absOffset;
          const easedT = t * t * (3 - 2 * t);
          const targetY = cardH + gap;
          y = -sign * (easedT * targetY);
          z = 400 + easedT * (220 - 400);
          rot = easedT * 132;
        } else if (absOffset <= 2) {
          const t = absOffset - 1;
          const easedT = t * t * (3 - 2 * t);
          const yStart = cardH + gap;
          const zStart = 220;
          const rotStart = 132;
          const zEnd = -60;
          const rotEnd = 175;
          const sEnd = D / (D - zEnd);
          const yEnd = (h / 2 - peekAmount) / sEnd - cardH / 2;
          const currentY = yStart + easedT * (yEnd - yStart);
          y = -sign * currentY;
          z = zStart + easedT * (zEnd - zStart);
          rot = rotStart + easedT * (rotEnd - rotStart);
        } else {
          const t = Math.min(absOffset - 2, 1);
          const easedT = t * t * (3 - 2 * t);
          const zStart = -60;
          const rotStart = 175;
          const zEnd3 = -250;
          const rotEnd3 = 195;
          const sEnd2 = D / (D - zStart);
          const yEnd2 = (h / 2 - peekAmount) / sEnd2 - cardH / 2;
          const sEnd3 = D / (D - zEnd3);
          const yEnd3 = (h / 2 + 100) / sEnd3 + cardH / 2;
          const currentY = yEnd2 + easedT * (yEnd3 - yEnd2);
          y = -sign * currentY;
          z = zStart + easedT * (zEnd3 - zStart);
          rot = rotStart + easedT * (rotEnd3 - rotStart);
        }

        const localCardRotation = -sign * rot;
        const centerFactor = Math.max(0, 1 - absOffset);
        const maxTiltY = 14;
        const maxTiltX = 11;

        const activeTiltX = -mouse.current.y * maxTiltX * centerFactor;
        const activeTiltY = mouse.current.x * maxTiltY * centerFactor;

        const totalRotX = localCardRotation + activeTiltX;
        const totalRotY = activeTiltY;

        card.style.zIndex = Math.round(z).toString();
        card.style.opacity = '1';
        card.style.transform = `translateY(${y.toFixed(2)}px) translateZ(${z.toFixed(2)}px) rotateX(${totalRotX.toFixed(2)}deg) rotateY(${totalRotY.toFixed(2)}deg) rotateZ(-2.5deg)`;
      }
    };

    const tick = () => {
      renderLoop();
      frameId.current = requestAnimationFrame(tick);
    };

    frameId.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId.current);
  }, [metrics, cardCount, cards, onActiveChange]);

  const stepCard = (dir: number) => {
    targetProgress.current = Math.round(targetProgress.current) + dir;
    lastScrollTime.current = performance.now();
  };

  const handleCardClick = (details: BankCardDetails, idx: number) => {
    const normalizedCur = ((Math.round(targetProgress.current) % cardCount) + cardCount) % cardCount;
    if (normalizedCur === idx) {
      onSelectCard?.(details, idx);
    } else {
      let diff = idx - normalizedCur;
      if (diff > cardCount / 2) diff -= cardCount;
      if (diff < -cardCount / 2) diff += cardCount;
      targetProgress.current = Math.round(targetProgress.current) + diff;
      lastScrollTime.current = performance.now();
    }
  };

  const thicknessLayers = [-1.47, -0.73, 0, 0.73, 1.47];

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full flex items-center justify-center overflow-hidden select-none ${className}`}
    >
      {/* Up/Down Wheel Controls */}
      <div className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={() => stepCard(-1)}
          aria-label="Previous category"
          className="h-9 w-9 rounded-full border border-border bg-card/85 backdrop-blur-md text-foreground flex items-center justify-center shadow-sm hover:border-primary hover:text-primary transition"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
        <div className="flex flex-col gap-1.5 py-1">
          {cards.map((c, idx) => (
            <button
              key={c.slug ?? idx}
              type="button"
              onClick={() => handleCardClick(c, idx)}
              aria-label={`Select ${c.name}`}
              className={`w-2 rounded-full transition-all ${
                currentIdx === idx
                  ? 'h-5 bg-primary'
                  : 'h-2 bg-foreground/25 hover:bg-primary/60'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => stepCard(1)}
          aria-label="Next category"
          className="h-9 w-9 rounded-full border border-border bg-card/85 backdrop-blur-md text-foreground flex items-center justify-center shadow-sm hover:border-primary hover:text-primary transition"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      <div
        className="relative w-full h-full flex items-center justify-center pointer-events-none"
        style={{ perspective: '1350px' }}
      >
        <div
          className="absolute"
          style={{
            width: `${metrics.cardW}px`,
            height: `${metrics.cardH}px`,
            transformStyle: 'preserve-3d',
          }}
        >
          {cards.map((details, i) => (
            <div
              key={details.slug ?? i}
              ref={(el) => {
                cardsRefs.current[i] = el;
              }}
              className="absolute inset-0"
              style={{
                width: `${metrics.cardW}px`,
                height: `${metrics.cardH}px`,
                transformStyle: 'preserve-3d',
                backfaceVisibility: 'visible',
              }}
            >
              {thicknessLayers.map((zOffset, layerIdx) => {
                const isFrontFace = layerIdx === thicknessLayers.length - 1;
                const isBackFace = layerIdx === 0;
                const imageSrc = details.image ?? DEFAULT_CARD_IMAGES[i % DEFAULT_CARD_IMAGES.length];

                if (!isFrontFace && !isBackFace) {
                  return (
                    <div
                      key={layerIdx}
                      className="absolute inset-0 rounded-[18px] border border-[#6a7e6e]/60 pointer-events-none overflow-hidden"
                      style={{
                        backgroundColor: '#3a4b3d',
                        transform: `translateZ(${zOffset}px)`,
                      }}
                    />
                  );
                }

                if (isFrontFace) {
                  return (
                    <div
                      key={layerIdx}
                      role="button"
                      tabIndex={currentIdx === i ? 0 : -1}
                      onClick={() => handleCardClick(details, i)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleCardClick(details, i);
                        }
                      }}
                      className="group absolute inset-0 rounded-[18px] border border-white/20 pointer-events-auto cursor-pointer overflow-hidden focus:outline-none focus:ring-2 focus:ring-[#7ca881]"
                      style={{
                        backgroundColor: '#131b15',
                        transform: `translateZ(${zOffset}px)`,
                        backfaceVisibility: 'hidden',
                        boxShadow:
                          'inset 0 1px 1px rgba(255,255,255,0.22), 0 24px 48px rgba(10,18,12,0.42)',
                      }}
                    >
                      <img
                        src={imageSrc}
                        alt={details.name}
                        className="absolute inset-0 w-full h-full object-cover rounded-[18px] opacity-80 transition-transform duration-500 group-hover:scale-105"
                      />

                      <div className="absolute inset-0 bg-gradient-to-t from-[#0c130e]/95 via-[#0f1711]/45 to-[#0f1711]/30" />

                      <div className="relative p-4 sm:p-5 text-white h-full w-full font-sans z-10 flex flex-col justify-between">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 rounded-lg bg-black/45 border border-white/15 px-2.5 py-1.5 backdrop-blur-md">
                            <CategoryGlyph iconKey={details.iconKey} />
                            <span className="font-mono text-[10px] tracking-wider text-zinc-200 uppercase">
                              {details.cvv}
                            </span>
                          </div>
                          {details.count != null && (
                            <span className="font-mono text-[11px] rounded-full bg-black/45 border border-white/15 px-2.5 py-1 backdrop-blur-md text-[#b7d8ba]">
                              {details.count} parts
                            </span>
                          )}
                        </div>

                        <div className="flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                              {details.name}
                            </h3>
                            {details.etaText && (
                              <p className="font-mono text-[11px] text-[#9cc29f] mt-0.5">
                                {details.etaText}
                              </p>
                            )}
                          </div>

                          <div className="shrink-0 h-9 w-9 rounded-full bg-[#4f7754] text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                            <ArrowUpRight className="w-4 h-4" />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                if (isBackFace) {
                  return (
                    <div
                      key={layerIdx}
                      className="absolute inset-0 rounded-[18px] border border-white/15 pointer-events-none overflow-hidden"
                      style={{
                        backgroundColor: '#131c15',
                        transform: `translateZ(${zOffset}px) rotateX(180deg)`,
                        backfaceVisibility: 'hidden',
                        boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.15)',
                      }}
                    >
                      <div
                        className="absolute inset-0 pointer-events-none opacity-40"
                        style={{ filter: 'blur(16px)', transform: 'scale(1.15)' }}
                      >
                        <img
                          src={imageSrc}
                          alt=""
                          className="absolute inset-0 w-full h-full object-cover"
                        />
                      </div>

                      <div className="absolute left-0 right-0 top-4 sm:top-5 h-7 sm:h-8 bg-black/75 backdrop-blur-md z-10 border-y border-white/10 flex items-center px-5">
                        <span className="font-mono text-[9px] tracking-[0.22em] text-[#9cc29f] uppercase">
                          PARTRELAY NAGPUR
                        </span>
                      </div>

                      <div className="absolute left-4 sm:left-6 right-4 sm:right-6 bottom-4 sm:bottom-5 z-20 flex flex-col gap-1 text-left font-mono">
                        <div className="text-[11px] sm:text-[12px] font-medium tracking-[0.12em] text-white select-none">
                          {details.number}
                        </div>
                        <div className="text-[9px] sm:text-[10px] font-medium text-white/75 tracking-wide flex items-center gap-2 select-none">
                          <span className="uppercase">{details.name}</span>
                          <span className="text-white/40">•</span>
                          <span>{details.cvv}</span>
                        </div>
                      </div>
                    </div>
                  );
                }

                return null;
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export const CardCarousel3D = Component;
export default Component;
