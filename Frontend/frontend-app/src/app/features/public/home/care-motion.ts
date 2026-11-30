import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

function mountJourney(story: HTMLElement, pinned: boolean): () => void {
  const stage = story.querySelector<HTMLElement>('.stage')!;
  const viewport = story.querySelector<HTMLElement>('.story-viewport')!;
  const track = story.querySelector<HTMLElement>('.story-track')!;
  const scenes = Array.from(track.querySelectorAll<HTMLElement>('.scene'));
  const buttons = Array.from(story.querySelectorAll<HTMLButtonElement>('.timeline button'));
  const clips = scenes.map(scene => scene.querySelector<HTMLImageElement>('.scene-clip')!);
  const listeners = new AbortController();
  const mode = pinned ? 'horizontal' : 'swipe';
  story.classList.add(mode);
  let active = -1;
  let visible = false;

  function playCurrent() {
    if (!visible || active < 0) return;
    const clip = clips[active];
    if (!clip.hasAttribute('src')) clip.src = clip.dataset['src']!;
  }

  function select(index: number) {
    if (active === index) return;
    active = index;
    scenes.forEach((scene, i) => {
      scene.inert = i !== index;
      if (i === index) buttons[i].setAttribute('aria-current', 'step');
      else buttons[i].removeAttribute('aria-current');
    });
    playCurrent();
  }

  for (const clip of clips) {
    clip.addEventListener('load', () => { clip.hidden = false; }, { signal: listeners.signal });
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    playCurrent();
  }, { threshold: .2 });
  observer.observe(viewport);
  select(0);

  let pin: ScrollTrigger | undefined;
  if (pinned) {
    const tween = gsap.to(track, {
      x: () => -(track.scrollWidth - viewport.clientWidth),
      ease: 'none',
      onUpdate: function (this: gsap.core.Tween) { select(Math.round(this.progress() * (scenes.length - 1))); },
      scrollTrigger: {
        trigger: stage, start: 'top 64px', end: () => '+=' + innerHeight * 2,
        pin: stage, scrub: .2, invalidateOnRefresh: true
      }
    });
    pin = tween.scrollTrigger;
  } else {
    const sync = () => {
      const x = viewport.scrollLeft;
      const nearest = scenes.reduce((best, scene) =>
        Math.abs(scene.offsetLeft - x) < Math.abs(best.offsetLeft - x) ? scene : best);
      select(scenes.indexOf(nearest));
    };
    viewport.addEventListener('scroll', sync, { passive: true, signal: listeners.signal });
    sync();
  }
  buttons.forEach((button, i) => {
    button.addEventListener('click', () => {
      if (pin) {
        const top = pin.start + (pin.end - pin.start) * i / (scenes.length - 1);
        window.scrollTo({ top, behavior: 'smooth' });
      } else {
        viewport.scrollTo({ left: scenes[i].offsetLeft, behavior: 'smooth' });
      }
    }, { signal: listeners.signal });
  });

  return () => {
    observer.disconnect();
    listeners.abort();
    story.classList.remove(mode);
    viewport.scrollLeft = 0;
    scenes.forEach((scene, i) => {
      scene.inert = false;
      buttons[i].removeAttribute('aria-current');
      clips[i].hidden = true;
      clips[i].removeAttribute('src');
    });
  };
}

export function mountCareMotion(root: HTMLElement): () => void {
  gsap.registerPlugin(ScrollTrigger);
  const get = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const hero = get('.hero');
  const art = get<HTMLImageElement>('.hero-art');
  const story = get('.journey');
  const nav = document.querySelector<HTMLElement>('app-navbar');
  let disposed = false;
  let entered = false;
  const media = gsap.matchMedia();
  const context = gsap.context(() => {
    ScrollTrigger.create({ trigger: hero, start: 'bottom top', end: 'max', onToggle: t => nav?.classList.toggle('past-home-hero', t.isActive) });
    media.add({ motion: '(prefers-reduced-motion: no-preference)', pinned: '(min-width: 768px) and (min-height: 550px)' }, match => {
      if (!match.conditions?.['motion']) return;
      const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
      if (device.connection?.saveData || (device.deviceMemory ?? 8) <= 2 || (device.hardwareConcurrency && device.hardwareConcurrency <= 2)) return;
      if (!entered && !location.hash && window.scrollY < 10) {
        entered = true;
        const intro = gsap.timeline({ defaults: { ease: 'power2.out' } });
        const opening = get('.opening');
        if (!art.complete) {
          const panels = opening.querySelectorAll('i');
          const logo = opening.querySelector('img')!;
          const brand = nav?.querySelector('.brand-wordmark')?.getBoundingClientRect();
          intro.set(opening, { display: 'block' })
            .fromTo(logo, { clipPath: 'inset(0 48%)' }, { clipPath: 'inset(0 0%)', duration: .2 })
            .to(panels[0], { xPercent: -101, duration: .59 }, .13)
            .to(panels[1], { xPercent: 101, duration: .59 }, .13);
          if (brand) intro.to(logo, { x: brand.x + brand.width / 2 - innerWidth / 2, y: brand.y + brand.height / 2 - innerHeight / 2, scale: brand.width / logo.width, duration: .62 }, .12);
          intro.to(opening, { autoAlpha: 0, duration: .1 }, .71);
        }
        const entry = intro.duration() ? .34 : 0;
        intro.from(['.hero-label', ...root.querySelectorAll('.mask > *'), '.hero-description', '.hero-actions'], { opacity: 0, y: 24, duration: .44, stagger: .065 }, entry)
          .from('.hero-visual', { opacity: 0, scale: 1.05, clipPath: 'inset(0 36% round 18px)', duration: .55 }, entry + .22);
      }
      const unmountJourney = mountJourney(story, !!match.conditions['pinned']);
      gsap.to('.hero-copy', { y: -18, opacity: .25, ease: 'none', scrollTrigger: { trigger: hero, start: 'center top', end: 'bottom top', scrub: true } });
      gsap.fromTo('.map img', { yPercent: -2 }, { yPercent: 2, ease: 'none', scrollTrigger: { trigger: '.coverage', start: 'top bottom', end: 'bottom top', scrub: true } });
      return unmountJourney;
    }, root);
  }, root);
  Promise.allSettled([art.decode(), document.fonts.ready]).then(() => { if (!disposed) ScrollTrigger.refresh(); });
  return () => { disposed = true; media.revert(); context.revert(); nav?.classList.remove('past-home-hero'); };
}
