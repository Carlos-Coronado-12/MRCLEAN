import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
import { Customer, LoyaltyTransaction } from '../types/database';
import {
  fetchLoyaltyCardByToken,
  fetchBusinessSettings,
  LOYALTY_STAMPS_GOAL,
  LOYALTY_REWARD_LABEL
} from '../services/orderService';
import { LoyaltyCardVisual } from '../components/LoyaltyCardVisual';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import {
  Sparkles,
  QrCode,
  Copy,
  Check,
  Gift,
  History,
  Calendar,
  AlertCircle,
  Loader2,
  PlusCircle,
  MinusCircle
} from 'lucide-react';

export const LoyaltyCardPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [transactions, setTransactions] = useState<LoyaltyTransaction[]>([]);
  const [storePhone, setStorePhone] = useState<string>('6147324931');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const [cardData, settings] = await Promise.all([
          fetchLoyaltyCardByToken(token),
          fetchBusinessSettings()
        ]);
        if (settings?.store_phone) {
          setStorePhone(settings.store_phone);
        }
        if (cardData) {
          setCustomer(cardData.customer);
          setTransactions(cardData.transactions);
          if ((cardData.customer.stamps_balance || 0) >= LOYALTY_STAMPS_GOAL) {
            setTimeout(() => {
              confetti({
                particleCount: 70,
                spread: 65,
                origin: { y: 0.6 },
                colors: ['#eab308', '#facc15', '#34d399', '#ffffff']
              });
            }, 350);
          }
        }
      } catch (err) {
        console.error('Error cargando Loyalty Card:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [token]);

  const cardUrl = window.location.href;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(cardUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const cleanStorePhone = (() => {
    const digits = (storePhone || '6147324931').replace(/\D/g, '');
    return digits.length === 10 ? `52${digits}` : digits;
  })();

  const storeWhatsAppUrl = customer
    ? `https://wa.me/${cleanStorePhone}?text=${encodeURIComponent(
        `MR CLEAN SNEAKERS\n\nHola, soy ${customer.name} (Tarjeta ${customer.loyalty_token}). Me gustaría agendar mi próximo servicio.`
      )}`
    : `https://wa.me/${cleanStorePhone}`;

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center p-6 text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 text-gold-400 animate-spin" />
        <p className="text-xs font-medium">Cargando tu Loyalty Card...</p>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-dark-900 border border-dark-700 rounded-2xl p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h1 className="text-lg font-bold text-slate-100">Tarjeta no encontrada</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            No pudimos encontrar una Loyalty Card asociada a este enlace. Verifica el link o solicita el tuyo en tienda.
          </p>
          <Link
            to="/agendar"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gold-400 hover:bg-gold-300 text-slate-950 font-bold text-xs transition-colors"
          >
            Agendar una Recolección
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-950 text-slate-100 pb-12">
      {/* Header */}
      <header className="bg-dark-900/80 border-b border-dark-800 backdrop-blur-md">
        <div className="max-w-xl mx-auto px-4 py-6 text-center space-y-2">
          <img
            src="/logo.svg"
            alt="Mr Clean Sneakers"
            className="w-16 h-16 mx-auto object-contain drop-shadow-gold-glow"
          />
          <div>
            <span className="text-xl font-extrabold tracking-wider bg-gradient-to-r from-gold-300 via-gold-500 to-amber-400 bg-clip-text text-transparent font-serif">
              MR CLEAN
            </span>
            <p className="text-[10px] font-extrabold tracking-[0.3em] text-slate-200 uppercase">
              SNEAKERS
            </p>
          </div>
          <p className="text-xs text-slate-400 flex items-center justify-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-gold-400" />
            Programa de Cliente Frecuente
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-xl mx-auto px-4 py-6 space-y-6">
        {/* Tarjeta Digital Visual */}
        <LoyaltyCardVisual customer={customer} />

        {/* Acciones Rápidas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href={storeWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg transition-all"
          >
            <WhatsAppIcon className="w-4 h-4 fill-slate-950" />
            Agendar por WhatsApp
          </a>
          <Link
            to="/agendar"
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gold-400 hover:bg-gold-300 text-slate-950 font-extrabold text-xs shadow-gold-glow-sm transition-all"
          >
            <Calendar className="w-4 h-4" />
            Solicitar Colecta a Domicilio
          </Link>
        </div>

        {/* Código QR Personal */}
        <div className="bg-dark-900 border border-dark-700 rounded-2xl p-6 text-center space-y-4">
          <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-400">
            <QrCode className="w-4 h-4" />
            Tu Código QR Personal
          </div>
          <p className="text-xs text-slate-400">
            Muestra este código en sucursal para identificar tu tarjeta rápidamente y canjear tus premios.
          </p>
          <div className="inline-block p-4 bg-white rounded-2xl shadow-lg">
            <QRCodeSVG
              value={cardUrl}
              size={168}
              level="M"
              includeMargin={false}
            />
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-dark-950 hover:bg-dark-800 border border-dark-700 text-xs font-semibold text-slate-200 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-gold-400" />}
              {copied ? 'Enlace copiado' : 'Copiar enlace de mi tarjeta'}
            </button>
          </div>
        </div>

        {/* Cómo Funciona */}
        <div className="bg-dark-900 border border-dark-700 rounded-2xl p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gold-400 flex items-center gap-2">
            <Gift className="w-4 h-4" />
            ¿Cómo funciona tu Loyalty Card?
          </h3>
          <ul className="space-y-2 text-xs text-slate-300">
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-gold-500/15 border border-gold-500/30 text-gold-400 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span>
                Recibes <strong className="text-slate-100">1 sello automático</strong> cada vez que tu orden es completada y entregada.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-gold-500/15 border border-gold-500/30 text-gold-400 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span>
                Al juntar <strong className="text-slate-100">{LOYALTY_STAMPS_GOAL} sellos</strong>, desbloqueas{' '}
                <strong className="text-gold-400">{LOYALTY_REWARD_LABEL}</strong> para tu 6.ª orden.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-5 h-5 rounded-full bg-gold-500/15 border border-gold-500/30 text-gold-400 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <span>
                Tus sellos se acumulan de forma automática con tu número de WhatsApp; guarda este enlace para consultarlos cuando quieras.
              </span>
            </li>
          </ul>
        </div>

        {/* Historial de Movimientos */}
        <div className="bg-dark-900 border border-dark-700 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gold-400 flex items-center gap-2">
              <History className="w-4 h-4" />
              Historial de Sellos
            </h3>
            <span className="text-[11px] text-slate-500">
              Total acumulados: <strong className="text-slate-300">{customer.total_stamps_earned || 0}</strong>
            </span>
          </div>

          {transactions.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6 bg-dark-950 rounded-xl border border-dark-800">
              Aún no tienes movimientos registrados. ¡Tu primer sello se agregará al entregarse tu próxima orden!
            </p>
          ) : (
            <div className="divide-y divide-dark-800">
              {transactions.map(tx => {
                const isPositive = tx.stamps > 0;
                const isRedeem = tx.type === 'redeem';
                return (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isRedeem
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : isPositive
                            ? 'bg-gold-500/15 text-gold-400 border border-gold-500/30'
                            : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {isRedeem ? (
                          <Gift className="w-4 h-4" />
                        ) : isPositive ? (
                          <PlusCircle className="w-4 h-4" />
                        ) : (
                          <MinusCircle className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-200 truncate">
                          {tx.note || (isRedeem ? `Canje: ${LOYALTY_REWARD_LABEL}` : 'Movimiento de sellos')}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {new Date(tx.created_at).toLocaleDateString('es-MX', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-extrabold font-mono shrink-0 ${
                        isRedeem
                          ? 'text-emerald-400'
                          : isPositive
                          ? 'text-gold-400'
                          : 'text-rose-400'
                      }`}
                    >
                      {isPositive ? `+${tx.stamps}` : tx.stamps} {Math.abs(tx.stamps) === 1 ? 'sello' : 'sellos'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="text-center text-[11px] text-slate-500 pt-2">
          <p>© {new Date().getFullYear()} Mr Clean Sneakers — Loyalty Program</p>
        </footer>
      </main>
    </div>
  );
};
