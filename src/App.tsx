import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { View, Role, CartItem, Product } from './types';
import { TopBar } from './components/TopBar';
import { NavBar } from './components/NavBar';
import { RoleSelection } from './components/RoleSelection';
import { Catalog } from './screens/Catalog';
import { Dashboard } from './screens/Dashboard';
import { TransactionsView } from './screens/TransactionsView';
import { StockManagement } from './screens/StockManagement';
import { InputStock } from './screens/InputStock';
import { InputMaterial } from './screens/InputMaterial';
import { CartView } from './screens/CartView';
import { ReceiptView } from './screens/ReceiptView';
import { AccountView } from './screens/AccountView';
import { AiChat } from './components/AiChat';
import { useFirebase } from './contexts/FirebaseContext';
import { Transaction } from './types';

export default function App() {
  const { 
    loading,
    products, materials: rawMaterials, transactions, profile,
    addProduct, addMaterial, deleteProduct, deleteMaterial, updateStock, createTransaction, updateProfile, resetDatabase
  } = useFirebase();

  const [role, setRole] = React.useState<Role>(null);
  const [view, setView] = React.useState<View>('ROLE_SELECTION');
  const [cart, setCart] = React.useState<CartItem[]>([]);
  const [isChatOpen, setIsChatOpen] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);
  const [lastTransactionId, setLastTransactionId] = React.useState<string | null>(null);
  const [editingProduct, setEditingProduct] = React.useState<Product | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = React.useState<'Tunai' | 'Transfer'>('Tunai');
  const [editingMaterial, setEditingMaterial] = React.useState<any | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  const handleRoleSelect = (selectedRole: Role) => {
    setRole(selectedRole);
    setView(selectedRole === 'OWNER' ? 'DASHBOARD' : 'POS');
  };

  const onAddProduct = async (newProduct: Product) => {
    await addProduct(newProduct);
    showToast(`Produk "${newProduct.name}" berhasil disimpan!`);
  };

  const onAddMaterial = async (newMaterial: any) => {
    await addMaterial(newMaterial);
    showToast(`Bahan "${newMaterial.name}" berhasil disimpan!`);
  };

  const onCheckout = async (paymentMethod: 'Tunai' | 'Transfer' = 'Tunai') => {
    setSelectedPaymentMethod(paymentMethod);
    const totalAmount = Math.round(cart.reduce((acc, item) => acc + (item.price * item.quantity), 0));
    const totalItems = cart.reduce((acc, item) => acc + item.quantity, 0);
    
    const idSeed = Math.random().toString(36).substring(2, 7).toUpperCase();
    const newTx: Transaction = {
      id: `OK-${idSeed}`,
      date: new Date().toISOString(),
      items: totalItems,
      amount: totalAmount,
      status: 'COMPLETED',
      type: 'sale',
      paymentMethod
    };

    console.log("[App.tsx] Initiating non-blocking checkout for transaction ID:", newTx.id, "with method:", paymentMethod);
    // Submit transaction in background (do not await)
    createTransaction({ ...newTx, cartItems: cart }).catch(err => {
      console.warn("[App.tsx] Non-blocking exception during background Firestore createTransaction:", err);
    });

    // Always transition to the receipt view instantly so the cashier/user never gets stuck on any network latency!
    setLastTransactionId(newTx.id);
    setView('RECEIPT');
  };

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const clearCart = () => setCart([]);

  const handleBack = () => {
    if (view === 'INPUT_STOCK' || view === 'INPUT_MATERIAL' || view === 'EDIT_STOCK' || view === 'EDIT_MATERIAL') {
      setView('STOCK');
      setEditingProduct(null);
      setEditingMaterial(null);
    }
    else if (view === 'TRANSACTIONS') setView('DASHBOARD');
    else if (view === 'CART') setView('POS');
    else if (view === 'RECEIPT') setView('POS');
    else if (view === 'DASHBOARD' || view === 'POS' || view === 'STOCK' || view === 'ACCOUNT') {
      setView('ROLE_SELECTION');
      setRole(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-on-surface-variant font-medium">Memuat sistem...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <TopBar view={view} role={role} onBack={handleBack} />
      
      <main className="flex-1 pb-20 relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {view === 'ROLE_SELECTION' && <RoleSelection onSelect={handleRoleSelect} />}
            {view === 'DASHBOARD' && (
              <Dashboard 
                transactions={transactions}
                onViewAll={() => setView('TRANSACTIONS')} 
              />
            )}
            {view === 'TRANSACTIONS' && <TransactionsView transactions={transactions} />}
            {view === 'STOCK' && (
              <StockManagement 
                materials={rawMaterials} 
                products={products} 
                onAdd={(type) => setView(type === 'products' ? 'INPUT_STOCK' : 'INPUT_MATERIAL')} 
                onUpdateStock={updateStock}
                onDelete={(type, id) => type === 'products' ? deleteProduct(id) : deleteMaterial(id)}
                onEditProduct={(product) => {
                  setEditingProduct(product);
                  setView('EDIT_STOCK');
                }}
                onEditMaterial={(material) => {
                  setEditingMaterial(material);
                  setView('EDIT_MATERIAL');
                }}
              />
            )}
            {view === 'INPUT_STOCK' && (
              <InputStock 
                onSave={onAddProduct}
                onCancel={() => setView('STOCK')} 
              />
            )}
            {view === 'EDIT_STOCK' && (
              <InputStock 
                onSave={onAddProduct}
                onCancel={() => {
                  setView('STOCK');
                  setEditingProduct(null);
                }}
                editProduct={editingProduct || undefined}
              />
            )}
            {view === 'INPUT_MATERIAL' && (
              <InputMaterial
                onSave={onAddMaterial}
                onCancel={() => setView('STOCK')}
              />
            )}
            {view === 'EDIT_MATERIAL' && (
              <InputMaterial
                onSave={onAddMaterial}
                onCancel={() => {
                  setView('STOCK');
                  setEditingMaterial(null);
                }}
                editMaterial={editingMaterial || undefined}
              />
            )}
            {view === 'POS' && (
              <Catalog 
                products={products}
                onAdd={addToCart} 
                cartCount={cart.reduce((acc, item) => acc + item.quantity, 0)} 
                onCartOpen={() => setView('CART')} 
              />
            )}
            {view === 'CART' && (
              <CartView 
                items={cart} 
                onRemove={removeFromCart} 
                onCheckout={onCheckout} 
              />
            )}
            {view === 'RECEIPT' && (
              <ReceiptView 
                items={cart}
                transactionId={lastTransactionId || undefined}
                paymentMethod={selectedPaymentMethod}
                onBack={() => { setView('POS'); clearCart(); setLastTransactionId(null); }} 
              />
            )}
            {view === 'ACCOUNT' && (
              <AccountView 
                profile={profile}
                onUpdateProfile={updateProfile}
                onExit={() => { 
                  setRole(null); 
                  setView('ROLE_SELECTION'); 
                }} 
                onSupportClick={() => setIsChatOpen(true)}
                onResetDatabase={async () => {
                  await resetDatabase();
                  showToast("Database berhasil di-reset!");
                }}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <NavBar currentView={view} role={role} onViewChange={setView} />
      
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: 50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, scale: 0.95, x: '-50%' }}
            className="fixed bottom-24 left-1/2 z-[60] bg-on-surface text-surface px-6 py-4 rounded-2xl shadow-2xl font-bold flex items-center gap-3 min-w-[300px]"
          >
            <span className="material-symbols-outlined text-primary-fixed">check_circle</span>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Customer Service */}
      {role && <AiChat isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} />}
    </div>
  );
}
