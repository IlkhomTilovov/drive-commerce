import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { CustomerAuthProvider } from "@/contexts/CustomerAuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { InlineEditProvider } from "@/contexts/InlineEditContext";
import { CartProvider } from "@/contexts/CartContext";
import { ScrollToTop } from "@/components/ScrollToTop";
import { EditModeToggle } from "@/components/EditModeToggle";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import CustomerAuth from "./pages/CustomerAuth";
import CustomerCabinet from "./pages/CustomerCabinet";
import Brands from "./pages/Brands";
import BrandDetail from "./pages/BrandDetail";
import Categories from "./pages/Categories";
import CategoryDetail from "./pages/CategoryDetail";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import Contact from "./pages/Contact";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import ThankYou from "./pages/ThankYou";
import NotFound from "./pages/NotFound";

// Admin pages
import { AdminLayout } from "./components/admin/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import BrandsManagement from "./pages/admin/BrandsManagement";
import CategoriesManagement from "./pages/admin/CategoriesManagement";
import ProductsManagement from "./pages/admin/ProductsManagement";
import StockIn from "./pages/admin/StockIn";
import StockOut from "./pages/admin/StockOut";
import InventoryHistory from "./pages/admin/InventoryHistory";
import OrdersManagement from "./pages/admin/OrdersManagement";
import OrderDetail from "./pages/admin/OrderDetail";
import TelegramSettings from "./pages/admin/TelegramSettings";
import SiteSettings from "./pages/admin/SiteSettings";
import AdminUsersManagement from "./pages/admin/AdminUsersManagement";
import CreateAdminPage from "./pages/admin/CreateAdminPage";
import NasiyaCustomers from "./pages/admin/NasiyaCustomers";
import NasiyaContracts from "./pages/admin/NasiyaContracts";
import NasiyaPayments from "./pages/admin/NasiyaPayments";
import NasiyaAnalytics from "./pages/admin/NasiyaAnalytics";
import ProductReturns from "./pages/admin/ProductReturns";
import PendingCustomers from "./pages/admin/PendingCustomers";
import ExpensesManagement from "./pages/admin/ExpensesManagement";
const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <HelmetProvider>
      <ThemeProvider>
        <LanguageProvider>
        <AuthProvider>
          <CustomerAuthProvider>
            <CartProvider>
              <InlineEditProvider>
                <TooltipProvider>
                  <Toaster />
                  <Sonner />
                  <BrowserRouter>
                    <ScrollToTop />
                    <EditModeToggle />
                    <Routes>
                      {/* Public Routes */}
                      <Route path="/" element={<Index />} />
                      
                      {/* Admin Login - Separate route for admins ONLY */}
                      <Route path="/auth" element={<Auth />} />
                      <Route path="/admin/login" element={<Auth />} />
                      
                      {/* Customer Auth & Cabinet - Separate from Admin */}
                      <Route path="/customer-auth" element={<CustomerAuth />} />
                      <Route path="/cabinet" element={<CustomerCabinet />} />
                      
                      {/* Brands */}
                      <Route path="/brands" element={<Brands />} />
                    <Route path="/brand/:slug" element={<BrandDetail />} />
                    
                    {/* Products */}
                    <Route path="/products" element={<Products />} />
                    {/* Canonical product detail route */}
                    <Route path="/product/:slug" element={<ProductDetail />} />
                    {/* Backward-compatible route (old links) */}
                    <Route path="/products/:slug" element={<ProductDetail />} />
                    
                    {/* Cart */}
                    <Route path="/cart" element={<Cart />} />
                    
                    {/* Checkout */}
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/thank-you" element={<ThankYou />} />
                    
                    {/* Categories */}
                    <Route path="/categories" element={<Categories />} />
                    <Route path="/brand/:brandSlug/category/:categorySlug" element={<CategoryDetail />} />
                    
                    <Route path="/contact" element={<Contact />} />

                    {/* Admin Routes */}
                    <Route path="/admin" element={<AdminLayout />}>
                      <Route index element={<Dashboard />} />
                      <Route path="orders" element={<OrdersManagement />} />
                      <Route path="orders/:orderId" element={<OrderDetail />} />
                      <Route path="brands" element={<BrandsManagement />} />
                      <Route path="categories" element={<CategoriesManagement />} />
                      <Route path="products" element={<ProductsManagement />} />
                      <Route path="stock-in" element={<StockIn />} />
                      <Route path="stock-out" element={<StockOut />} />
                      <Route path="inventory" element={<InventoryHistory />} />
                      <Route path="site-settings" element={<SiteSettings />} />
                      <Route path="telegram" element={<TelegramSettings />} />
                      <Route path="users" element={<AdminUsersManagement />} />
                      <Route path="users/create" element={<CreateAdminPage />} />
                      {/* Nasiya Routes */}
                      <Route path="nasiya/customers" element={<NasiyaCustomers />} />
                      <Route path="nasiya/pending" element={<PendingCustomers />} />
                      <Route path="nasiya/contracts" element={<NasiyaContracts />} />
                      <Route path="nasiya/payments" element={<NasiyaPayments />} />
                      <Route path="nasiya/analytics" element={<NasiyaAnalytics />} />
                      <Route path="returns" element={<ProductReturns />} />
                      <Route path="expenses" element={<ExpensesManagement />} />
                    </Route>

                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </BrowserRouter>
              </TooltipProvider>
            </InlineEditProvider>
          </CartProvider>
        </CustomerAuthProvider>
      </AuthProvider>
    </LanguageProvider>
      </ThemeProvider>
    </HelmetProvider>
  </QueryClientProvider>
);

export default App;
