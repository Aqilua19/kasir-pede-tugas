import React from 'react';
import { motion } from 'motion/react';
import { CartItem } from '../types';
import { cn } from '../lib/utils';

interface CartViewProps {
  items: CartItem[];
  onRemove: (id: string) => void;
  onCheckout: (paymentMethod: 'Tunai' | 'Transfer') => void;
}

export const CartView: React.FC<CartViewProps> = ({ items, onRemove, onCheckout }) => {
  const [paymentMethod, setPaymentMethod] = React.useState<'Tunai' | 'Transfer'>('Tunai');
  const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const total = subtotal;

  const orderDateFormatted = React.useMemo(() => {
    return new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  }, []);

  const handleCheckout = async (e: React.MouseEvent) => {
    e.preventDefault();
    console.log("[CartView] 'Buy Now' button clicked with method:", paymentMethod);

    if (items.length === 0) {
      console.error("[CartView Error] Can't click 'Buy Now' button successfully. Reason: Cart is empty (No items selected).");
      return;
    }

    try {
      console.log("[CartView] Initiating checkout process...");
      await onCheckout(paymentMethod);
      console.log("[CartView] Checkout process executed successfully.");
    } catch (err) {
      console.error("[CartView Error] Checkout process failed during execution:", err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 pt-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-32">
        <div className="lg:col-span-7 flex flex-col gap-8">
          <section>
            <div className="flex justify-between items-end mb-6">
              <h2 className="font-display text-3xl font-bold text-on-surface tracking-tight">Detail Pesanan</h2>
              <span className="font-bold text-xs text-on-surface-variant uppercase tracking-widest">{orderDateFormatted}</span>
            </div>
            
            <div className="flex flex-col gap-4">
              {items.length === 0 ? (
                <div className="bg-surface-container-low p-12 rounded-3xl text-center border-2 border-dashed border-outline-variant/30 flex flex-col items-center gap-4">
                  <span className="material-symbols-outlined text-6xl text-outline-variant">shopping_basket</span>
                  <p className="font-bold text-on-surface-variant">Keranjang belanja kosong</p>
                </div>
              ) : (
                items.map(item => (
                  <motion.div 
                    layout
                    key={item.id}
                    className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm flex gap-5 items-center border border-outline-variant/30 backdrop-blur-sm"
                  >
                    <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 shadow-sm">
                      <img src={item.image} className="w-full h-full object-cover" alt={item.name} />
                    </div>
                    <div className="flex-grow">
                      <h3 className="font-bold text-on-surface">{item.name}</h3>
                      <p className="text-xs font-medium text-on-surface-variant">Quantity: {item.quantity} pcs</p>
                    </div>
                    <div className="text-right flex flex-col items-end gap-2">
                      <p className="font-display text-lg font-bold text-primary">Rp {Math.round(item.price * item.quantity).toLocaleString('id-ID')}</p>
                      <button 
                        onClick={() => onRemove(item.id)}
                        className="material-symbols-outlined text-on-surface-variant text-xl cursor-pointer hover:text-error transition-colors p-1"
                      >
                        delete
                      </button>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </section>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-8">
          <section className="bg-surface-container p-8 rounded-[2rem] border border-outline-variant/20 shadow-sm">
            <h2 className="font-display text-2xl font-bold text-on-surface mb-8 tracking-tight">Metode Pembayaran</h2>
            <div className="flex flex-col gap-3">
              {[
                { id: 'Tunai', name: 'Tunai (Cash)', color: 'bg-emerald-600', icon: 'payments' },
                { id: 'Transfer', name: 'Transfer Bank', color: 'bg-indigo-600', icon: 'account_balance' },
              ].map(method => {
                const isActive = paymentMethod === method.id;
                return (
                  <button 
                    type="button"
                    key={method.id}
                    onClick={() => setPaymentMethod(method.id as 'Tunai' | 'Transfer')}
                    className={cn(
                      "flex items-center justify-between p-4 bg-surface-container-lowest rounded-2xl cursor-pointer border-2 transition-all group active:scale-[0.98] w-full text-left",
                      isActive 
                        ? "border-primary ring-4 ring-primary/5" 
                        : "border-transparent hover:border-outline-variant"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-white", method.color)}>
                        <span className="material-symbols-outlined text-xl">{method.icon}</span>
                      </div>
                      <span className="font-bold text-on-surface">{method.name}</span>
                    </div>
                    <div className={cn(
                      "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                      isActive ? "border-primary" : "border-outline-variant"
                    )}>
                      {isActive && <div className="w-3 h-3 bg-primary rounded-full" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-10 pt-8 border-t border-outline-variant/30 flex flex-col gap-4">
              <div className="flex justify-between items-center text-on-surface-variant font-medium">
                <span>Subtotal</span>
                <span className="font-bold">Rp {Math.round(subtotal).toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between items-center mt-4 mb-2">
                <span className="font-display text-xl font-bold text-on-surface">Total</span>
                <span className="font-display text-3xl font-black text-primary">Rp {Math.round(total).toLocaleString('id-ID')}</span>
              </div>
            </div>

            <button 
              disabled={items.length === 0}
              onClick={handleCheckout}
              className={`w-full mt-8 bg-primary text-on-primary font-display text-xl font-bold py-5 rounded-[1.25rem] shadow-2xl active:scale-95 transition-all text-center flex items-center justify-center gap-2 cursor-pointer ${
                items.length === 0 ? "opacity-55 grayscale cursor-not-allowed pointer-events-none" : "hover:bg-primary-container"
              }`}
            >
              <span className="material-symbols-outlined">payments</span>
              <span>Buy Now</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};
