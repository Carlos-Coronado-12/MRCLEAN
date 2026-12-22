import React, { useState, useEffect } from 'react';
import { Customer } from '../types/database';
import {
  fetchCustomers,
  saveCustomer,
  deleteCustomer,
  adjustLoyaltyStamps,
  redeemLoyaltyReward,
  generateLoyaltyWhatsAppLink,
  LOYALTY_STAMPS_GOAL,
  LOYALTY_REWARD_LABEL
} from '../services/orderService';
import { WhatsAppIcon } from './WhatsAppIcon';
import { X, Search, Plus, UserCheck, Trash2, Edit3, Save, Loader2, Sparkles, Phone, FileText, Crown, Gift, ExternalLink, Copy, Check, Minus } from 'lucide-react';

interface CustomersModalProps {
  onClose: () => void;
  onSelectCustomerForNewOrder?: (customer: Customer) => void;
}

export const CustomersModal: React.FC<CustomersModalProps> = ({
  onClose,
  onSelectCustomerForNewOrder
}) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Form fields for create/edit
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('52');
  const [notesInput, setNotesInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loyaltyBusyId, setLoyaltyBusyId] = useState<string | null>(null);
  const [copiedLoyaltyId, setCopiedLoyaltyId] = useState<string | null>(null);

  useEffect(() => {
    loadCustomersData();
  }, []);

  const loadCustomersData = async () => {
    setLoading(true);
    try {
      const data = await fetchCustomers();
      setCustomers(data);
    } catch (err) {
      console.error('Error cargando clientes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStartCreate = () => {
    setEditingCustomer(null);
    setNameInput('');
    setPhoneInput('52');
    setNotesInput('');
    setErrorMsg('');
    setIsCreating(true);
  };

  const handleStartEdit = (cust: Customer) => {
    setIsCreating(false);
    setEditingCustomer(cust);
    setNameInput(cust.name);
    setPhoneInput(cust.phone);
    setNotesInput(cust.notes || '');
    setErrorMsg('');
  };

  const handleCancelForm = () => {
    setIsCreating(false);
    setEditingCustomer(null);
    setNameInput('');
    setPhoneInput('');
    setNotesInput('');
    setErrorMsg('');
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      setErrorMsg('Ingresa el nombre del cliente');
      return;
    }
    if (!phoneInput.trim()) {
      setErrorMsg('Ingresa el número de WhatsApp');
      return;
    }

    setSaving(true);
    setErrorMsg('');

    try {
      await saveCustomer({
        id: editingCustomer?.id,
        name: nameInput.trim(),
        phone: phoneInput.trim(),
        notes: notesInput.trim()
      });
      await loadCustomersData();
      handleCancelForm();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al guardar cliente');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cust: Customer) => {
    const targetIdentifier = cust.id || cust.phone;
    if (!targetIdentifier) return;

    if (!window.confirm(`¿Seguro que deseas eliminar a "${cust.name}" de tus clientes frecuentes?`)) return;

    try {
      await deleteCustomer(targetIdentifier);
      setCustomers(prev => prev.filter(c => {
        if (cust.id && c.id) return c.id !== cust.id;
        return c.phone !== cust.phone;
      }));
      if (editingCustomer && ((cust.id && editingCustomer.id === cust.id) || editingCustomer.phone === cust.phone)) {
        handleCancelForm();
      }
    } catch (err) {
      console.warn('Error eliminando cliente:', err);
    }
  };

  const handleAdjustStamp = async (cust: Customer, delta: number) => {
    if (!cust.id) return;
    setLoyaltyBusyId(cust.id);
    try {
      const updated = await adjustLoyaltyStamps(cust.id, delta);
      setCustomers(prev => prev.map(c => (c.id === cust.id ? { ...c, ...updated } : c)));
    } catch (err: any) {
      alert(err.message || 'No se pudo actualizar los sellos');
    } finally {
      setLoyaltyBusyId(null);
    }
  };

  const handleRedeemReward = async (cust: Customer) => {
    if (!cust.id) return;
    if (!window.confirm(`¿Canjear "${LOYALTY_REWARD_LABEL}" para ${cust.name}? Se descontarán ${LOYALTY_STAMPS_GOAL} sellos.`)) {
      return;
    }
    setLoyaltyBusyId(cust.id);
    try {
      const updated = await redeemLoyaltyReward(cust.id);
      setCustomers(prev => prev.map(c => (c.id === cust.id ? { ...c, ...updated } : c)));
    } catch (err: any) {
      alert(err.message || 'No se pudo canjear el premio');
    } finally {
      setLoyaltyBusyId(null);
    }
  };

  const handleCopyLoyaltyUrl = (cust: Customer) => {
    if (!cust.loyalty_token) return;
    const url = `${window.location.origin}/tarjeta/${cust.loyalty_token}`;
    navigator.clipboard.writeText(url);
    setCopiedLoyaltyId(cust.id || cust.phone);
    setTimeout(() => setCopiedLoyaltyId(null), 2000);
  };

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone.includes(searchTerm)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-dark-900 border border-gold-500/30 rounded-2xl max-w-3xl w-full overflow-hidden shadow-gold-glow my-8 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-700 bg-dark-950">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-gold-500/10 rounded-xl border border-gold-500/20 text-gold-400">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                Catálogo de Clientes Frecuentes
              </h3>
              <p className="text-xs text-slate-400">
                Guarda los datos de tus clientes habituales para generar pedidos en segundos
              </p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-dark-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm">
          
          {/* Top Action Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            {/* Search */}
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por nombre o teléfono..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-dark-950 border border-dark-700 rounded-xl text-slate-100 text-xs focus:outline-none focus:border-gold-400"
              />
            </div>

            {/* Add New Button */}
            {!isCreating && !editingCustomer && (
              <button
                type="button"
                onClick={handleStartCreate}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-gold-400 to-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow-gold-glow-sm hover:from-gold-300 hover:to-amber-400 transition-all"
              >
                <Plus className="w-4 h-4" />
                Agregar Nuevo Cliente
              </button>
            )}
          </div>

          {/* Form for Create / Edit */}
          {(isCreating || editingCustomer) && (
            <form onSubmit={handleSaveCustomer} className="p-4 bg-dark-950 rounded-xl border border-gold-500/30 space-y-4 animate-fadeIn">
              <div className="flex items-center justify-between border-b border-dark-800 pb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gold-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  {isCreating ? 'Registrar Nuevo Cliente' : `Editar Cliente: ${editingCustomer?.name}`}
                </h4>
                <button
                  type="button"
                  onClick={handleCancelForm}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Cancelar
                </button>
              </div>

              {errorMsg && (
                <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-300 text-xs">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: Laura Gómez"
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    className="w-full px-3.5 py-2 bg-dark-900 border border-dark-700 rounded-lg text-slate-100 text-xs focus:border-gold-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-gold-400" />
                    WhatsApp (con clave lada) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: 525512345678"
                    value={phoneInput}
                    onChange={e => setPhoneInput(e.target.value)}
                    className="w-full px-3.5 py-2 bg-dark-900 border border-dark-700 rounded-lg text-slate-100 text-xs font-mono focus:border-gold-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1">
                  <FileText className="w-3 h-3 text-slate-400" />
                  Notas / Preferencias del Cliente (Opcional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Ej: Prefiere horario por la tarde, le gusta lavado especial de gamuza..."
                  value={notesInput}
                  onChange={e => setNotesInput(e.target.value)}
                  className="w-full px-3.5 py-2 bg-dark-900 border border-dark-700 rounded-lg text-slate-100 text-xs focus:border-gold-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleCancelForm}
                  className="px-3 py-1.5 text-xs text-slate-400 hover:text-white bg-dark-800 rounded-lg border border-dark-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-black bg-gold-400 hover:bg-gold-300 rounded-lg shadow-gold-glow-sm disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  {saving ? 'Guardando...' : 'Guardar Cliente'}
                </button>
              </div>
            </form>
          )}

          {/* List of Customers */}
          {loading ? (
            <div className="py-12 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-gold-400" />
              Cargando clientes frecuentes...
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs bg-dark-950 rounded-xl border border-dark-800">
              No se encontraron clientes {searchTerm ? 'para esta búsqueda' : 'registrados aún'}.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredCustomers.map(cust => (
                <div
                  key={cust.id || cust.phone}
                  className="p-4 bg-dark-950 rounded-xl border border-dark-800 hover:border-gold-500/30 transition-all flex flex-col justify-between gap-3 group"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <h4 className="font-bold text-slate-100 text-sm">{cust.name}</h4>
                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(cust)}
                          className="p-1 text-slate-400 hover:text-gold-400 rounded-md hover:bg-dark-800"
                          title="Editar datos de cliente"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cust)}
                          className="p-1 text-slate-400 hover:text-rose-400 rounded-md hover:bg-dark-800"
                          title="Eliminar cliente"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <a
                      href={`https://wa.me/${cust.phone.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-mono text-emerald-400 hover:underline mt-1"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5 fill-emerald-400" />
                      {cust.phone}
                    </a>

                    {cust.notes && (
                      <p className="text-[11px] text-slate-400 mt-2 bg-dark-900 p-2 rounded-lg border border-dark-800 line-clamp-2">
                        {cust.notes}
                      </p>
                    )}

                    {/* Loyalty Card Strip */}
                    {(() => {
                      const stamps = cust.stamps_balance || 0;
                      const hasReward = stamps >= LOYALTY_STAMPS_GOAL;
                      const filled = hasReward ? LOYALTY_STAMPS_GOAL : Math.min(stamps, LOYALTY_STAMPS_GOAL);
                      const isBusy = loyaltyBusyId === cust.id;
                      const isCopied = copiedLoyaltyId === (cust.id || cust.phone);

                      return (
                        <div className="mt-3 p-2.5 rounded-xl bg-dark-900 border border-gold-500/20 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gold-400">
                              <Crown className="w-3 h-3" />
                              Loyalty Card
                            </span>
                            {hasReward ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                <Gift className="w-3 h-3" />
                                Premio listo ({stamps}/{LOYALTY_STAMPS_GOAL})
                              </span>
                            ) : (
                              <span className="text-[11px] font-mono font-bold text-slate-300">
                                {stamps} / {LOYALTY_STAMPS_GOAL} sellos
                              </span>
                            )}
                          </div>

                          {/* 5 mini stamp dots + gift */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              {Array.from({ length: LOYALTY_STAMPS_GOAL }).map((_, i) => (
                                <span
                                  key={i}
                                  className={`w-4 h-4 rounded-md border flex items-center justify-center text-[9px] font-bold ${
                                    i < filled
                                      ? 'bg-gold-400 border-gold-300 text-slate-950'
                                      : 'bg-dark-950 border-dark-700 text-slate-600'
                                  }`}
                                >
                                  {i < filled ? '✓' : i + 1}
                                </span>
                              ))}
                              <span
                                className={`w-4 h-4 rounded-md border flex items-center justify-center ${
                                  hasReward
                                    ? 'bg-emerald-400 border-emerald-300 text-slate-950'
                                    : 'bg-gold-500/10 border-gold-500/30 text-gold-400'
                                }`}
                                title={LOYALTY_REWARD_LABEL}
                              >
                                <Gift className="w-2.5 h-2.5" />
                              </span>
                            </div>

                            {cust.id && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={isBusy || stamps <= 0}
                                  onClick={() => handleAdjustStamp(cust, -1)}
                                  className="p-1 rounded-md bg-dark-950 hover:bg-dark-800 border border-dark-700 text-slate-400 hover:text-rose-400 disabled:opacity-30"
                                  title="Quitar 1 sello"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleAdjustStamp(cust, 1)}
                                  className="p-1 rounded-md bg-dark-950 hover:bg-dark-800 border border-dark-700 text-slate-300 hover:text-gold-400 disabled:opacity-30"
                                  title="Sumar 1 sello manual"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Acciones de Loyalty Card */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-dark-800">
                            {cust.loyalty_token && (
                              <>
                                <a
                                  href={`/tarjeta/${cust.loyalty_token}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-dark-950 hover:bg-dark-800 border border-dark-700 text-[10px] font-semibold text-slate-300 hover:text-gold-400"
                                  title="Abrir tarjeta digital"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  Tarjeta
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleCopyLoyaltyUrl(cust)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-dark-950 hover:bg-dark-800 border border-dark-700 text-[10px] font-semibold text-slate-300 hover:text-gold-400"
                                  title="Copiar enlace de la tarjeta"
                                >
                                  {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                                  {isCopied ? 'Copiado' : 'Link'}
                                </button>
                                <a
                                  href={generateLoyaltyWhatsAppLink(cust)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-[10px] font-semibold text-emerald-400"
                                  title="Enviar Loyalty Card por WhatsApp"
                                >
                                  <WhatsAppIcon className="w-3 h-3 fill-emerald-400" />
                                  Enviar
                                </a>
                              </>
                            )}
                            {hasReward && cust.id && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleRedeemReward(cust)}
                                className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-extrabold disabled:opacity-50"
                              >
                                <Gift className="w-3 h-3" />
                                Canjear (-{LOYALTY_STAMPS_GOAL})
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {onSelectCustomerForNewOrder && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCustomerForNewOrder(cust);
                        onClose();
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-gold-500/10 hover:bg-gold-500/20 text-gold-400 font-bold text-xs rounded-lg border border-gold-500/30 transition-colors mt-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Crear Pedido para {cust.name.split(' ')[0]}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
