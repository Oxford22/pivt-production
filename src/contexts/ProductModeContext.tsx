import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type ProductMode = 'ma-payouts' | 'general-disbursements';

interface ProductModeContextType {
  mode: ProductMode;
  setMode: (mode: ProductMode) => void;
}

const ProductModeContext = createContext<ProductModeContextType | undefined>(undefined);

export function ProductModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ProductMode>(() => {
    const stored = localStorage.getItem('pivt-product-mode');
    return (stored as ProductMode) || 'ma-payouts';
  });

  useEffect(() => {
    localStorage.setItem('pivt-product-mode', mode);
  }, [mode]);

  return (
    <ProductModeContext.Provider value={{ mode, setMode }}>
      {children}
    </ProductModeContext.Provider>
  );
}

export function useProductMode() {
  const context = useContext(ProductModeContext);
  if (!context) {
    throw new Error('useProductMode must be used within a ProductModeProvider');
  }
  return context;
}
