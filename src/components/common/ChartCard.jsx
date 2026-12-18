import { motion } from 'framer-motion';

export default function ChartCard({
  title,
  subtitle,
  actions,
  children,
  className = '',
  delay = 0,
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay }}
      className={`print-card rounded-2xl border border-slate-200/85 bg-white p-4 shadow-xs transition-colors dark:border-slate-800/90 dark:bg-slate-900/90 ${className}`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h3 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <div>{children}</div>
    </motion.section>
  );
}
