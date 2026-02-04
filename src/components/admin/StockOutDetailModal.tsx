import React from 'react';
import { format } from 'date-fns';
import { 
  ArrowUpFromLine, 
  Package, 
  Calendar, 
  DollarSign, 
  FileText, 
  Tag,
  Layers,
  MessageSquare
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { formatPrice } from '@/hooks/useUnifiedDashboard';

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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-orange-600">
            <ArrowUpFromLine className="h-5 w-5" />
            Chiqim tafsiloti
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Status Badge */}
          <div className="flex justify-center">
            <Badge className="bg-orange-500/10 text-orange-600 border-orange-500/50 gap-1 px-4 py-2">
              <DollarSign className="h-4 w-4" />
              Naqd sotuv
            </Badge>
          </div>

          {/* Product Info Card */}
          <div className="rounded-lg border bg-muted/50 p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/20">
                <Package className="h-5 w-5 text-orange-600" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-lg">{product?.name}</p>
                {details?.product_sku && (
                  <p className="text-sm text-muted-foreground font-mono">
                    SKU: {details.product_sku}
                  </p>
                )}
              </div>
            </div>

            {/* Brand & Category */}
            {(details?.brand_name || details?.category_name) && (
              <div className="flex flex-wrap gap-2">
                {details?.brand_name && (
                  <Badge variant="outline" className="gap-1">
                    <Tag className="h-3 w-3" />
                    {details.brand_name}
                  </Badge>
                )}
                {details?.category_name && (
                  <Badge variant="outline" className="gap-1">
                    <Layers className="h-3 w-3" />
                    {details.category_name}
                  </Badge>
                )}
              </div>
            )}
          </div>

          <Separator />

          {/* Quantity and Price Details */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border p-3 text-center">
              <p className="text-xs text-muted-foreground mb-1">Miqdor</p>
              <p className="text-2xl font-bold text-orange-600">{product?.quantity}</p>
              <p className="text-xs text-muted-foreground">dona</p>
            </div>
            <div className="rounded-lg border p-3 text-center">
              <p className="text-xs text-muted-foreground mb-1">Narxi</p>
              <p className="text-lg font-bold">{formatPrice(product?.price || 0)}</p>
              <p className="text-xs text-muted-foreground">birlik</p>
            </div>
          </div>

          {/* Total Amount */}
          <div className="rounded-lg bg-orange-500/10 border border-orange-500/30 p-4 text-center">
            <p className="text-sm text-muted-foreground mb-1">Jami summa</p>
            <p className="text-3xl font-bold text-orange-600">
              {formatPrice(stockOut.amount)}
            </p>
          </div>

          {/* Date */}
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>Chiqim sanasi: {format(new Date(stockOut.created_at), 'dd.MM.yyyy HH:mm')}</span>
          </div>

          {/* Document Number */}
          {details?.document_number && (
            <div className="flex items-center gap-2 text-sm bg-muted/50 rounded-lg p-3">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Hujjat raqami:</span>
              <span className="font-mono font-medium">{details.document_number}</span>
            </div>
          )}

          {/* Comment */}
          {details?.comment && (
            <div className="flex items-start gap-2 text-sm bg-muted/50 rounded-lg p-3">
              <MessageSquare className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <span className="text-muted-foreground">Izoh: </span>
                <span>{details.comment}</span>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
