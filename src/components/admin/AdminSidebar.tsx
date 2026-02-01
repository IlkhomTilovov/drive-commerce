import React from 'react';
import { 
  LayoutDashboard, 
  Building2, 
  FolderTree, 
  Package, 
  ArrowDownToLine, 
  ArrowUpFromLine, 
  History,
  LogOut,
  ChevronLeft,
  ShoppingCart,
  Settings,
  Globe,
  Users,
  CreditCard,
  FileText,
  DollarSign,
  BarChart3,
  RotateCcw,
  UserPlus,
  Receipt
} from 'lucide-react';
import { NavLink as RouterNavLink, useNavigate } from 'react-router-dom';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';
import { useAuth } from '@/contexts/AuthContext';
import { ThemeToggle } from '@/components/ThemeToggle';
import { cn } from '@/lib/utils';

const mainMenuItems = [
  { title: 'Dashboard', url: '/admin', icon: LayoutDashboard },
  { title: 'Buyurtmalar', url: '/admin/orders', icon: ShoppingCart },
  { title: 'Brendlar', url: '/admin/brands', icon: Building2 },
  { title: 'Kategoriyalar', url: '/admin/categories', icon: FolderTree },
  { title: 'Mahsulotlar', url: '/admin/products', icon: Package },
];

const settingsMenuItems = [
  { title: 'Sayt sozlamalari', url: '/admin/site-settings', icon: Globe },
  { title: 'Telegram', url: '/admin/telegram', icon: Settings },
];

const superAdminMenuItems = [
  { title: 'Foydalanuvchilar', url: '/admin/users', icon: Users },
];

const warehouseMenuItems = [
  { title: 'Kirim (Stock IN)', url: '/admin/stock-in', icon: ArrowDownToLine },
  { title: 'Chiqim (Stock OUT)', url: '/admin/stock-out', icon: ArrowUpFromLine },
  { title: 'Inventar tarixi', url: '/admin/inventory', icon: History },
  { title: 'Qaytarishlar', url: '/admin/returns', icon: RotateCcw },
];

const nasiyaMenuItems = [
  { title: 'Kutilayotgan', url: '/admin/nasiya/pending', icon: UserPlus },
  { title: 'Nasiya Mijozlari', url: '/admin/nasiya/customers', icon: CreditCard },
  { title: 'Shartnomalar', url: '/admin/nasiya/contracts', icon: FileText },
  { title: "To'lovlar", url: '/admin/nasiya/payments', icon: DollarSign },
  { title: 'Nasiya Analitika', url: '/admin/nasiya/analytics', icon: BarChart3 },
];

const financeMenuItems = [
  { title: 'Rasxodlar', url: '/admin/expenses', icon: Receipt },
];

export const AdminSidebar: React.FC = () => {
  const { state } = useSidebar();
  const { signOut, isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const collapsed = state === 'collapsed';

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-border">
      <SidebarHeader className="border-b border-border p-4">
        <RouterNavLink to="/admin" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-primary">
            <span className="font-display text-sm font-bold text-primary-foreground">AP</span>
          </div>
          {!collapsed && (
            <span className="font-display text-lg font-bold">
              Admin<span className="text-primary">Panel</span>
            </span>
          )}
        </RouterNavLink>
      </SidebarHeader>

      <SidebarContent>
        {/* Asosiy menyu */}
        <SidebarGroup>
          <SidebarGroupLabel>Asosiy</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainMenuItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild>
                    <RouterNavLink
                      to={item.url}
                      end={item.url === '/admin'}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2 transition-colors',
                          isActive
                            ? 'bg-primary/10 text-primary'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        )
                      }
                    >
                      <item.icon className="h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </RouterNavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Ombor menyusi */}
        <SidebarGroup>
          <SidebarGroupLabel>Ombor</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {warehouseMenuItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild>
                    <RouterNavLink
                      to={item.url}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2 transition-colors',
                          isActive
                            ? 'bg-primary/10 text-primary'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        )
                      }
                    >
                      <item.icon className="h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </RouterNavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Nasiya menyusi */}
        <SidebarGroup>
          <SidebarGroupLabel>Nasiya</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {nasiyaMenuItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild>
                    <RouterNavLink
                      to={item.url}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2 transition-colors',
                          isActive
                            ? 'bg-primary/10 text-primary'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        )
                      }
                    >
                      <item.icon className="h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </RouterNavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Moliya menyusi */}
        <SidebarGroup>
          <SidebarGroupLabel>Moliya</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {financeMenuItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild>
                    <RouterNavLink
                      to={item.url}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2 transition-colors',
                          isActive
                            ? 'bg-primary/10 text-primary'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        )
                      }
                    >
                      <item.icon className="h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </RouterNavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Sozlamalar menyusi */}
        <SidebarGroup>
          <SidebarGroupLabel>Sozlamalar</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {settingsMenuItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild>
                    <RouterNavLink
                      to={item.url}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2 transition-colors',
                          isActive
                            ? 'bg-primary/10 text-primary'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        )
                      }
                    >
                      <item.icon className="h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </RouterNavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* SuperAdmin menyusi - faqat superadmin uchun */}
        {isSuperAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel>SuperAdmin</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {superAdminMenuItems.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild>
                      <RouterNavLink
                        to={item.url}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-3 rounded-lg px-3 py-2 transition-colors',
                            isActive
                              ? 'bg-amber-500/10 text-amber-500'
                              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                          )
                        }
                      >
                        <item.icon className="h-4 w-4" />
                        {!collapsed && <span>{item.title}</span>}
                      </RouterNavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-border p-4">
        {/* Theme Toggle */}
        <div className={cn(
          'mb-2 flex items-center gap-2 rounded-lg px-3 py-2',
          collapsed ? 'justify-center' : ''
        )}>
          <ThemeToggle variant={collapsed ? 'icon' : 'dropdown'} />
          {!collapsed && <span className="text-sm text-muted-foreground">Mavzu</span>}
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <RouterNavLink
                to="/"
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ChevronLeft className="h-4 w-4" />
                {!collapsed && <span>Saytga qaytish</span>}
              </RouterNavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild>
              <button
                onClick={handleSignOut}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-destructive hover:bg-destructive/10"
              >
                <LogOut className="h-4 w-4" />
                {!collapsed && <span>Chiqish</span>}
              </button>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};
