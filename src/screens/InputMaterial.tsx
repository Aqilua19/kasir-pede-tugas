import React, { useState, useEffect } from 'react';
import { cn } from '../lib/utils';

interface InputMaterialProps {
  onSave: (m: any) => void;
  onCancel: () => void;
  editMaterial?: any;
}

export const InputMaterial: React.FC<InputMaterialProps> = ({ onSave, onCancel, editMaterial }) => {
  const [name, setName] = useState(editMaterial ? editMaterial.name : '');
  const [quantity, setQuantity] = useState(editMaterial ? editMaterial.quantity.toString() : '');
  const [price, setPrice] = useState(editMaterial ? (editMaterial.price || 0).toString() : '');

  useEffect(() => {
    if (editMaterial) {
      setName(editMaterial.name);
      setQuantity(editMaterial.quantity.toString());
      setPrice((editMaterial.price || 0).toString());
    }
  }, [editMaterial]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPriceStr = price.replace(/[^0-9]/g, '');
    const numPrice = parseInt(cleanPriceStr, 10) || 0;
    const formattedPrice = numPrice > 0 
      ? `Rp ${numPrice.toLocaleString('id-ID')}` 
      : 'Rp 0';

    const newMaterial = {
      id: editMaterial ? editMaterial.id : 'm' + Math.random().toString(36).substring(2, 9),
      name,
      quantity: parseFloat(quantity) || 0,
      status: 'Stok Aman',
      category: formattedPrice,
      price: numPrice,
      image: editMaterial ? (editMaterial.image || '') : ''
    };
    onSave(newMaterial);
    onCancel();
  };

  return (
    <div className="max-w-4xl mx-auto px-6 pt-6 pb-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-8">
        <h2 className="font-display text-3xl font-bold text-primary mb-2">
          {editMaterial ? 'Edit Bahan Baku' : 'Tambah Bahan Baku'}
        </h2>
        <p className="font-medium text-on-surface-variant">
          {editMaterial ? 'Ubah data stok bahan baku Anda.' : 'Tambahkan data stok bahan baku baru.'}
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6 bg-surface-container-lowest p-8 rounded-2xl shadow-xl border border-outline-variant/30">
        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold text-on-surface-variant px-1 uppercase tracking-wider">Nama Bahan</label>
          <input 
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-14 px-4 bg-surface rounded-xl border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary font-medium text-on-surface outline-none"
            placeholder="Contoh: Tepung Terigu Protein Tinggi"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold text-on-surface-variant px-1 uppercase tracking-wider">Jumlah / Stok Saat Ini</label>
          <input 
            type="text"
            required
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full h-14 px-4 bg-surface rounded-xl border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary font-medium text-on-surface outline-none"
            placeholder="Contoh: 250 pcs"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs font-bold text-on-surface-variant px-1 uppercase tracking-wider">Harga Bahan Baku</label>
          <input 
            type="text"
            inputMode="numeric"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ''))}
            className="w-full h-14 px-4 bg-surface rounded-xl border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary font-medium text-on-surface outline-none"
            placeholder="Contoh: 15000"
          />
        </div>

        <div className="pt-4 flex gap-3">
          <button 
            type="button" 
            onClick={onCancel}
            className="flex-1 py-4 bg-surface border border-outline-variant text-on-surface-variant font-bold rounded-xl hover:bg-surface-container-low transition-colors active:scale-95"
          >
            Batal
          </button>
          <button 
            type="submit" 
            className="flex-[2] py-4 bg-primary text-on-primary font-bold rounded-xl shadow-lg hover:bg-primary-container transition-all active:scale-95"
          >
            Simpan Bahan Baku
          </button>
        </div>
      </form>
    </div>
  );
};
