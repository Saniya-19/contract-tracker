export function Card({ children, className = '', padding = 'md', ...props }) {
  const paddingClasses = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  };

  return (
    <div
      className={[
        'rounded-2xl border border-slate-200 bg-white shadow-xs',
        paddingClasses[padding] ?? paddingClasses.md,
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
