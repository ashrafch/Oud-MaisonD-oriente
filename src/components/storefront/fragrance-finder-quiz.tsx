'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { RotateCcw, ShoppingBag } from 'lucide-react';
import { formatPrice, useCartStore } from '@/lib/cart/store';
import { ingredientSrc, type IngredientId } from '@/lib/scent/ingredients';
import { matchQuiz, type QuizAnswers, type QuizMatch } from '@/lib/scent/match';
import type { Product } from '@/types/catalog';

type Option = { label: string; value: string; image: IngredientId };
type Question = { key: keyof QuizAnswers; short: string; title: string; options: Option[] };

const questions: Question[] = [
  { key: 'gender', short: 'Per chi', title: 'Per chi è il profumo?', options: [
    { label: 'Per lei', value: 'donna', image: 'rose' },
    { label: 'Per lui', value: 'uomo', image: 'leather' },
    { label: 'Non importa', value: 'unisex', image: 'amber' }
  ] },
  { key: 'taste', short: 'Carattere', title: 'Che cosa ti attira?', options: [
    { label: 'Legni e oud', value: 'legni', image: 'oud' },
    { label: 'Dolce', value: 'dolci', image: 'vanilla' },
    { label: 'Fiori', value: 'fiori', image: 'jasmine' },
    { label: 'Frutta e agrumi', value: 'freschi', image: 'bergamot' },
    { label: 'Spezie', value: 'spezie', image: 'cinnamon' }
  ] },
  { key: 'intensity', short: 'Intensità', title: 'Quanto si deve sentire?', options: [
    { label: 'Poco, solo da vicino', value: 'Morbido', image: 'cotton' },
    { label: 'Il giusto', value: 'Intenso', image: 'sandalwood' },
    { label: 'Molto', value: 'Molto intenso', image: 'incense' }
  ] },
  { key: 'moment', short: 'Momento', title: 'Quando lo metterai?', options: [
    { label: 'Di giorno', value: 'giorno', image: 'orange-blossom' },
    { label: 'Di sera', value: 'sera', image: 'saffron' },
    { label: 'Sempre', value: 'sempre', image: 'tonka' }
  ] }
];

export function FragranceFinderQuiz({ products }: { products: Product[] }) {
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLElement>(null);
  const moved = useRef(false);
  const question = questions[step];
  const results = useMemo(() => (question ? [] : matchQuiz(products, answers)), [question, products, answers]);

  // Il pulsante appena premuto sparisce: chi usa la tastiera o un lettore di schermo riparte dalla domanda nuova.
  useEffect(() => { if (moved.current) heading.current?.focus({ preventScroll: true }); }, [step]);
  const go = (next: number) => { moved.current = true; setStep(next); };
  const setHeading = (element: HTMLElement | null) => { heading.current = element; };

  return (
    <section className="night ember" aria-labelledby="guida-titolo">
      <div className="container py-16 lg:py-24">
        <div className="mx-auto max-w-5xl">
          <div className="text-center">
            <h2 id="guida-titolo" className="font-serif text-2xl text-accent sm:text-3xl">Non sai quale scegliere?</h2>
            <p className="mx-auto mt-2 max-w-md text-balance leading-7 text-soft">Quattro domande e ti proponiamo tre profumi, spiegandoti perché.</p>
          </div>
          <ol className="mx-auto mt-8 grid max-w-2xl grid-cols-4 gap-2 sm:gap-4">
            {questions.map((entry, index) => {
              const answer = entry.options.find(({ value }) => value === answers[entry.key]);
              return (
                <li key={entry.key} className="min-w-0" aria-current={index === step ? 'step' : undefined}>
                  {answer && index !== step
                    ? <button type="button" className="quiz-step focus-ring" data-reached={index <= step || undefined} aria-label={`${entry.short}: ${answer.label}. Cambia risposta`} onClick={() => go(index)}><span className="block truncate">{answer.label}</span></button>
                    : <span className="quiz-step" data-reached={index <= step || undefined}><span className="block truncate">{entry.short}</span></span>}
                </li>
              );
            })}
          </ol>

          {question ? (
            <fieldset key={question.key} className="step-in mt-8 sm:mt-10">
              <legend ref={setHeading} tabIndex={-1} className="mx-auto text-center font-serif text-4xl leading-[1.05] outline-none sm:text-6xl">{question.title}</legend>
              <div className="quiz-options mt-8 grid gap-3 md:gap-5" style={{ '--n': question.options.length } as CSSProperties}>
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
          ) : (
            <div className="mt-8 sm:mt-10">
              <h3 ref={setHeading} tabIndex={-1} className="step-in text-center font-serif text-4xl leading-[1.05] outline-none sm:text-6xl">{results.length === 1 ? 'Il profumo per te' : 'I profumi per te'}</h3>
              <div className="mt-8"><Results results={results} /></div>
              <div className="mt-8 text-center"><button type="button" className="btn btn-outline" onClick={() => { setAnswers({}); go(0); }}><RotateCcw size={16} aria-hidden="true" /> Ricomincia</button></div>
            </div>
          )}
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
      <article className="grid overflow-hidden rounded-[20px] bg-panel sm:grid-cols-[.9fr_1fr] md:grid-cols-1">
        <Link href={`/products/${product.slug}`} className="focus-ring relative block aspect-square sm:aspect-auto md:aspect-square"><Image src={product.image} alt={product.name} fill sizes="(min-width:768px) 420px, 100vw" className="object-cover" /></Link>
        <div className="p-6">
          <p className="text-sm text-accent">Il più adatto a te</p>
          <h4 className="mt-1 font-serif text-4xl leading-none"><Link href={`/products/${product.slug}`} className="focus-ring">{product.name}</Link></h4>
          <ul className="mt-4 grid gap-1.5 text-soft">{reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
          <button type="button" className="btn btn-gold mt-5" onClick={() => addItem(product.id, product)}><ShoppingBag size={18} aria-hidden="true" /> {formatPrice(product.price)}, aggiungi</button>
        </div>
      </article>
      {others.length ? (
        <div>
          <p className="font-serif text-2xl text-accent">Oppure</p>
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
