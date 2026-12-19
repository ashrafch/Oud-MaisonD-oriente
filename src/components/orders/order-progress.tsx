import { Check } from 'lucide-react';
import { customerStageLabel, stageLabel, stepsFor, type OrderStage } from '@/lib/orders/workflow';
import type { DeliveryMethod } from '@/lib/cart/store';
import { cn } from '@/lib/utils/cn';

type OrderProgressProps = {
  stage: OrderStage;
  delivery: DeliveryMethod;
  history?: { stage: OrderStage; at: string }[];
  audience?: 'shop' | 'customer';
  compact?: boolean;
};

const dayTime = (at: string) => new Date(at).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Il percorso dell'ordine, disegnato allo stesso modo per il negozio e per il cliente. */
export function OrderProgress({ stage, delivery, history = [], audience = 'shop', compact = false }: OrderProgressProps) {
  const steps = stepsFor(delivery);
  const position = steps.indexOf(stage);
  const label = audience === 'customer' ? customerStageLabel : stageLabel;

  return (
    <ol className="flex" aria-label="Avanzamento dell’ordine">
      {steps.map((step, index) => {
        const done = index < position || stage === 'delivered';
        const active = index === position && !done;
        const at = history.filter((entry) => entry.stage === step).at(-1)?.at;
        return (
          <li key={step} aria-current={active ? 'step' : undefined} className="relative flex min-w-0 flex-1 flex-col items-center text-center">
            {index ? <span aria-hidden="true" className={cn('absolute right-1/2 top-[13px] h-0.5 w-full -translate-y-1/2', done || active ? 'bg-oud' : 'bg-ink/15')} /> : null}
            <span className={cn('relative z-[1] grid h-[26px] w-[26px] place-items-center rounded-full border-2 text-xs font-bold', done ? 'border-oud bg-oud text-white' : active ? 'border-oud bg-white text-oud ring-4 ring-oud/15' : 'border-ink/20 bg-white text-ink/60')}>
              {done ? <Check size={14} aria-hidden="true" /> : index + 1}
            </span>
            <span className={cn('mt-2 px-1 text-xs leading-tight', active ? 'font-bold text-oud' : done ? 'font-semibold' : 'text-ink/65', !active && 'sr-only sm:not-sr-only')}>{label(step, delivery)}</span>
            {!compact && at && (done || active) ? <time dateTime={at} className={cn('mt-0.5 text-xs text-ink/65', !active && 'hidden sm:block')}>{dayTime(at)}</time> : null}
          </li>
        );
      })}
    </ol>
  );
}
