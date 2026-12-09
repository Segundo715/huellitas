'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, CalendarHeart, ClipboardCheck, FileText, Heart, Home, IdCard, MessageCircleQuestion, PawPrint, RefreshCw, Search, ShieldCheck, Sparkles, Stethoscope, X } from 'lucide-react';
import { FriendAdoptionHeroCollage, FriendAdoptionPostsSection, type FriendAdoptionHeroPost } from '@/components/friend-adoption-posts-section';
import { AnimalCard } from '@/components/public/animal-card';
import { PawTrail, RotatingWord } from '@/components/public/hero-fx';
import { Reveal, RevealHeading } from '@/components/public/reveal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { listAdoptableAnimals, type PublicAnimal } from '@/lib/data/public-adoption';
import { normalize } from '@/lib/navigation';
import { createClient } from '@/lib/supabase/client';
import { useFavorites } from '@/lib/use-favorites';
import { cn } from '@/lib/utils';

const STEPS = [
  { icon: Heart, title: 'Elige', text: 'Explora los perfiles y guarda tus favoritos. Fíjate en su energía y con quién convive.' },
  { icon: FileText, title: 'Envía tu solicitud', text: 'Completa el formulario de la publicación. Enviar una solicitud no te compromete a adoptar.' },
  { icon: CalendarHeart, title: 'Conócelo', text: 'El equipo responsable revisará tu solicitud y se comunicará contigo para aclarar dudas.' },
  { icon: Home, title: 'Coordina la adopción', text: 'Si ambas partes están de acuerdo, coordinarán el encuentro y los siguientes pasos.' },
];

const REQUIREMENTS = [
  { icon: IdCard, text: 'Confirma con el equipo qué documentos y edad mínima se requieren.' },
  { icon: Home, text: 'Asegúrate de que tu hogar permita mascotas y ofrezca un espacio seguro.' },
  { icon: Stethoscope, text: 'Considera el compromiso de cuidado y atención veterinaria a largo plazo.' },
  { icon: ClipboardCheck, text: 'Sigue los pasos que indique el equipo responsable de la publicación.' },
];

const FAQ = [
  { q: '¿Tiene algún costo adoptar?', a: 'Cualquier cuota o gasto se te informará durante el proceso. Confirma los detalles con el equipo responsable de la publicación.' },
  { q: '¿Los animales están vacunados y esterilizados?', a: 'El estado de salud depende de cada animal. Revisa su publicación y confirma su historial y cuidados pendientes con el equipo responsable antes de adoptar.' },
  { q: '¿Puedo adoptar si vivo en departamento?', a: 'Depende de las necesidades de cada animal y de las condiciones de tu hogar. Consulta los detalles de la publicación y pregunta al equipo responsable.' },
  { q: '¿Cuánto tarda el proceso?', a: 'El tiempo depende del equipo responsable y de los pasos necesarios para cada adopción. Te informarán después de recibir tu solicitud.' },
  { q: '¿Qué pasa si no se adapta?', a: 'Comunícate con el equipo responsable para buscar una solución segura. No lo abandones ni lo entregues a otra persona sin coordinarlo.' },
];

const BAND_PAWS = [
  { top: '12%', left: '6%', size: 34, r: -20, delay: 0 },
  { top: '70%', left: '14%', size: 26, r: 15, delay: -3 },
  { top: '20%', left: '88%', size: 30, r: 25, delay: -5 },
  { top: '78%', left: '80%', size: 24, r: -10, delay: -2 },
];

const CTA_PAWS = [
  { top: '15%', left: '8%', r: -15, delay: 0 },
  { top: '65%', left: '88%', r: 20, delay: -3 },
  { top: '70%', left: '12%', r: 10, delay: -5 },
];

