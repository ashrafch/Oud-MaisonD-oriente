import Link from 'next/link';
import { cn } from '@/lib/utils/cn';

type ButtonProps = {
  href?: string;
  children: React.ReactNode;
  variant?: 'primary' | 'gold' | 'secondary' | 'ghost';
  className?: string;
};

const variants = { primary: 'btn-primary', gold: 'btn-gold', secondary: 'btn-outline', ghost: 'btn-ghost' };

export function Button({ href, children, variant = 'primary', className }: ButtonProps) {
  const classes = cn('btn', variants[variant], className);
  if (href) return <Link className={classes} href={href}>{children}</Link>;
  return <button className={classes}>{children}</button>;
}
