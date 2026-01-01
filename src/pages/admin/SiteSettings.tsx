import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Upload, Trash2, Save, Image as ImageIcon, Globe, Settings, Layout, FileText, Monitor } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

type Language = 'uz' | 'ru' | 'en';

interface SiteContentItem {
  id?: string;
  content_key: string;
  content_uz: string | null;
  content_ru: string | null;
  content_en: string | null;
}

const contentKeys = {
  navbar: [
    { key: 'site_name', label: { uz: 'Sayt nomi', ru: 'Название сайта', en: 'Site Name' } },
    { key: 'site_tagline', label: { uz: 'Slogan', ru: 'Слоган', en: 'Tagline' } },
    { key: 'nav_home', label: { uz: 'Bosh sahifa', ru: 'Главная', en: 'Home' } },
    { key: 'nav_brands', label: { uz: 'Brendlar', ru: 'Бренды', en: 'Brands' } },
    { key: 'nav_categories', label: { uz: 'Kategoriyalar', ru: 'Категории', en: 'Categories' } },
    { key: 'nav_products', label: { uz: 'Mahsulotlar', ru: 'Товары', en: 'Products' } },
    { key: 'nav_contact', label: { uz: 'Aloqa', ru: 'Контакты', en: 'Contact' } },
  ],
  footer: [
    { key: 'footer_description', label: { uz: 'Kompaniya haqida', ru: 'О компании', en: 'About Company' }, multiline: true },
    { key: 'footer_phone1', label: { uz: 'Telefon 1', ru: 'Телефон 1', en: 'Phone 1' } },
    { key: 'footer_phone2', label: { uz: 'Telefon 2', ru: 'Телефон 2', en: 'Phone 2' } },
    { key: 'footer_email', label: { uz: 'Email', ru: 'Email', en: 'Email' } },
    { key: 'footer_address', label: { uz: 'Manzil', ru: 'Адрес', en: 'Address' } },
    { key: 'footer_hours_weekday', label: { uz: 'Ish vaqti (hafta)', ru: 'Режим (будни)', en: 'Weekday Hours' } },
    { key: 'footer_hours_saturday', label: { uz: 'Ish vaqti (shanba)', ru: 'Режим (суббота)', en: 'Saturday Hours' } },
    { key: 'footer_copyright', label: { uz: 'Mualliflik huquqi', ru: 'Авторские права', en: 'Copyright' } },
  ],
  social: [
    { key: 'social_facebook', label: { uz: 'Facebook URL', ru: 'Facebook URL', en: 'Facebook URL' } },
    { key: 'social_instagram', label: { uz: 'Instagram URL', ru: 'Instagram URL', en: 'Instagram URL' } },
    { key: 'social_youtube', label: { uz: 'YouTube URL', ru: 'YouTube URL', en: 'YouTube URL' } },
    { key: 'social_telegram', label: { uz: 'Telegram URL', ru: 'Telegram URL', en: 'Telegram URL' } },
  ],
  admin: [
    { key: 'admin_title', label: { uz: 'Admin Panel nomi', ru: 'Название Admin Panel', en: 'Admin Panel Title' } },
  ],
};

