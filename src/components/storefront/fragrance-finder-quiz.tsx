'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, RotateCcw, ShoppingBag } from 'lucide-react';
import { formatPrice, useCartStore } from '@/lib/cart/store';
import { ingredientSrc, type IngredientId } from '@/lib/scent/ingredients';
import { matchQuiz, type QuizAnswers, type QuizMatch } from '@/lib/scent/match';
import type { Product } from '@/types/catalog';

type Option = { label: string; value: string; image: IngredientId };
type Question = { key: keyof QuizAnswers; title: string; options: Option[] };

const questions: Question[] = [
  { key: 'gender', title: 'Per chi è il profumo?', options: [
    { label: 'Per lei', value: 'donna', image: 'rose' },
    { label: 'Per lui', value: 'uomo', image: 'leather' },
    { label: 'Non importa', value: 'unisex', image: 'amber' }
  ] },
  { key: 'taste', title: 'Che cosa ti attira?', options: [
    { label: 'Legni e oud', value: 'legni', image: 'oud' },
    { label: 'Dolce', value: 'dolci', image: 'vanilla' },
    { label: 'Fiori', value: 'fiori', image: 'jasmine' },
    { label: 'Frutta e agrumi', value: 'freschi', image: 'bergamot' },
    { label: 'Spezie', value: 'spezie', image: 'cinnamon' }
  ] },
  { key: 'intensity', title: 'Quanto si deve sentire?', options: [
    { label: 'Poco, solo da vicino', value: 'Morbido', image: 'cotton' },
    { label: 'Il giusto', value: 'Intenso', image: 'sandalwood' },
    { label: 'Molto', value: 'Molto intenso', image: 'incense' }
  ] },
  { key: 'moment', title: 'Quando lo metterai?', options: [
    { label: 'Di giorno', value: 'giorno', image: 'orange-blossom' },
    { label: 'Di sera', value: 'sera', image: 'saffron' },
    { label: 'Sempre', value: 'sempre', image: 'tonka' }
  ] }
];

export function FragranceFinderQuiz({ products }: { products: Product[] }) {
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [step, setStep] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const question = questions[step];
  const results = useMemo(() => (question ? [] : matchQuiz(products, answers)), [question, products, answers]);

  // Il pulsante appena premuto sparisce: senza questo la tastiera ripartirebbe dall'inizio della pagina.
  useEffect(() => { if (moved.current) panel.current?.focus({ preventScroll: true }); }, [step]);
  const go = (next: number) => { moved.current = true; setStep(next); };

  return (
    <section className="day" aria-labelledby="guida-titolo">
      <div className="container grid gap-10 py-16 lg:min-h-[600px] lg:grid-cols-[.72fr_1.28fr] lg:gap-16 lg:py-24">
        <div>
          <h2 id="guida-titolo" className="font-serif text-4xl leading-[1.05] sm:text-6xl">Non sai quale scegliere?</h2>
          <p className="mt-5 max-w-sm leading-7 text-soft">Quattro domande e ti proponiamo tre profumi, spiegandoti perché.</p>
          <div className="mt-8 flex gap-2" aria-hidden="true">
            {questions.map((entry, index) => <span key={entry.key} className={`h-0.5 w-10 rounded transition-colors duration-500 ${index < step || (index === step) ? 'bg-oud' : 'bg-ink/20'}`} />)}
          </div>
          <div className="mt-4 flex min-h-11 flex-wrap items-center gap-4 text-sm">
            {question ? <p className="text-soft">Domanda {step + 1} di {questions.length}</p> : null}
            {step > 0 && question ? <button type="button" className="btn btn-ghost !px-0" onClick={() => go(step - 1)}><ArrowLeft size={16} aria-hidden="true" /> Torna indietro</button> : null}
            {question ? null : <button type="button" className="btn btn-outline" onClick={() => { setAnswers({}); go(0); }}><RotateCcw size={16} aria-hidden="true" /> Ricomincia</button>}
          </div>
        </div>

        <div ref={panel} tabIndex={-1} className="outline-none lg:pt-1">
          {question ? (
            <fieldset key={question.key} className="step-in">
              <legend className="font-serif text-3xl leading-tight sm:text-5xl">{question.title}</legend>
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                {question.options.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={answers[question.key] === option.value}
                    className="quiz-option focus-ring"
                    onClick={() => { setAnswers((current) => ({ ...current, [question.key]: option.value })); go(step + 1); }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ingredientSrc(option.image)} alt="" width={320} height={320} loading="lazy" />{option.label}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : <Results results={results} />}
        </div>
      </div>
    </section>
  );
}

function Results({ results: [best, ...others] }: { results: QuizMatch[] }) {
  const addItem = useCartStore((state) => state.addItem);
  if (!best) return <p className="surface p-8 leading-7">In questo momento non abbiamo un profumo disponibile da proporti. Dai un’occhiata al catalogo.</p>;
  const { product, reasons } = best;
  return (
    <div className="step-in grid gap-5 md:grid-cols-[1.25fr_1fr]">
      <article className="night grid overflow-hidden rounded-[22px] sm:grid-cols-[.9fr_1fr] md:grid-cols-1">
        <Link href={`/products/${product.slug}`} className="focus-ring relative block aspect-square bg-panel sm:aspect-auto md:aspect-square"><Image src={product.image} alt={product.name} fill sizes="(min-width:768px) 420px, 100vw" className="object-cover" /></Link>
        <div className="p-6">
          <p className="text-sm text-accent">Il più adatto a te</p>
          <h3 className="mt-1 font-serif text-4xl leading-none"><Link href={`/products/${product.slug}`} className="focus-ring">{product.name}</Link></h3>
          <ul className="mt-4 grid gap-1.5 text-soft">{reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
          <button type="button" className="btn btn-gold mt-5" onClick={() => addItem(product.id, product)}><ShoppingBag size={18} aria-hidden="true" /> {formatPrice(product.price)}, aggiungi</button>
        </div>
      </article>
      {others.length ? (
        <div>
          <p className="font-serif text-2xl">Oppure</p>
          <ul className="mt-2">
            {others.map(({ product: other, reasons: why }) => (
              <li key={other.id} className="border-t border-line last:border-b">
                <Link href={`/products/${other.slug}`} className="focus-ring group flex gap-4 py-4">
                  <span className="relative h-28 w-24 shrink-0 overflow-hidden rounded-2xl bg-night"><Image src={other.image} alt="" fill sizes="96px" className="object-cover" /></span>
                  <span><span className="block font-serif text-2xl leading-tight transition-colors group-hover:text-accent">{other.name}</span><span className="mt-1 block text-sm leading-6 text-soft">{why.find((reason) => reason.startsWith('Ha note')) ?? why[0] ?? other.brand}</span><span className="mt-1 block font-semibold">{formatPrice(other.price)}</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
