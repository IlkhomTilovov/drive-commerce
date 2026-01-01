import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { toast } from 'sonner';
import { useLanguage } from './LanguageContext';

export interface CartItem {
  id: string;
  productId: string;
  name_uz: string;
  name_ru: string;
  name_en: string;
  slug: string;
  sku: string;
  price: number;
  quantity: number;
  image: string | null;
  brandName_uz?: string;
  brandName_ru?: string;
  brandName_en?: string;
  inStock: boolean;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (item: Omit<CartItem, 'id' | 'quantity'>, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getItemQuantity: (productId: string) => number;
  totalItems: number;
  totalPrice: number;
  isInCart: (productId: string) => boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'autoparts_cart';

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { language } = useLanguage();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load cart from localStorage on mount
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        const parsedCart = JSON.parse(savedCart);
        if (Array.isArray(parsedCart)) {
          setItems(parsedCart);
        }
      }
    } catch (error) {
      console.error('Error loading cart from localStorage:', error);
    } finally {
      setIsInitialized(true);
    }
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    if (isInitialized) {
      try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
      } catch (error) {
        console.error('Error saving cart to localStorage:', error);
      }
    }
  }, [items, isInitialized]);

  const messages = {
    added: {
      uz: "Savatga qo'shildi",
      ru: 'Добавлено в корзину',
      en: 'Added to cart',
    },
    updated: {
      uz: 'Savat yangilandi',
      ru: 'Корзина обновлена',
      en: 'Cart updated',
    },
    removed: {
      uz: "Savatdan o'chirildi",
      ru: 'Удалено из корзины',
      en: 'Removed from cart',
    },
    cleared: {
      uz: 'Savat tozalandi',
      ru: 'Корзина очищена',
      en: 'Cart cleared',
    },
    outOfStock: {
      uz: 'Mahsulot mavjud emas',
      ru: 'Товар отсутствует',
      en: 'Product out of stock',
    },
  };

  const addToCart = useCallback((item: Omit<CartItem, 'id' | 'quantity'>, quantity: number = 1) => {
    if (!item.inStock) {
      toast.error(messages.outOfStock[language]);
      return;
    }

    setItems(prevItems => {
      const existingItem = prevItems.find(i => i.productId === item.productId);
      
      if (existingItem) {
        // Update quantity
        const newQuantity = existingItem.quantity + quantity;
        toast.success(messages.updated[language]);
        return prevItems.map(i =>
          i.productId === item.productId
            ? { ...i, quantity: newQuantity }
            : i
        );
      } else {
        // Add new item
        const newItem: CartItem = {
          ...item,
          id: `cart_${item.productId}_${Date.now()}`,
          quantity,
        };
        toast.success(messages.added[language]);
        return [...prevItems, newItem];
      }
    });
  }, [language, messages]);

  const removeFromCart = useCallback((productId: string) => {
    setItems(prevItems => prevItems.filter(item => item.productId !== productId));
    toast.success(messages.removed[language]);
  }, [language, messages]);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity < 1) {
      removeFromCart(productId);
      return;
    }

    setItems(prevItems =>
      prevItems.map(item =>
        item.productId === productId
          ? { ...item, quantity }
          : item
      )
    );
  }, [removeFromCart]);

  const clearCart = useCallback(() => {
    setItems([]);
    toast.success(messages.cleared[language]);
  }, [language, messages]);

  const getItemQuantity = useCallback((productId: string): number => {
    const item = items.find(i => i.productId === productId);
    return item?.quantity || 0;
  }, [items]);

  const isInCart = useCallback((productId: string): boolean => {
    return items.some(item => item.productId === productId);
  }, [items]);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return (
    <CartContext.Provider value={{
      items,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      getItemQuantity,
      totalItems,
      totalPrice,
      isInCart,
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