export function AdoptionCatalog() {
  const [animals, setAnimals] = useState<PublicAnimal[]>([]);
  const [animalsLoading, setAnimalsLoading] = useState(true);
  const [animalsError, setAnimalsError] = useState('');
  const [friendHeroPosts, setFriendHeroPosts] = useState<FriendAdoptionHeroPost[]>([]);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [search, setSearch] = useState('');
  const favorites = useFavorites();
  const loadAnimals = useCallback(async () => {
    setAnimalsLoading(true);
    try {
      setAnimals(await listAdoptableAnimals(createClient()));
      setAnimalsError('');
    } catch (error) {
      setAnimalsError(error instanceof Error ? error.message : 'No pudimos cargar a los animales. Intenta de nuevo.');
    } finally {
      setAnimalsLoading(false);
    }
  }, []);
  const receiveFriendHeroPosts = useCallback((posts: FriendAdoptionHeroPost[]) => setFriendHeroPosts(posts), []);

  useEffect(() => {
    void loadAnimals();
  }, [loadAnimals]);

  const query = normalize(search.trim());
  const visibleAnimals = useMemo(() => animals.filter((animal) => {
    if (onlyFavorites && !favorites.ids.includes(animal.id)) return false;
    return !query || normalize([animal.name, animal.type, animal.breed, animal.public_description].filter(Boolean).join(' ')).includes(query);
  }), [animals, favorites.ids, onlyFavorites, query]);
  const activeFilters = Boolean(search || onlyFavorites);
  const favoriteCount = favorites.ids.filter((id) => id.startsWith('friend-post:')).length
    + animals.filter((animal) => favorites.ids.includes(animal.id)).length;
  const clearFilters = () => {
    setOnlyFavorites(false);
    setSearch('');
  };

  return (
    <>
      {/* Portada */}
      <section className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="animate-aurora absolute -left-32 -top-32 h-96 w-96 rounded-full bg-sky-300/30 blur-3xl dark:bg-sky-500/15" />
          <div className="animate-aurora absolute -right-24 top-10 h-96 w-96 rounded-full bg-orange-300/30 blur-3xl [animation-delay:-8s] dark:bg-orange-500/10" />
          <div className="bg-dots absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
        </div>
        <PawTrail />
        <div className={cn('mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:py-16', friendHeroPosts.length ? 'lg:grid-cols-[1.1fr_1fr]' : 'lg:grid-cols-1')}>
          <div className="animate-page min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full border bg-card/70 px-3 py-1 text-xs font-semibold text-primary backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" /> Adopción responsable
            </p>
            <h1 className="mt-4 min-h-[4.3em] font-display sm:min-h-[3.3em] text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Tu nuevo
              <br />
              <RotatingWord />
              <br />
              te está esperando.
            </h1>
            <p className="mt-4 max-w-xl text-lg text-muted-foreground">
              Conoce los animales disponibles de nuestro refugio y las publicaciones de adopción compartidas desde la app de nuestro amigo.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <a href="#animales"><PawPrint /> Ver animales en adopción</a>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <a href="#como-adoptar">¿Cómo funciona?</a>
              </Button>
            </div>
            <FriendAdoptionHeroCollage posts={friendHeroPosts} />
          </div>
        </div>
        <a href="#animales" className="mx-auto mb-4 hidden w-fit animate-bounce text-muted-foreground lg:block" aria-label="Bajar a los animales">
          <ArrowDown className="h-5 w-5" />
        </a>
      </section>

      {/* Catálogo */}
      <section id="animales" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <RevealHeading>Conócelos</RevealHeading>
            <Reveal delay={120}><p className="mt-1 text-muted-foreground">Animales de Huellitas y publicaciones compartidas desde la app de nuestro amigo.</p></Reveal>
          </div>
        </div>

        <Reveal delay={150} className="mt-6 grid gap-3 rounded-3xl border bg-card p-4 shadow-card sm:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar animales o publicaciones…" className="pl-9" aria-label="Buscar animales o publicaciones de adopción" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setOnlyFavorites((v) => !v)} aria-pressed={onlyFavorites} className={cn('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition', onlyFavorites ? 'border-rose-400 bg-rose-50 text-rose-600' : 'hover:border-primary/40')}>
              <Heart className={cn('h-3.5 w-3.5', onlyFavorites && 'fill-current')} /> Mis favoritos ({favoriteCount})
            </button>
            {activeFilters ? (
              <Button variant="ghost" size="sm" onClick={clearFilters}><X /> Limpiar</Button>
            ) : null}
          </div>
        </Reveal>

        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold">Animales de nuestro refugio</h2>
              <p className="mt-1 text-sm text-muted-foreground">Los animales marcados como disponibles o reservados aparecen aquí.</p>
            </div>
            <Button variant="outline" onClick={() => void loadAnimals()} disabled={animalsLoading} aria-label="Actualizar animales del refugio">
              <RefreshCw className={animalsLoading ? 'animate-spin' : undefined} />
            </Button>
          </div>

          {animalsError ? (
            <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{animalsError}</p>
          ) : animalsLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="aspect-[4/5] w-full rounded-3xl" />)}
            </div>
          ) : visibleAnimals.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleAnimals.map((animal) => (
                <AnimalCard
                  key={animal.id}
                  animal={animal}
                  favorite={favorites.isFavorite(animal.id)}
                  onToggleFavorite={() => favorites.toggle(animal.id)}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed px-4 py-10 text-center">
              <p className="font-semibold">{onlyFavorites ? 'No tienes animales del refugio en favoritos.' : animals.length ? 'No hay animales que coincidan con la búsqueda.' : 'No hay animales del refugio publicados por ahora.'}</p>
              {activeFilters ? <Button variant="outline" className="mt-4" onClick={clearFilters}>Ver todos</Button> : null}
            </div>
          )}
        </div>

        <FriendAdoptionPostsSection
          publicCatalog
          search={search}
          onlyFavorites={onlyFavorites}
          favoriteIds={favorites.ids}
          onToggleFavorite={favorites.toggle}
          onHeroPostsLoaded={receiveFriendHeroPosts}
        />
      </section>

      {/* Por qué adoptar */}
      <section className="relative overflow-hidden bg-sidebar text-white">
        <div aria-hidden="true" className="animate-aurora pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-sky-500/25 blur-3xl" />
        <div aria-hidden="true" className="animate-aurora pointer-events-none absolute -bottom-32 right-0 h-80 w-80 rounded-full bg-orange-400/20 blur-3xl [animation-delay:-9s]" />
        {BAND_PAWS.map((paw, i) => (
          <PawPrint key={i} aria-hidden="true" className="animate-float-paw absolute text-white" style={{ top: paw.top, left: paw.left, width: paw.size, height: paw.size, animationDelay: `${paw.delay}s`, ['--r' as string]: `${paw.r}deg`, ['--o' as string]: 0.12 }} />
        ))}
        <div className="relative mx-auto max-w-6xl px-4 py-16 text-center">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-sky-300">¿Por qué adoptar?</p>
            <h2 className="mx-auto mt-3 max-w-3xl font-display text-3xl font-extrabold leading-tight sm:text-4xl">
              Adoptar puede <span className="bg-gradient-to-r from-sky-300 via-violet-300 to-orange-300 bg-clip-text text-transparent">cambiar una vida</span>.
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-slate-300">La adopción responsable empieza por conocer su historia y confirmar que sus necesidades se adapten a tu hogar.</p>
          </Reveal>
        </div>
      </section>

      {/* Cómo adoptar */}
      <section id="como-adoptar" className="scroll-mt-20 border-y bg-card/50">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <RevealHeading center>Adoptar es sencillo</RevealHeading>
          <Reveal delay={120}><p className="mx-auto mt-2 max-w-xl text-center text-muted-foreground">El equipo responsable de cada publicación te indicará los pasos y te acompañará durante el proceso.</p></Reveal>
          <Reveal className="relative mt-10">
          <div aria-hidden="true" className="draw-line absolute left-[12%] right-[12%] top-12 hidden h-0.5 bg-gradient-to-r from-sky-400 via-violet-400 to-orange-400 [transition-duration:1.6s] lg:block" />
          <ol className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, text }, index) => (
              <Reveal as="li" key={title} delay={index * 120} className="group relative rounded-3xl border bg-card p-6 shadow-card transition-shadow hover:shadow-lift">
                <span className="absolute right-5 top-4 font-display text-5xl font-extrabold text-muted/80 dark:text-white/5">{index + 1}</span>
                <div className="pop-in flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white shadow-lg shadow-sky-500/30 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </Reveal>
            ))}
          </ol>
          </Reveal>

          <Reveal className="mt-12 grid gap-6 rounded-3xl border bg-card p-6 shadow-card sm:p-8 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <ShieldCheck className="h-8 w-8 text-primary" />
              <h3 className="mt-3 font-display text-2xl font-bold">Antes de adoptar</h3>
              <p className="mt-2 text-sm text-muted-foreground">Los requisitos pueden variar según el equipo responsable de cada publicación; confirma los detalles antes de continuar.</p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {REQUIREMENTS.map(({ icon: Icon, text }, index) => (
                <Reveal as="li" key={text} delay={200 + index * 120} variant="left" className="flex gap-3 text-sm">
                  <span className="pop-in flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"><Icon className="h-4 w-4" /></span>
                  <span className="pt-1.5">{text}</span>
                </Reveal>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Preguntas frecuentes */}
      <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-14">
        <RevealHeading center>
          <MessageCircleQuestion className="mr-2 inline h-7 w-7 align-[-0.15em] text-primary" />Preguntas frecuentes
        </RevealHeading>
        <div className="mt-8 space-y-3">
          {FAQ.map(({ q, a }, index) => (
            <Reveal key={q} delay={index * 80}>
            <details className="group rounded-2xl border bg-card p-5 shadow-card open:shadow-lift">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                {q}
                <span className="text-xl text-primary transition group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="faq-body mt-3 text-sm leading-relaxed text-muted-foreground">{a}</p>
            </details>
            </Reveal>
          ))}
        </div>
        <Reveal variant="zoom" className="relative mt-10 overflow-hidden rounded-3xl bg-gradient-to-br from-sky-500 to-indigo-600 p-8 text-center text-white shadow-lift">
          {CTA_PAWS.map((paw, i) => (
            <PawPrint key={i} aria-hidden="true" className="animate-float-paw absolute h-7 w-7 text-white" style={{ top: paw.top, left: paw.left, animationDelay: `${paw.delay}s`, ['--r' as string]: `${paw.r}deg`, ['--o' as string]: 0.2 }} />
          ))}
          <div aria-hidden="true" className="animate-aurora pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/15 blur-2xl" />
          <p className="font-display text-2xl font-extrabold">¿Listo para cambiar una vida?</p>
          <p className="mt-2 text-white/85">Consulta las publicaciones y encuentra un compañero compatible con tu hogar.</p>
          <Button size="lg" variant="secondary" className="mt-5" asChild>
            <a href="#animales"><Heart className="animate-[wiggle_1.4s_ease-in-out_infinite]" /> Encontrar a mi compañero</a>
          </Button>
        </Reveal>
      </section>
    </>
  );
}
