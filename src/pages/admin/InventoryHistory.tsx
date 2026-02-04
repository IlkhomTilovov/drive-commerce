import React, { useState, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { 
  ArrowDownToLine, 
  ArrowUpFromLine, 
  Search, 
  Loader2, 
  Download, 
  FileSpreadsheet,
  FileText,
  X,
  Filter,
  RotateCcw,
  Eye,
  Calendar
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatPrice, cn } from '@/lib/utils';
import { format } from 'date-fns';
import { uz } from 'date-fns/locale';

const ITEMS_PER_PAGE = 15;

const reasonInLabels: Record<string, string> = {
  supplier_purchase: 'Yetkazib beruvchidan xarid',
  returned_product: 'Qaytarilgan mahsulot',
  warehouse_refill: 'Ombor to\'ldirish',
  inventory_adjustment: 'Inventarizatsiya',
  other: 'Boshqa',
};

const reasonOutLabels: Record<string, string> = {
  sale: 'Sotish',
  damaged: 'Shikastlangan',
  transfer: "O'tkazma",
  other: 'Boshqa',
};

interface StockMovement {
  id: string;
  created_at: string;
  stock_date: string | null;
  movement_type: 'in' | 'out';
  quantity: number;
  purchase_price: number | null;
  selling_price: number | null;
  total_amount: number | null;
  paid_amount: number | null;
  remaining_debt: number | null;
  payment_status: string | null;
  reason: string | null;
  reason_in: string | null;
  supplier: string | null;
  document_number: string | null;
  comment: string | null;
  product_id: string;
  product: {
    name_uz: string;
    sku: string;
    quantity: number;
    brand: { name_uz: string } | null;
    category: { name_uz: string } | null;
  } | null;
}

const InventoryHistory: React.FC = () => {
  // Filter states
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [reasonFilter, setReasonFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);
  
  // UI states
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedMovement, setSelectedMovement] = useState<StockMovement | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Fetch brands
  const { data: brands } = useQuery({
    queryKey: ['brands-filter'],
    queryFn: async () => {
      const { data } = await supabase
        .from('brands')
        .select('id, name_uz')
        .eq('is_active', true)
        .order('name_uz');
      return data || [];
    },
  });

  // Fetch categories based on brand
  const { data: categories } = useQuery({
    queryKey: ['categories-filter', brandFilter],
    queryFn: async () => {
      let query = supabase
        .from('categories')
        .select('id, name_uz, brand_id')
        .eq('is_active', true)
        .order('name_uz');
      
      if (brandFilter && brandFilter !== 'all') {
        query = query.eq('brand_id', brandFilter);
      }
      
      const { data } = await query;
      return data || [];
    },
  });

  // Fetch stock movements
  const { data: movements, isLoading } = useQuery({
    queryKey: ['stock-movements-full'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stock_movements')
        .select(`
          *,
          product:products(
            name_uz, sku, quantity,
            brand:brands(name_uz),
            category:categories(name_uz)
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as StockMovement[];
    },
  });

  // Filtered movements
  const filteredMovements = useMemo(() => {
    if (!movements) return [];

    return movements.filter(m => {
      // Search filter
      if (search) {
        const searchLower = search.toLowerCase();
        const matchesSearch = 
          m.product?.name_uz?.toLowerCase().includes(searchLower) ||
          m.product?.sku?.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Type filter
      if (typeFilter !== 'all' && m.movement_type !== typeFilter) {
        return false;
      }

      // Brand filter
      if (brandFilter !== 'all') {
        const productBrand = movements.find(mv => mv.id === m.id);
        // Check via category's brand
        const category = categories?.find(c => 
          c.id === (m.product as any)?.category_id
        );
        if (category && category.brand_id !== brandFilter) return false;
      }

      // Reason filter
      if (reasonFilter !== 'all') {
        const movementReason = m.movement_type === 'in' ? m.reason_in : m.reason;
        if (movementReason !== reasonFilter) return false;
      }

      // Date range filter
      if (dateFrom) {
        const movementDate = new Date(m.stock_date || m.created_at);
        if (movementDate < dateFrom) return false;
      }
      if (dateTo) {
        const movementDate = new Date(m.stock_date || m.created_at);
        const endOfDay = new Date(dateTo);
        endOfDay.setHours(23, 59, 59, 999);
        if (movementDate > endOfDay) return false;
      }

      return true;
    });
  }, [movements, search, typeFilter, brandFilter, reasonFilter, dateFrom, dateTo, categories]);

  // Pagination
  const totalPages = Math.ceil(filteredMovements.length / ITEMS_PER_PAGE);
  const paginatedMovements = filteredMovements.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const getReasonLabel = (movement: StockMovement) => {
    if (movement.movement_type === 'in') {
      return movement.reason_in ? reasonInLabels[movement.reason_in] || movement.reason_in : '-';
    }
    return movement.reason ? reasonOutLabels[movement.reason] || movement.reason : '-';
  };

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setBrandFilter('all');
    setCategoryFilter('all');
    setReasonFilter('all');
    setDateFrom(undefined);
    setDateTo(undefined);
    setCurrentPage(1);
  };

  const handleExportCSV = () => {
    if (!filteredMovements.length) return;

    const headers = ['Sana', 'Turi', 'Mahsulot', 'Artikul', 'Brend', 'Kategoriya', 'Miqdor', 'Narx', 'Jami', 'Sabab', 'Yetkazuvchi', 'Hujjat raqami', 'Izoh'];
    const rows = filteredMovements.map(m => [
      format(new Date(m.stock_date || m.created_at), 'dd.MM.yyyy HH:mm'),
      m.movement_type === 'in' ? 'Kirim' : 'Chiqim',
      m.product?.name_uz || '',
      m.product?.sku || '',
      m.product?.brand?.name_uz || '',
      m.product?.category?.name_uz || '',
      m.movement_type === 'in' ? `+${m.quantity}` : `-${m.quantity}`,
      m.movement_type === 'in' ? (m.purchase_price || '-') : (m.selling_price || '-'),
      m.total_amount || '-',
      getReasonLabel(m),
      m.supplier || '-',
      m.document_number || '-',
      m.comment || '-',
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inventar_tarixi_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = () => {
    // Excel export (same as CSV but with .xls extension for basic Excel compatibility)
    handleExportCSV();
  };

  const activeFiltersCount = [
    typeFilter !== 'all',
    brandFilter !== 'all',
    categoryFilter !== 'all',
    reasonFilter !== 'all',
    dateFrom,
    dateTo,
  ].filter(Boolean).length;

  return (
    <>
      <Helmet>
        <title>Inventar tarixi | Admin Panel</title>
      </Helmet>

      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold">Inventar tarixi</h1>
            <p className="text-muted-foreground">Barcha ombor harakatlari</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleExportCSV} variant="outline" className="gap-2">
              <FileText className="h-4 w-4" />
              CSV
            </Button>
            <Button onClick={handleExportExcel} variant="outline" className="gap-2">
              <FileSpreadsheet className="h-4 w-4" />
              Excel
            </Button>
          </div>
        </div>

        {/* Filters Card */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-center gap-4">
              {/* Search */}
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Mahsulot qidirish (nom yoki artikul)..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-10"
                />
              </div>

              {/* Type Filter */}
              <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); setCurrentPage(1); }}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Turi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Hammasi</SelectItem>
                  <SelectItem value="in">Kirim</SelectItem>
                  <SelectItem value="out">Chiqim</SelectItem>
                </SelectContent>
              </Select>

              {/* Date Range - Now visible by default */}
              <div className="flex items-center gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-[130px] justify-start text-left font-normal">
                      <Calendar className="mr-2 h-4 w-4" />
                      {dateFrom ? format(dateFrom, 'dd.MM.yy') : 'Boshlanish'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 pointer-events-auto" align="start">
                    <CalendarComponent
                      mode="single"
                      selected={dateFrom}
                      onSelect={(d) => { setDateFrom(d); setCurrentPage(1); }}
                      disabled={(date) => date > new Date()}
                      className="p-3 pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
                <span className="text-muted-foreground">—</span>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-[130px] justify-start text-left font-normal">
                      <Calendar className="mr-2 h-4 w-4" />
                      {dateTo ? format(dateTo, 'dd.MM.yy') : 'Tugash'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 pointer-events-auto" align="start">
                    <CalendarComponent
                      mode="single"
                      selected={dateTo}
                      onSelect={(d) => { setDateTo(d); setCurrentPage(1); }}
                      disabled={(date) => date > new Date() || (dateFrom && date < dateFrom)}
                      className="p-3 pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Toggle Filters Button */}
              <Button 
                variant={showFilters ? "default" : "outline"} 
                onClick={() => setShowFilters(!showFilters)}
                className="gap-2"
              >
                <Filter className="h-4 w-4" />
                Filtrlar
                {activeFiltersCount > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 w-5 rounded-full p-0 text-xs">
                    {activeFiltersCount}
                  </Badge>
                )}
              </Button>

              {activeFiltersCount > 0 && (
                <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1 text-muted-foreground">
                  <RotateCcw className="h-4 w-4" />
                  Tozalash
                </Button>
              )}
            </div>

            {/* Advanced Filters */}
            {showFilters && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 border-t pt-4">
                {/* Brand Filter */}
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Brend</Label>
                  <Select value={brandFilter} onValueChange={(v) => { setBrandFilter(v); setCategoryFilter('all'); setCurrentPage(1); }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Barcha brendlar" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Barcha brendlar</SelectItem>
                      {brands?.map(brand => (
                        <SelectItem key={brand.id} value={brand.id}>{brand.name_uz}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Category Filter */}
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Kategoriya</Label>
                  <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setCurrentPage(1); }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Barcha kategoriyalar" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Barcha kategoriyalar</SelectItem>
                      {categories?.map(cat => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name_uz}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Reason Filter */}
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Sabab</Label>
                  <Select value={reasonFilter} onValueChange={(v) => { setReasonFilter(v); setCurrentPage(1); }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Barcha sabablar" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Barcha sabablar</SelectItem>
                      <SelectItem value="supplier_purchase">Yetkazib beruvchidan xarid</SelectItem>
                      <SelectItem value="returned_product">Qaytarilgan mahsulot</SelectItem>
                      <SelectItem value="warehouse_refill">Ombor to'ldirish</SelectItem>
                      <SelectItem value="inventory_adjustment">Inventarizatsiya</SelectItem>
                      <SelectItem value="sale">Sotish</SelectItem>
                      <SelectItem value="damaged">Shikastlangan</SelectItem>
                      <SelectItem value="transfer">O'tkazma</SelectItem>
                      <SelectItem value="other">Boshqa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </CardHeader>

          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <>
                {/* Results summary */}
                <div className="mb-4 flex items-center justify-between text-sm text-muted-foreground">
                  <span>
                    Jami: {filteredMovements.length} ta harakat
                    {(dateFrom || dateTo) && (
                      <span className="ml-2">
                        ({dateFrom ? format(dateFrom, 'dd.MM.yyyy') : '...'} — {dateTo ? format(dateTo, 'dd.MM.yyyy') : '...'})
                      </span>
                    )}
                  </span>
                  {totalPages > 1 && (
                    <span>Sahifa {currentPage} / {totalPages}</span>
                  )}
                </div>

                {/* Table */}
                <div className="overflow-x-auto rounded-md border">
                  <Table>
                    <TableHeader className="sticky top-0 bg-muted/50 backdrop-blur-sm">
                      <TableRow>
                        <TableHead className="w-[140px]">Sana</TableHead>
                        <TableHead className="w-[100px]">Turi</TableHead>
                        <TableHead>Mahsulot</TableHead>
                        <TableHead>Artikul</TableHead>
                        <TableHead className="text-center">Miqdor</TableHead>
                        <TableHead className="text-right">Narx</TableHead>
                        <TableHead>Sabab</TableHead>
                        <TableHead className="max-w-[150px]">Izoh</TableHead>
                        <TableHead className="w-[60px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedMovements.map((movement) => (
                        <TableRow 
                          key={movement.id}
                          className={cn(
                            "cursor-pointer transition-colors",
                            movement.movement_type === 'in' 
                              ? "hover:bg-success/5" 
                              : "hover:bg-destructive/5"
                          )}
                          onClick={() => setSelectedMovement(movement)}
                        >
                          <TableCell className="whitespace-nowrap">
                            <div className="flex flex-col">
                              <span>{format(new Date(movement.stock_date || movement.created_at), 'dd.MM.yyyy')}</span>
                              <span className="text-xs text-muted-foreground">
                                {format(new Date(movement.stock_date || movement.created_at), 'HH:mm')}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {movement.movement_type === 'in' ? (
                              <Badge className="gap-1 bg-success hover:bg-success/90">
                                <ArrowDownToLine className="h-3 w-3" />
                                Kirim
                              </Badge>
                            ) : (
                              <Badge variant="destructive" className="gap-1">
                                <ArrowUpFromLine className="h-3 w-3" />
                                Chiqim
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="font-medium text-primary hover:underline">
                            {movement.product?.name_uz}
                          </TableCell>
                          <TableCell className="font-mono text-sm text-muted-foreground">
                            {movement.product?.sku}
                          </TableCell>
                          <TableCell className="text-center">
                            <span className={cn(
                              "font-semibold",
                              movement.movement_type === 'in' ? 'text-success' : 'text-destructive'
                            )}>
                              {movement.movement_type === 'in' ? '+' : '-'}{movement.quantity}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            {movement.movement_type === 'in'
                              ? (movement.purchase_price ? formatPrice(movement.purchase_price, 'uz') : '-')
                              : (movement.selling_price ? formatPrice(movement.selling_price, 'uz') : '-')}
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{getReasonLabel(movement)}</span>
                          </TableCell>
                          <TableCell className="max-w-[150px] truncate text-sm text-muted-foreground">
                            {movement.comment || '-'}
                          </TableCell>
                          <TableCell>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedMovement(movement);
                              }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {paginatedMovements.length === 0 && (
                        <TableRow>
                          <TableCell colSpan={9} className="py-12 text-center text-muted-foreground">
                            <div className="flex flex-col items-center gap-2">
                              <Search className="h-8 w-8 opacity-50" />
                              <span>Harakatlar topilmadi</span>
                              {activeFiltersCount > 0 && (
                                <Button variant="link" size="sm" onClick={resetFilters}>
                                  Filtrlarni tozalash
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-4 flex justify-center">
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious 
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            className={cn(currentPage === 1 && "pointer-events-none opacity-50")}
                          />
                        </PaginationItem>
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          let pageNum: number;
                          if (totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (currentPage <= 3) {
                            pageNum = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i;
                          } else {
                            pageNum = currentPage - 2 + i;
                          }
                          return (
                            <PaginationItem key={pageNum}>
                              <PaginationLink
                                isActive={currentPage === pageNum}
                                onClick={() => setCurrentPage(pageNum)}
                              >
                                {pageNum}
                              </PaginationLink>
                            </PaginationItem>
                          );
                        })}
                        <PaginationItem>
                          <PaginationNext 
                            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                            className={cn(currentPage === totalPages && "pointer-events-none opacity-50")}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Movement Details Modal */}
      <Dialog open={!!selectedMovement} onOpenChange={() => setSelectedMovement(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedMovement?.movement_type === 'in' ? (
                <Badge className="bg-success">
                  <ArrowDownToLine className="mr-1 h-3 w-3" />
                  Kirim
                </Badge>
              ) : (
                <Badge variant="destructive">
                  <ArrowUpFromLine className="mr-1 h-3 w-3" />
                  Chiqim
                </Badge>
              )}
              Harakat tafsilotlari
            </DialogTitle>
          </DialogHeader>

          {selectedMovement && (
            <div className="space-y-4">
              {/* Product Info */}
              <div className="rounded-lg border bg-muted/30 p-4">
                <h4 className="font-semibold text-lg">{selectedMovement.product?.name_uz}</h4>
                <p className="font-mono text-sm text-muted-foreground">{selectedMovement.product?.sku}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedMovement.product?.brand?.name_uz && (
                    <Badge variant="outline">{selectedMovement.product.brand.name_uz}</Badge>
                  )}
                  {selectedMovement.product?.category?.name_uz && (
                    <Badge variant="outline">{selectedMovement.product.category.name_uz}</Badge>
                  )}
                </div>
              </div>

              {/* Movement Details Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">
                    {selectedMovement.movement_type === 'in' ? 'Kirim sanasi' : 'Chiqim sanasi'}
                  </Label>
                  <p className="font-medium">
                    {format(new Date(selectedMovement.stock_date || selectedMovement.created_at), 'dd.MM.yyyy HH:mm')}
                  </p>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Miqdor</Label>
                  <p className={cn(
                    "text-lg font-bold",
                    selectedMovement.movement_type === 'in' ? 'text-success' : 'text-destructive'
                  )}>
                    {selectedMovement.movement_type === 'in' ? '+' : '-'}{selectedMovement.quantity} dona
                  </p>
                </div>

                {/* Kirim - Purchase Price */}
                {selectedMovement.movement_type === 'in' && selectedMovement.purchase_price != null && selectedMovement.purchase_price > 0 && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Kirim narxi (1 dona)</Label>
                    <p className="font-medium">{formatPrice(selectedMovement.purchase_price, 'uz')}</p>
                  </div>
                )}

                {/* Chiqim - Selling Price */}
                {selectedMovement.movement_type === 'out' && selectedMovement.selling_price != null && selectedMovement.selling_price > 0 && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Chiqish narxi (1 dona)</Label>
                    <p className="font-medium text-success">{formatPrice(selectedMovement.selling_price, 'uz')}</p>
                  </div>
                )}

                {/* Kirim - Total Amount */}
                {selectedMovement.movement_type === 'in' && selectedMovement.total_amount != null && selectedMovement.total_amount > 0 && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Jami summa</Label>
                    <p className="font-medium text-primary">{formatPrice(selectedMovement.total_amount, 'uz')}</p>
                  </div>
                )}

                {/* Chiqim - Total Selling Amount */}
                {selectedMovement.movement_type === 'out' && selectedMovement.selling_price != null && selectedMovement.selling_price > 0 && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Jami summa</Label>
                    <p className="font-medium text-success">{formatPrice(selectedMovement.selling_price * selectedMovement.quantity, 'uz')}</p>
                  </div>
                )}

                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Sabab</Label>
                  <p className="font-medium">{getReasonLabel(selectedMovement)}</p>
                </div>

                {selectedMovement.supplier && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Yetkazib beruvchi</Label>
                    <p className="font-medium">{selectedMovement.supplier}</p>
                  </div>
                )}

                {/* Document Number - Show for both IN and OUT */}
                {selectedMovement.document_number && (
                  <div className="space-y-1 col-span-2">
                    <Label className="text-xs text-muted-foreground">
                      {selectedMovement.movement_type === 'in' ? 'Hujjat / Faktura raqami' : 'Buyurtma / Hujjat raqami'}
                    </Label>
                    <p className="font-mono font-medium rounded-md border bg-muted/30 p-2">
                      {selectedMovement.document_number}
                    </p>
                  </div>
                )}
              </div>

              {/* Payment Info - Only for Stock IN */}
              {selectedMovement.movement_type === 'in' && selectedMovement.total_amount != null && selectedMovement.total_amount > 0 && (
                <div className="rounded-lg border bg-muted/20 p-4 space-y-3">
                  <h5 className="font-medium text-sm text-muted-foreground flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    To'lov ma'lumotlari
                  </h5>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">To'langan summa</Label>
                      <p className="font-medium text-success">
                        {formatPrice(selectedMovement.paid_amount || 0, 'uz')}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Qolgan qarz</Label>
                      <p className={cn(
                        "font-medium",
                        (selectedMovement.remaining_debt || 0) > 0 ? 'text-warning' : 'text-success'
                      )}>
                        {formatPrice(selectedMovement.remaining_debt || 0, 'uz')}
                      </p>
                    </div>
                  </div>
                  <div className="pt-2 border-t">
                    <Badge 
                      variant="outline" 
                      className={cn(
                        "text-xs",
                        selectedMovement.payment_status === 'paid' 
                          ? 'bg-success/10 text-success border-success/30' 
                          : selectedMovement.payment_status === 'partial'
                          ? 'bg-warning/10 text-warning border-warning/30'
                          : 'bg-destructive/10 text-destructive border-destructive/30'
                      )}
                    >
                      {selectedMovement.payment_status === 'paid' 
                        ? "To'liq to'langan" 
                        : selectedMovement.payment_status === 'partial'
                        ? "Qisman to'langan"
                        : "To'lanmagan"}
                    </Badge>
                  </div>
                </div>
              )}


              {/* Comment */}
              {selectedMovement.comment && (
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Izoh / Qo'shimcha ma'lumot</Label>
                  <p className="rounded-md border bg-muted/30 p-3 text-sm">{selectedMovement.comment}</p>
                </div>
              )}

              {/* Current Stock Info */}
              <div className="rounded-lg border-2 border-dashed p-4 text-center">
                <Label className="text-xs text-muted-foreground">Joriy ombor qoldiq</Label>
                <p className="text-2xl font-bold">{selectedMovement.product?.quantity} dona</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default InventoryHistory;
