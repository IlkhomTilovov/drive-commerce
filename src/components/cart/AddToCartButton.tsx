import React from 'react';
import { ShoppingCart, Plus, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCart, CartItem } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

interface AddToCartButtonProps {
  product: {
    id: string;
    name_uz: string;
    name_ru: string;
    name_en: string;
    slug: string;
    sku: string;
    selling_price: number;
    in_stock: boolean;
    images?: string[] | null;
    brand?: {
      name_uz: string;
      name_ru: string;
      name_en: string;
    } | null;
  };
  variant?: 'default' | 'icon' | 'full';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
}

export const AddToCartButton: React.FC<AddToCartButtonProps> = ({
  product,
  variant = 'default',
  size = 'default',
  className,
}) => {
  const { addToCart, isInCart, getItemQuantity } = useCart();
  const { language } = useLanguage();

  const inCart = isInCart(product.id);
  const quantity = getItemQuantity(product.id);

  const texts = {
    addToCart: { uz: 'Savatga', ru: 'В корзину', en: 'Add to Cart' },
    inCart: { uz: 'Savatda', ru: 'В корзине', en: 'In Cart' },
    outOfStock: { uz: 'Mavjud emas', ru: 'Нет в наличии', en: 'Out of Stock' },
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const cartItem: Omit<CartItem, 'id' | 'quantity'> = {
      productId: product.id,
      name_uz: product.name_uz,
      name_ru: product.name_ru,
      name_en: product.name_en,
      slug: product.slug,
      sku: product.sku,
      price: product.selling_price,
      image: product.images?.[0] || null,
      brandName_uz: product.brand?.name_uz,
      brandName_ru: product.brand?.name_ru,
      brandName_en: product.brand?.name_en,
      inStock: product.in_stock,
    };

    addToCart(cartItem);
  };

  if (!product.in_stock) {
    if (variant === 'icon') {
      return (
        <Button
          size="icon"
          variant="outline"
          disabled
          className={cn('opacity-50', className)}
        >
          <ShoppingCart className="h-4 w-4" />
        </Button>
      );
    }

    return (
      <Button
        disabled
        variant="secondary"
        size={size}
        className={cn('opacity-50', className)}
      >
        {texts.outOfStock[language]}
      </Button>
    );
  }

  if (variant === 'icon') {
    return (
      <Button
        size="icon"
        variant={inCart ? 'default' : 'outline'}
        onClick={handleAddToCart}
        className={cn(
          'transition-colors',
          inCart 
            ? 'bg-primary text-primary-foreground' 
            : 'hover:border-primary hover:bg-primary hover:text-primary-foreground',
          className
        )}
      >
        {inCart ? (
          <Check className="h-4 w-4" />
        ) : (
          <Plus className="h-4 w-4" />
        )}
      </Button>
    );
  }

  if (variant === 'full') {
    return (
      <Button
        onClick={handleAddToCart}
        size={size}
        className={cn(
          'gap-2',
          inCart ? 'bg-primary' : 'bg-gradient-primary',
          className
        )}
      >
        {inCart ? (
          <>
            <Check className="h-4 w-4" />
            {texts.inCart[language]} ({quantity})
          </>
        ) : (
          <>
            <ShoppingCart className="h-4 w-4" />
            {texts.addToCart[language]}
          </>
        )}
      </Button>
    );
  }

  return (
    <Button
      onClick={handleAddToCart}
      size={size}
      variant={inCart ? 'default' : 'outline'}
      className={cn(
        'gap-2',
        inCart && 'bg-primary text-primary-foreground',
        className
      )}
    >
      {inCart ? (
        <>
          <Check className="h-4 w-4" />
          {texts.inCart[language]}
        </>
      ) : (
        <>
          <ShoppingCart className="h-4 w-4" />
          {texts.addToCart[language]}
        </>
      )}
    </Button>
  );
};
