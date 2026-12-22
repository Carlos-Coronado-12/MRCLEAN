import React from 'react';
import { Customer } from '../types/database';
import { LOYALTY_STAMPS_GOAL, LOYALTY_REWARD_LABEL } from '../services/orderService';
import { Sparkles, Gift, Check, Crown } from 'lucide-react';

interface LoyaltyCardVisualProps {
  customer: Customer;
  compact?: boolean;
}

export const LoyaltyCardVisual: React.FC<LoyaltyCardVisualProps> = ({
  customer,
  compact = false
}) => {
  const stamps = customer.stamps_balance || 0;
  const rewardsAvailable = Math.floor(stamps / LOYALTY_STAMPS_GOAL);
  const hasReward = rewardsAvailable > 0;
  // Si ya tiene premio disponible, mostramos los 5 sellos llenos para celebrar la tarjeta completa
  const filledSlots = hasReward ? LOYALTY_STAMPS_GOAL : Math.min(stamps, LOYALTY_STAMPS_GOAL);
  const remaining = Math.max(0, LOYALTY_STAMPS_GOAL - stamps);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border ${
        hasReward
          ? 'border-gold-400/70 shadow-gold-glow'
          : 'border-gold-500/30 shadow-xl'
      } bg-gradient-to-br from-dark-950 via-dark-900 to-[#1a1508] ${
        compact ? 'p-4' : 'p-6 sm:p-7'
      }`}
    >
      {/* Brillos decorativos sutiles */}
      <div className="pointer-events-none absolute -top-16 -right-16 w-44 h-44 rounded-full bg-gold-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-16 w-40 h-40 rounded-full bg-amber-500/10 blur-3xl" />

      {/* Header de la Tarjeta */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo.svg"
            alt="Mr Clean Sneakers"
            className={`${compact ? 'w-9 h-9' : 'w-11 h-11'} object-contain drop-shadow-md`}
          />
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-gold-400">
              MR CLEAN SNEAKERS
            </p>
            <h3 className={`${compact ? 'text-sm' : 'text-base sm:text-lg'} font-extrabold text-slate-100 tracking-wide flex items-center gap-1.5`}>
              LOYALTY CARD
              <Crown className="w-4 h-4 text-gold-400" />
            </h3>
          </div>
        </div>

        <div className="text-right">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${
              hasReward
                ? 'bg-gold-400 text-slate-950 border-gold-300 shadow-gold-glow-sm'
                : 'bg-dark-950/80 text-gold-400 border-gold-500/30'
            }`}
          >
            {hasReward ? (
              <>
                <Gift className="w-3.5 h-3.5" />
                {rewardsAvailable > 1 ? `${rewardsAvailable} Premios` : 'Premio Listo'}
              </>
            ) : (
              <>
                <Sparkles className="w-3 h-3" />
                {stamps} / {LOYALTY_STAMPS_GOAL}
              </>
            )}
          </span>
        </div>
      </div>

      {/* Nombre del titular */}
      <div className={`relative z-10 ${compact ? 'mt-3' : 'mt-5'} flex items-center justify-between gap-2`}>
        <div>
          <span className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold block">
            Titular
          </span>
          <p className={`${compact ? 'text-sm' : 'text-base'} font-bold text-slate-100 truncate`}>
            {customer.name}
          </p>
        </div>
        {customer.loyalty_token && (
          <div className="text-right">
            <span className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold block">
              Miembro
            </span>
            <p className="text-xs font-mono font-bold text-gold-400/90">
              {customer.loyalty_token}
            </p>
          </div>
        )}
      </div>

      {/* Grilla de 5 Sellos + 6to Premio */}
      <div className={`relative z-10 grid grid-cols-6 gap-2 sm:gap-3 ${compact ? 'mt-4' : 'mt-6'}`}>
        {Array.from({ length: LOYALTY_STAMPS_GOAL }).map((_, idx) => {
          const isFilled = idx < filledSlots;
          return (
            <div
              key={idx}
              className={`aspect-square rounded-xl border flex flex-col items-center justify-center transition-all ${
                isFilled
                  ? 'bg-gradient-to-br from-gold-400 to-amber-500 border-gold-300 text-slate-950 shadow-gold-glow-sm scale-[1.02]'
                  : 'bg-dark-950/70 border-dashed border-dark-600 text-slate-600'
              }`}
            >
              {isFilled ? (
                <Check className={`${compact ? 'w-4 h-4' : 'w-5 h-5 sm:w-6 sm:h-6'} stroke-[3]`} />
              ) : (
                <span className={`${compact ? 'text-xs' : 'text-sm'} font-extrabold font-mono`}>
                  {idx + 1}
                </span>
              )}
            </div>
          );
        })}

        {/* 6to Slot: Premio */}
        <div
          className={`aspect-square rounded-xl border flex flex-col items-center justify-center transition-all ${
            hasReward
              ? 'bg-gradient-to-br from-emerald-400 to-emerald-500 border-emerald-300 text-slate-950 shadow-lg animate-pulse'
              : 'bg-gold-500/10 border-gold-500/40 text-gold-400'
          }`}
          title={LOYALTY_REWARD_LABEL}
        >
          <Gift className={`${compact ? 'w-4 h-4' : 'w-5 h-5 sm:w-6 sm:h-6'}`} />
          {!compact && (
            <span className="text-[8px] font-extrabold uppercase tracking-wider mt-0.5">
              GRATIS
            </span>
          )}
        </div>
      </div>

      {/* Mensaje de estado */}
      <div
        className={`relative z-10 ${compact ? 'mt-3 pt-3' : 'mt-5 pt-4'} border-t border-gold-500/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2`}
      >
        <p className={`${compact ? 'text-[11px]' : 'text-xs'} font-medium text-slate-300`}>
          {hasReward ? (
            <span className="text-emerald-400 font-bold">
              ¡Felicidades! Tienes disponible: {LOYALTY_REWARD_LABEL} en tu próxima orden.
            </span>
          ) : remaining === 1 ? (
            <span>
              ¡Ya casi! Te falta solo <strong className="text-gold-400">1 orden entregada</strong> para ganar{' '}
              <strong className="text-slate-100">{LOYALTY_REWARD_LABEL}</strong>.
            </span>
          ) : (
            <span>
              Te faltan <strong className="text-gold-400">{remaining} órdenes entregadas</strong> para ganar{' '}
              <strong className="text-slate-100">{LOYALTY_REWARD_LABEL}</strong>.
            </span>
          )}
        </p>

        {!compact && (customer.rewards_redeemed || 0) > 0 && (
          <span className="text-[11px] text-slate-400 shrink-0">
            Premios canjeados: <strong className="text-gold-400">{customer.rewards_redeemed}</strong>
          </span>
        )}
      </div>
    </div>
  );
};
