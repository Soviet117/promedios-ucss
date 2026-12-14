import { Icon } from './Icon';

export const SURFACE_CLASS = 'rounded-2xl border border-line bg-white shadow-card';
export const PRIMARY_BTN_CLASS =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover';
export const OUTLINE_BTN_CLASS =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:border-primary hover:bg-active';

export function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-white">
        <Icon name="cap" size={23} />
      </span>
      <span className="whitespace-nowrap text-[18px] font-bold tracking-[-.045em] text-ink">
        Promedios <span className="text-primary">UCSS</span>
      </span>
    </div>
  );
}
