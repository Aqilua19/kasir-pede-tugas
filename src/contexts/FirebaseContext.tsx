import React from 'react';
import { 
  collection, 
  onSnapshot, 
  updateDoc, 
  deleteDoc, 
  doc, 
  setDoc,
  query,
  orderBy,
  getDoc,
  getDocs
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Product, Transaction } from '../types';

interface FirebaseContextType {
  loading: boolean;
  products: Product[];
  materials: any[];
  transactions: Transaction[];
  profile: any;
  updateProfile: (data: any) => Promise<void>;
  addProduct: (product: Product) => Promise<void>;
  addMaterial: (material: any) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  deleteMaterial: (id: string) => Promise<void>;
  updateStock: (id: string, stock: number) => Promise<void>;
  createTransaction: (tx: Transaction & { cartItems: any[] }) => Promise<void>;
  resetDatabase: () => Promise<void>;
}

const FirebaseContext = React.createContext<FirebaseContextType | null>(null);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = React.useState(true);
  const [products, setProducts] = React.useState<Product[]>([]);
  const [materials, setMaterials] = React.useState<any[]>([]);
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [profile, setProfile] = React.useState<any>(null);

  const isResettingRef = React.useRef(false);

  // Sync Data (Always sync in background)
  React.useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'products'), (snapshot) => {
      if (isResettingRef.current) {
        setProducts([]);
        return;
      }
      const data = snapshot.docs.map(doc => {
        const d = doc.data();
        return {
          id: doc.id,
          ...d
        } as Product;
      });
      // Sort in-memory by name to prevent index issues
      data.sort((a, b) => a.name.localeCompare(b.name));
      setProducts(data);
      setLoading(false);
    }, (err) => console.warn("Sync products error:", err));
    return unsubscribe;
  }, []);

  React.useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'materials'), (snapshot) => {
      if (isResettingRef.current) {
        setMaterials([]);
        return;
      }
      const data = snapshot.docs.map(doc => {
        const d = doc.data();
        return {
          id: doc.id,
          ...d
        };
      });
      setMaterials(data);
    }, (err) => console.warn("Sync materials error:", err));
    return unsubscribe;
  }, []);

  React.useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'transactions'), (snapshot) => {
      if (isResettingRef.current) {
        setTransactions([]);
        return;
      }
      const data = snapshot.docs.map(doc => {
        const d = doc.data();
        return {
          id: doc.id,
          ...d
        } as Transaction;
      });
      // Sort in-memory by date descending to prevent index issues
      data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setTransactions(data);
    }, (err) => console.warn("Sync transactions error:", err));
    return unsubscribe;
  }, []);

  React.useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'settings', 'profile'), (snapshot) => {
      if (snapshot.exists()) {
        setProfile(snapshot.data());
      }
    }, (err) => console.warn("Sync profile error:", err));
    return unsubscribe;
  }, []);

  const addProduct = async (product: Product) => {
    try {
      // Instantly update local state to avoid latency
      setProducts(prev => {
        const idMatched = prev.findIndex(p => p.id === product.id);
        if (idMatched > -1) {
          const updated = [...prev];
          updated[idMatched] = product;
          return updated;
        }
        const updated = [...prev, product];
        updated.sort((a, b) => a.name.localeCompare(b.name));
        return updated;
      });
      await setDoc(doc(db, 'products', product.id), product);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `products/${product.id}`);
    }
  };

  const addMaterial = async (material: any) => {
    try {
      const existingMaterial = materials.find(m => m.id === material.id);
      
      let txId = existingMaterial?.associatedTxId;
      let existingTx = transactions.find(t => t.id === txId);
      
      if (!existingTx) {
        existingTx = transactions.find(t => t.type === 'restock' && (t as any).materialId === material.id);
        if (existingTx) {
          txId = existingTx.id;
        }
      }
      
      const expenseAmount = (material.price || 0) * (material.quantity || 1);
      
      let finalTx: Transaction;
      if (existingTx) {
        finalTx = {
          ...existingTx,
          items: Math.round(material.quantity || 1),
          amount: expenseAmount,
        };
      } else {
        const finalTxId = txId || `EXP-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
        txId = finalTxId;
        finalTx = {
          id: finalTxId,
          date: new Date().toISOString(),
          items: Math.round(material.quantity || 1),
          amount: expenseAmount,
          status: 'OUTFLOW',
          type: 'restock',
          paymentMethod: 'Tunai'
        };
      }

      (finalTx as any).materialId = material.id;
      const updatedMaterial = {
        ...material,
        associatedTxId: txId
      };

      // Instantly update local materials state
      setMaterials(prev => {
        const matchedIndex = prev.findIndex(m => m.id === updatedMaterial.id);
        if (matchedIndex > -1) {
          const updated = [...prev];
          updated[matchedIndex] = updatedMaterial;
          return updated;
        }
        return [...prev, updatedMaterial];
      });

      // Instantly update local transactions state
      setTransactions(prev => {
        const index = prev.findIndex(t => t.id === finalTx.id);
        if (index > -1) {
          const updated = [...prev];
          updated[index] = finalTx;
          return updated;
        }
        const updated = [finalTx, ...prev];
        updated.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        return updated;
      });

      // Commit to Firestore in background
      Promise.all([
        setDoc(doc(db, 'materials', updatedMaterial.id), updatedMaterial),
        setDoc(doc(db, 'transactions', txId), finalTx)
      ]).catch(dbErr => {
        console.error("[FirebaseContext Warning] Firestore background write for materials/transactions failed:", dbErr);
      });

    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `materials/${material.id}`);
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      // Instantly update local state to avoid latency
      setProducts(prev => prev.filter(p => p.id !== id));
      await deleteDoc(doc(db, 'products', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
    }
  };

  const deleteMaterial = async (id: string) => {
    try {
      // Instantly update local state to avoid latency
      setMaterials(prev => prev.filter(m => m.id !== id));
      await deleteDoc(doc(db, 'materials', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `materials/${id}`);
    }
  };

  const updateStock = async (id: string, stock: number) => {
    try {
      // Instantly update local state to avoid latency
      setProducts(prev => prev.map(p => p.id === id ? { ...p, stock } : p));
      await updateDoc(doc(db, 'products', id), { stock });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `products/${id}`);
    }
  };

  const createTransaction = async (tx: Transaction & { cartItems: any[] }) => {
    try {
      // Fix: strip '#' prefix from tx.id if it exists to prevent browser URL-fragment routing issues in Firestore SDK
      const safeTxId = tx.id.startsWith('#') ? tx.id.substring(1) : tx.id;
      const dbTx = { ...tx, id: safeTxId };

      console.log("[FirebaseContext] Initiating write to Firestore for safe ID:", safeTxId);
      
      // Instantly update local transactions state to avoid latency
      setTransactions(prev => {
        if (prev.some(t => t.id === safeTxId)) return prev;
        const updated = [dbTx, ...prev];
        updated.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        return updated;
      });

      // Perform setDoc asynchronously in background (do not await)
      setDoc(doc(db, 'transactions', safeTxId), dbTx)
        .then(() => {
          console.log("[FirebaseContext] Transaction saved successfully to Firestore in background.");
        })
        .catch(dbErr => {
          console.error("[FirebaseContext Warning] setDoc failed in background:", dbErr);
        });
      
      // Batch stock updates using locally synced products state to ensure offline resilience and fast response time
      if (tx.cartItems && Array.isArray(tx.cartItems)) {
        for (const item of tx.cartItems) {
          if (item && item.id) {
            try {
              const product = products.find(p => p.id === item.id);
              if (product) {
                const currentStock = product.stock || 0;
                const newQuantity = item.quantity || 0;
                const newStock = Math.max(0, currentStock - newQuantity);
                
                // Instantly update local products state
                setProducts(prev => prev.map(p => p.id === item.id ? { ...p, stock: newStock } : p));

                const productRef = doc(db, 'products', item.id);
                // Perform updateDoc asynchronously in background (do not await)
                updateDoc(productRef, { stock: newStock })
                  .then(() => {
                    console.log(`[FirebaseContext] Updated stock for product ${item.id} to ${newStock} in background.`);
                  })
                  .catch(stockErr => {
                    console.error(`[FirebaseContext Warning] Stock update failed for product ${item.id}:`, stockErr);
                  });
              } else {
                console.warn(`[FirebaseContext] Product with ID ${item.id} not found locally in products state, skipping stock update.`);
              }
            } catch (stockErr) {
              console.error(`[FirebaseContext Warning] Stock update failed for product ${item.id}:`, stockErr);
            }
          } else {
            console.error("[FirebaseContext Warning] Cart item is missing an ID:", item);
          }
        }
      }
    } catch (err) {
      console.error("[FirebaseContext Error] Failed during createTransaction routine:", err);
    }
  };

  const updateProfile = async (data: any) => {
    try {
      setProfile(data);
      await setDoc(doc(db, 'settings', 'profile'), data);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/profile');
    }
  };

  const resetDatabase = async () => {
    try {
      isResettingRef.current = true;
      
      // Optimistically clear local states first to make UI snappy
      setProducts([]);
      setMaterials([]);
      setTransactions([]);

      const promises: Promise<any>[] = [];

      // Fetch and delete all products in the database
      const productsSnapshot = await getDocs(collection(db, 'products'));
      productsSnapshot.forEach(d => {
        promises.push(deleteDoc(doc(db, 'products', d.id)));
      });

      // Fetch and delete all materials in the database
      const materialsSnapshot = await getDocs(collection(db, 'materials'));
      materialsSnapshot.forEach(d => {
        promises.push(deleteDoc(doc(db, 'materials', d.id)));
      });

      // Fetch and delete all transactions in the database
      const transactionsSnapshot = await getDocs(collection(db, 'transactions'));
      transactionsSnapshot.forEach(d => {
        promises.push(deleteDoc(doc(db, 'transactions', d.id)));
      });

      await Promise.all(promises);
      console.log("[FirebaseContext] Database has been completely reset from server.");
    } catch (err) {
      console.error("[FirebaseContext Error] Reset database failure:", err);
      throw err;
    } finally {
      isResettingRef.current = false;
    }
  };

  return (
    <FirebaseContext.Provider value={{
      loading,
      products, materials, transactions, profile,
      updateProfile, addProduct, addMaterial,
      deleteProduct, deleteMaterial, updateStock, createTransaction,
      resetDatabase
    }}>
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const context = React.useContext(FirebaseContext);
  if (!context) throw new Error('useFirebase must be used within FirebaseProvider');
  return context;
}
