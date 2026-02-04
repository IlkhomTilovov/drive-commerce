import React from 'react';
import { format } from 'date-fns';
import { 
  ArrowUpFromLine, 
  Package, 
  Calendar, 
  FileText, 
  Tag,
  Layers,
  MessageSquare,
  Hash,
  Sparkles,
  TrendingUp
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { formatPrice } from '@/lib/utils';

interface ProductInfo {
  name: string;
  price: number;
  quantity: number;
}

interface StockOutDetails {
  product_id?: string;
  product_sku?: string;
  brand_name?: string;
  category_name?: string;
  document_number?: string | null;
  comment?: string | null;
}

interface StockOutDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stockOut: {
    id: string;
    products: ProductInfo[];
    amount: number;
    created_at: string;
    stock_out_details?: StockOutDetails;
  } | null;
}

export const StockOutDetailModal: React.FC<StockOutDetailModalProps> = ({
  open,
  onOpenChange,
  stockOut,
}) => {
  if (!stockOut) return null;

  const product = stockOut.products[0];
  const details = stockOut.stock_out_details;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 overflow-hidden border-0 shadow-2xl">
        {/* Header with gradient background */}
        <div className="relative bg-gradient-to-br from-orange-500 via-orange-400 to-amber-400 p-6 text-white">
          <div className="absolute inset-0 opacity-50" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='30' height='30' viewBox='0 0 30 30' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='2' cy='2' r='1' fill='white' fill-opacity='0.1'/%3E%3C/svg%3E\")" }} />
          
          <DialogHeader className="relative z-10">
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-3 text-white text-xl font-bold">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm shadow-lg">
                  <ArrowUpFromLine className="h-6 w-6" />
                </div>
                <div>
                  <span className="block">Chiqim tafsiloti</span>
                  <span className="text-sm font-normal text-white/80">Sotuv ma'lumotlari</span>
                </div>
              </DialogTitle>
            </div>
          </DialogHeader>

          {/* Status Badge */}
          <div className="relative z-10 mt-4 flex items-center gap-2">
            <Badge className="bg-white/20 text-white border-white/30 backdrop-blur-sm gap-1.5 px-4 py-1.5 text-sm font-medium hover:bg-white/30 transition-colors">
              <Sparkles className="h-4 w-4" />
              Naqd sotuv
            </Badge>
            <Badge variant="outline" className="bg-white/10 text-white border-white/20 backdrop-blur-sm gap-1.5 px-3 py-1.5 text-sm">
              <TrendingUp className="h-3.5 w-3.5" />
              Muvaffaqiyatli
            </Badge>
          </div>
        </div>

        <div className="p-6 space-y-5 bg-gradient-to-b from-background to-muted/30">
          {/* Product Info Card */}
          <div className="group relative rounded-2xl border bg-card p-5 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            
            <div className="relative flex items-start gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-orange-100 to-orange-50 dark:from-orange-900/30 dark:to-orange-800/20 shadow-sm">
                <Package className="h-7 w-7 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-lg text-foreground leading-tight line-clamp-2">
                  {product?.name}
                </p>
                {details?.product_sku && (
                  <div className="flex items-center gap-1.5 mt-2">
                    <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground font-mono bg-muted/50 px-2 py-0.5 rounded">
                      {details.product_sku}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Brand & Category Tags */}
            {(details?.brand_name || details?.category_name) && (
              <div className="relative flex flex-wrap gap-2 mt-4 pt-4 border-t border-border/50">
                {details?.brand_name && (
                  <Badge variant="secondary" className="gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 border-0">
                    <Tag className="h-3.5 w-3.5" />
                    {details.brand_name}
                  </Badge>
                )}
                {details?.category_name && (
                  <Badge variant="secondary" className="gap-1.5 px-3 py-1 bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300 border-0">
                    <Layers className="h-3.5 w-3.5" />
                    {details.category_name}
                  </Badge>
                )}
              </div>
            )}
          </div>

          {/* Quantity and Price Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="group relative rounded-xl border bg-card p-4 text-center shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <p className="relative text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Miqdor</p>
              <p className="relative text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                {product?.quantity}
              </p>
              <p className="relative text-xs text-muted-foreground mt-1">dona</p>
            </div>
            <div className="group relative rounded-xl border bg-card p-4 text-center shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <p className="relative text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Narxi</p>
              <p className="relative text-xl font-bold text-foreground">
                {formatPrice(product?.price || 0)}
              </p>
              <p className="relative text-xs text-muted-foreground mt-1">birlik</p>
            </div>
          </div>

          {/* Total Amount - Hero Section */}
          <div className="relative rounded-2xl overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-orange-500 via-orange-400 to-amber-400" />
            <div className="absolute inset-0" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='2' cy='2' r='1' fill='white' fill-opacity='0.1'/%3E%3C/svg%3E\")" }} />
            <div className="relative p-6 text-center text-white">
              <p className="text-sm font-medium text-white/80 uppercase tracking-wider mb-2">
                Jami summa
              </p>
              <p className="text-4xl font-bold tracking-tight">
                {formatPrice(stockOut.amount)}
              </p>
            </div>
          </div>

          {/* Date Info */}
          <div className="flex items-center justify-center gap-2.5 py-2 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground bg-muted/50 px-4 py-2 rounded-full">
              <Calendar className="h-4 w-4 text-orange-500" />
              <span>Chiqim sanasi:</span>
              <span className="font-semibold text-foreground">
                {format(new Date(stockOut.created_at), 'dd.MM.yyyy HH:mm')}
              </span>
            </div>
          </div>

          {/* Additional Info */}
          {(details?.document_number || details?.comment) && (
            <div className="space-y-3">
              <Separator className="bg-border/50" />
              
              {details?.document_number && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border/50">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                    <FileText className="h-4.5 w-4.5 text-slate-600 dark:text-slate-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Hujjat raqami</p>
                    <p className="font-mono font-semibold text-foreground">{details.document_number}</p>
                  </div>
                </div>
              )}

              {details?.comment && (
                <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-50/50 dark:bg-amber-900/10 border border-amber-200/50 dark:border-amber-800/30">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
                    <MessageSquare className="h-4.5 w-4.5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-amber-700/70 dark:text-amber-400/70 mb-0.5">Izoh</p>
                    <p className="text-sm text-amber-900 dark:text-amber-200">{details.comment}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