export default function SiteSettings() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('navbar');
  const [activeLang, setActiveLang] = useState<Language>('uz');
  const [content, setContent] = useState<Record<string, SiteContentItem>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [navbarLogo, setNavbarLogo] = useState<string | null>(null);
  const [footerLogo, setFooterLogo] = useState<string | null>(null);
  const [favicon, setFavicon] = useState<string | null>(null);
  const [uploadingNavbar, setUploadingNavbar] = useState(false);
  const [uploadingFooter, setUploadingFooter] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const navbarInputRef = useRef<HTMLInputElement>(null);
  const footerInputRef = useRef<HTMLInputElement>(null);
  const faviconInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchContent();
    fetchLogos();
  }, []);

  const fetchContent = async () => {
    try {
      const { data, error } = await supabase.from('site_content').select('*');
      if (error) throw error;

      const contentMap: Record<string, SiteContentItem> = {};
      data?.forEach(item => {
        contentMap[item.content_key] = item;
      });
      setContent(contentMap);
    } catch (error) {
      console.error('Error fetching content:', error);
      toast.error('Kontentni yuklashda xatolik');
    } finally {
      setLoading(false);
    }
  };

  const fetchLogos = async () => {
    try {
      // Check for navbar logo
      const { data: navbarData } = await supabase.storage.from('site-logos').list('', {
        search: 'navbar-logo',
      });
      if (navbarData && navbarData.length > 0) {
        const { data: { publicUrl } } = supabase.storage.from('site-logos').getPublicUrl(navbarData[0].name);
        setNavbarLogo(publicUrl + '?t=' + Date.now());
      }

      // Check for footer logo
      const { data: footerData } = await supabase.storage.from('site-logos').list('', {
        search: 'footer-logo',
      });
      if (footerData && footerData.length > 0) {
        const { data: { publicUrl } } = supabase.storage.from('site-logos').getPublicUrl(footerData[0].name);
        setFooterLogo(publicUrl + '?t=' + Date.now());
      }

      // Check for favicon
      const { data: faviconData } = await supabase.storage.from('site-logos').list('', {
        search: 'favicon',
      });
      if (faviconData && faviconData.length > 0) {
        const { data: { publicUrl } } = supabase.storage.from('site-logos').getPublicUrl(faviconData[0].name);
        setFavicon(publicUrl + '?t=' + Date.now());
      }
    } catch (error) {
      console.error('Error fetching logos:', error);
    }
  };

  const handleLogoUpload = async (file: File, type: 'navbar' | 'footer' | 'favicon') => {
    if (!file) return;

    const setUploading = type === 'navbar' ? setUploadingNavbar : type === 'footer' ? setUploadingFooter : setUploadingFavicon;
    const setLogo = type === 'navbar' ? setNavbarLogo : type === 'footer' ? setFooterLogo : setFavicon;
    const fileName = type === 'favicon' ? 'favicon' : `${type}-logo`;
    
    setUploading(true);
    
    try {
      const ext = file.name.split('.').pop();
      const fullFileName = `${fileName}.${ext}`;

      // Delete existing files first
      await supabase.storage.from('site-logos').remove([`${fileName}.png`, `${fileName}.jpg`, `${fileName}.svg`, `${fileName}.webp`, `${fileName}.ico`]);

      // Upload new file
      const { error: uploadError } = await supabase.storage
        .from('site-logos')
        .upload(fullFileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage.from('site-logos').getPublicUrl(fullFileName);
      setLogo(publicUrl + '?t=' + Date.now());
      
      const typeLabels = { navbar: 'Navbar logo', footer: 'Footer logo', favicon: 'Favicon' };
      toast.success(`${typeLabels[type]} yuklandi`);
    } catch (error) {
      console.error('Error uploading:', error);
      toast.error('Yuklashda xatolik');
    } finally {
      setUploading(false);
    }
  };

  const handleLogoDelete = async (type: 'navbar' | 'footer' | 'favicon') => {
    const setLogo = type === 'navbar' ? setNavbarLogo : type === 'footer' ? setFooterLogo : setFavicon;
    const fileName = type === 'favicon' ? 'favicon' : `${type}-logo`;
    
    try {
      await supabase.storage.from('site-logos').remove([
        `${fileName}.png`,
        `${fileName}.jpg`,
        `${fileName}.svg`,
        `${fileName}.webp`,
        `${fileName}.ico`
      ]);
      setLogo(null);
      toast.success("O'chirildi");
    } catch (error) {
      console.error('Error deleting:', error);
      toast.error('Xatolik yuz berdi');
    }
  };

  const handleContentChange = (key: string, value: string) => {
    const langKey = `content_${activeLang}` as 'content_uz' | 'content_ru' | 'content_en';
    
    setContent(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        content_key: key,
        [langKey]: value,
      }
    }));
  };

  const getContentValue = (key: string): string => {
    const item = content[key];
    if (!item) return '';
    const langKey = `content_${activeLang}` as keyof SiteContentItem;
    return (item[langKey] as string) || '';
  };

  const handleSave = async () => {
    setSaving(true);
    
    try {
      // Get all content keys that we manage
      const allKeys = [
        ...contentKeys.navbar, 
        ...contentKeys.footer, 
        ...contentKeys.social,
        ...contentKeys.admin
      ].map(k => k.key);
      
      for (const key of allKeys) {
        const item = content[key];
        if (!item) continue;

        const existingItem = item.id;

        if (existingItem) {
          // Update existing
          await supabase
            .from('site_content')
            .update({
              content_uz: item.content_uz,
              content_ru: item.content_ru,
              content_en: item.content_en,
              updated_at: new Date().toISOString(),
              updated_by: user?.id,
            })
            .eq('content_key', key);
        } else if (item.content_uz || item.content_ru || item.content_en) {
          // Insert new
          await supabase
            .from('site_content')
            .insert({
              content_key: key,
              content_uz: item.content_uz,
              content_ru: item.content_ru,
              content_en: item.content_en,
              updated_by: user?.id,
            });
        }
      }

      toast.success('Sozlamalar saqlandi');
      fetchContent(); // Refresh to get IDs
    } catch (error) {
      console.error('Error saving:', error);
      toast.error('Saqlashda xatolik yuz berdi');
    } finally {
      setSaving(false);
    }
  };

  const langLabels = {
    uz: { flag: '🇺🇿', name: "O'zbekcha" },
    ru: { flag: '🇷🇺', name: 'Русский' },
    en: { flag: '🇬🇧', name: 'English' },
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Settings className="h-6 w-6" />
              Sayt sozlamalari
            </h1>
            <p className="text-muted-foreground">Navbar va Footer kontentini boshqaring</p>
          </div>
          <Button onClick={handleSave} disabled={saving} className="gap-2">
            <Save className="h-4 w-4" />
            {saving ? 'Saqlanmoqda...' : 'Saqlash'}
          </Button>
        </div>

        {/* Language Selector */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Globe className="h-4 w-4" />
              Til tanlash
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              {(Object.keys(langLabels) as Language[]).map((lang) => (
                <Button
                  key={lang}
                  variant={activeLang === lang ? 'default' : 'outline'}
                  onClick={() => setActiveLang(lang)}
                  className="gap-2"
                >
                  <span>{langLabels[lang].flag}</span>
                  {langLabels[lang].name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="navbar" className="gap-2">
              <Layout className="h-4 w-4" />
              Navbar
            </TabsTrigger>
            <TabsTrigger value="footer" className="gap-2">
              <FileText className="h-4 w-4" />
              Footer
            </TabsTrigger>
            <TabsTrigger value="social" className="gap-2">
              <Globe className="h-4 w-4" />
              Ijtimoiy
            </TabsTrigger>
            <TabsTrigger value="admin" className="gap-2">
              <Monitor className="h-4 w-4" />
              Admin Panel
            </TabsTrigger>
          </TabsList>

          {/* Navbar Settings */}
          <TabsContent value="navbar" className="space-y-4">
            {/* Navbar Logo */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="h-5 w-5" />
                  Navbar Logo
                </CardTitle>
                <CardDescription>PNG, SVG yoki WEBP formatida logo yuklang</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-6">
                  <div className="w-32 h-32 border-2 border-dashed rounded-lg flex items-center justify-center bg-muted/50 overflow-hidden">
                    {navbarLogo ? (
                      <img src={navbarLogo} alt="Navbar Logo" className="max-w-full max-h-full object-contain" />
                    ) : (
                      <ImageIcon className="h-10 w-10 text-muted-foreground" />
                    )}
                  </div>
                  <div className="space-y-2">
                    <input
                      ref={navbarInputRef}
                      type="file"
                      accept=".png,.svg,.webp,.jpg,.jpeg"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && handleLogoUpload(e.target.files[0], 'navbar')}
                    />
                    <Button
                      variant="outline"
                      onClick={() => navbarInputRef.current?.click()}
                      disabled={uploadingNavbar}
                      className="gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      {uploadingNavbar ? 'Yuklanmoqda...' : 'Logo yuklash'}
                    </Button>
                    {navbarLogo && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleLogoDelete('navbar')}
                        className="gap-2"
                      >
                        <Trash2 className="h-4 w-4" />
                        O'chirish
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Favicon */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="h-5 w-5" />
                  Favicon
                </CardTitle>
                <CardDescription>Brauzer tabida ko'rinadigan kichik rasm. ICO, PNG yoki SVG formatida</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 border-2 border-dashed rounded-lg flex items-center justify-center bg-muted/50 overflow-hidden">
                    {favicon ? (
                      <img src={favicon} alt="Favicon" className="max-w-full max-h-full object-contain" />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="space-y-2">
                    <input
                      ref={faviconInputRef}
                      type="file"
                      accept=".png,.svg,.ico,.webp"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && handleLogoUpload(e.target.files[0], 'favicon')}
                    />
                    <Button
                      variant="outline"
                      onClick={() => faviconInputRef.current?.click()}
                      disabled={uploadingFavicon}
                      className="gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      {uploadingFavicon ? 'Yuklanmoqda...' : 'Favicon yuklash'}
                    </Button>
                    {favicon && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleLogoDelete('favicon')}
                        className="gap-2"
                      >
                        <Trash2 className="h-4 w-4" />
                        O'chirish
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Navbar Text Content */}
            <Card>
              <CardHeader>
                <CardTitle>Navbar matnlari ({langLabels[activeLang].name})</CardTitle>
                <CardDescription>Sayt nomi va navigatsiya matnlarini tahrirlang</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {contentKeys.navbar.map((item) => (
                  <div key={item.key} className="grid gap-2">
                    <Label>{item.label[activeLang]}</Label>
                    <Input
                      value={getContentValue(item.key)}
                      onChange={(e) => handleContentChange(item.key, e.target.value)}
                      placeholder={item.label.en}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Footer Settings */}
          <TabsContent value="footer" className="space-y-4">
            {/* Footer Logo */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="h-5 w-5" />
                  Footer Logo
                </CardTitle>
                <CardDescription>Agar bo'sh qoldirilsa, navbar logo ishlatiladi</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-6">
                  <div className="w-32 h-32 border-2 border-dashed rounded-lg flex items-center justify-center bg-muted/50 overflow-hidden">
                    {footerLogo ? (
                      <img src={footerLogo} alt="Footer Logo" className="max-w-full max-h-full object-contain" />
                    ) : navbarLogo ? (
                      <img src={navbarLogo} alt="Navbar Logo" className="max-w-full max-h-full object-contain opacity-50" />
                    ) : (
                      <ImageIcon className="h-10 w-10 text-muted-foreground" />
                    )}
                  </div>
                  <div className="space-y-2">
                    <input
                      ref={footerInputRef}
                      type="file"
                      accept=".png,.svg,.webp,.jpg,.jpeg"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && handleLogoUpload(e.target.files[0], 'footer')}
                    />
                    <Button
                      variant="outline"
                      onClick={() => footerInputRef.current?.click()}
                      disabled={uploadingFooter}
                      className="gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      {uploadingFooter ? 'Yuklanmoqda...' : 'Logo yuklash'}
                    </Button>
                    {footerLogo && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleLogoDelete('footer')}
                        className="gap-2"
                      >
                        <Trash2 className="h-4 w-4" />
                        O'chirish
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Footer Text Content */}
            <Card>
              <CardHeader>
                <CardTitle>Footer matnlari ({langLabels[activeLang].name})</CardTitle>
                <CardDescription>Kompaniya ma'lumotlari va kontaktlarni tahrirlang</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {contentKeys.footer.map((item) => (
                  <div key={item.key} className="grid gap-2">
                    <Label>{item.label[activeLang]}</Label>
                    {'multiline' in item && item.multiline ? (
                      <Textarea
                        value={getContentValue(item.key)}
                        onChange={(e) => handleContentChange(item.key, e.target.value)}
                        placeholder={item.label.en}
                        rows={3}
                      />
                    ) : (
                      <Input
                        value={getContentValue(item.key)}
                        onChange={(e) => handleContentChange(item.key, e.target.value)}
                        placeholder={item.label.en}
                      />
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Social Links */}
          <TabsContent value="social" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Ijtimoiy tarmoq havolalari</CardTitle>
                <CardDescription>Ijtimoiy tarmoqlarga havolalarni kiriting</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {contentKeys.social.map((item) => (
                  <div key={item.key} className="grid gap-2">
                    <Label>{item.label[activeLang]}</Label>
                    <Input
                      value={getContentValue(item.key)}
                      onChange={(e) => handleContentChange(item.key, e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Admin Panel Settings */}
          <TabsContent value="admin" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Monitor className="h-5 w-5" />
                  Admin Panel sarlavhasi
                </CardTitle>
                <CardDescription>
                  Brauzer tabida ko'rinadigan Admin Panel nomini sozlang. 
                  Format: [Admin Panel nomi] | [Sahifa nomi]
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Title Fields per Language */}
                <div className="space-y-4">
                  <div className="grid gap-2">
                    <Label>{contentKeys.admin[0].label[activeLang]}</Label>
                    <Input
                      value={getContentValue('admin_title')}
                      onChange={(e) => handleContentChange('admin_title', e.target.value)}
                      placeholder={activeLang === 'uz' ? 'AutoParts – Premium' : activeLang === 'ru' ? 'AutoParts – Премиум' : 'AutoParts – Premium'}
                    />
                  </div>
                </div>

                {/* Live Preview */}
                <div className="rounded-lg border border-border bg-muted/30 p-4">
                  <Label className="text-muted-foreground text-xs mb-2 block">
                    Brauzer tabida ko'rinishi (Preview)
                  </Label>
                  <div className="flex items-center gap-2 rounded-md bg-background border border-border px-3 py-2">
                    <div className="h-4 w-4 rounded bg-primary/20 flex items-center justify-center">
                      <Monitor className="h-2.5 w-2.5 text-primary" />
                    </div>
                    <span className="text-sm font-medium truncate">
                      {getContentValue('admin_title') || 'Admin Panel'} | Dashboard
                    </span>
                  </div>
                </div>

                {/* Example Pages */}
                <div className="space-y-2">
                  <Label className="text-muted-foreground text-xs">Boshqa sahifalarda:</Label>
                  <div className="grid gap-2 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <span className="text-primary">→</span>
                      <span>{getContentValue('admin_title') || 'Admin Panel'} | Buyurtmalar</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-primary">→</span>
                      <span>{getContentValue('admin_title') || 'Admin Panel'} | Mahsulotlar</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-primary">→</span>
                      <span>{getContentValue('admin_title') || 'Admin Panel'} | Brendlar</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
  );
}
