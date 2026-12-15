import React from 'react';
import SmoothButton from '../smoothui/smooth-button';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'secondary',
  size = 'md',
  isLoading = false,
  icon,
  iconRight,
  disabled,
  className = '',
  style,
  ...props
}) => {
  const mappedVariant =
    variant === 'primary'
      ? 'solid'
      : variant === 'danger'
        ? 'destructive'
        : variant === 'ghost'
          ? 'ghost'
          : 'secondary';

  const mappedColor =
    variant === 'primary'
      ? 'accent'
      : variant === 'danger'
        ? 'destructive'
        : 'neutral';

  const isIconOnly = !children && (Boolean(icon) || isLoading);

  const sizeClasses = isIconOnly
    ? size === 'sm'
      ? 'size-8 p-0 rounded-md'
      : size === 'lg'
        ? 'size-11 p-0 rounded-md'
        : 'size-9 p-0 rounded-md'
    : size === 'sm'
      ? 'h-8 px-3 text-[13px] rounded-md gap-1.5'
      : size === 'lg'
        ? 'h-11 px-5 text-[15px] rounded-md gap-2'
        : 'h-9 px-4 text-[13.5px] rounded-md gap-2';

  const secondaryBorder =
    variant === 'secondary' ? 'border border-[var(--border-strong)]' : '';

  return (
    <SmoothButton
      variant={mappedVariant}
      color={mappedColor}
      size={size === 'sm' ? 'xs' : size === 'lg' ? 'lg' : 'sm'}
      loading={isLoading}
      prefix={icon ? <span className="btn-icon">{icon}</span> : undefined}
      suffix={iconRight ? <span className="btn-icon-right">{iconRight}</span> : undefined}
      disabled={disabled || isLoading}
      className={cn(sizeClasses, secondaryBorder, className)}
      style={style}
      {...(props as any)}
    >
      {children}
    </SmoothButton>
  );
};
