import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Phone, Mail, MapPin, Send, Loader2 } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { z } from 'zod';

const contactSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  phone: z.string().min(9, 'Invalid phone number').max(20),
  message: z.string().min(10, 'Message must be at least 10 characters').max(1000),
});

const Contact: React.FC = () => {
  const { language } = useLanguage();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [errors, setErrors] = useState<{ name?: string; phone?: string; message?: string }>({});

  const texts = {
    uz: {
      title: 'Biz bilan bogʻlaning',
      subtitle: 'Savollaringiz bormi? Biz bilan bogʻlaning va tez orada javob oling.',
      name: 'Ismingiz',
      phone: 'Telefon raqamingiz',
      message: 'Xabaringiz',
      send: 'Yuborish',
      success: 'Xabaringiz yuborildi!',
      error: 'Xatolik yuz berdi',
      contactInfo: 'Aloqa maʼlumotlari',
      address: 'Toshkent, Oʻzbekiston',
    },
    ru: {
      title: 'Свяжитесь с нами',
      subtitle: 'Есть вопросы? Свяжитесь с нами и получите ответ в ближайшее время.',
      name: 'Ваше имя',
      phone: 'Номер телефона',
      message: 'Сообщение',
      send: 'Отправить',
      success: 'Сообщение отправлено!',
      error: 'Произошла ошибка',
      contactInfo: 'Контактная информация',
      address: 'Ташкент, Узбекистан',
    },
    en: {
      title: 'Contact Us',
      subtitle: 'Have questions? Contact us and get a response soon.',
      name: 'Your Name',
      phone: 'Phone Number',
      message: 'Message',
      send: 'Send Message',
      success: 'Message sent successfully!',
      error: 'An error occurred',
      contactInfo: 'Contact Information',
      address: 'Tashkent, Uzbekistan',
    },
  };

  const t = texts[language];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const result = contactSchema.safeParse(form);
    if (!result.success) {
      const fieldErrors: typeof errors = {};
      result.error.errors.forEach((err) => {
        const field = err.path[0] as keyof typeof errors;
        fieldErrors[field] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setIsLoading(true);

    // Simulate sending message
    await new Promise((resolve) => setTimeout(resolve, 1000));

    toast({
      title: t.success,
    });

    setForm({ name: '', phone: '', message: '' });
    setIsLoading(false);
  };

  return (
    <>
      <Helmet>
        <title>{t.title} | AutoParts</title>
        <meta name="description" content={t.subtitle} />
      </Helmet>

      <Layout>
        {/* Hero */}
        <section className="border-b border-border bg-gradient-dark py-16">
          <div className="container">
            <h1 className="mb-4 font-display text-4xl font-bold md:text-5xl">{t.title}</h1>
            <p className="max-w-2xl text-lg text-muted-foreground">{t.subtitle}</p>
          </div>
        </section>

        {/* Contact Section */}
        <section className="py-12 lg:py-16">
          <div className="container">
            <div className="grid gap-12 lg:grid-cols-2">
              {/* Form */}
              <div className="rounded-xl border border-border bg-card p-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="name">{t.name}</Label>
                    <Input
                      id="name"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder={t.name}
                    />
                    {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">{t.phone}</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+998 90 123 45 67"
                    />
                    {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message">{t.message}</Label>
                    <Textarea
                      id="message"
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder={t.message}
                      rows={5}
                    />
                    {errors.message && <p className="text-sm text-destructive">{errors.message}</p>}
                  </div>

                  <Button type="submit" className="w-full gap-2 bg-gradient-primary" disabled={isLoading}>
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        {t.send}
                        <Send className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </form>
              </div>

              {/* Contact Info */}
              <div className="space-y-8">
                <h2 className="font-display text-2xl font-bold">{t.contactInfo}</h2>

                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <Phone className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="mb-1 font-medium">
                        {language === 'uz' ? 'Telefon' : language === 'ru' ? 'Телефон' : 'Phone'}
                      </h3>
                      <p className="text-muted-foreground">+998 90 123 45 67</p>
                      <p className="text-muted-foreground">+998 91 234 56 78</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <Mail className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="mb-1 font-medium">Email</h3>
                      <p className="text-muted-foreground">info@autoparts.uz</p>
                      <p className="text-muted-foreground">sales@autoparts.uz</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <MapPin className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="mb-1 font-medium">
                        {language === 'uz' ? 'Manzil' : language === 'ru' ? 'Адрес' : 'Address'}
                      </h3>
                      <p className="text-muted-foreground">{t.address}</p>
                    </div>
                  </div>
                </div>

                {/* Map Placeholder */}
                <div className="aspect-video overflow-hidden rounded-xl border border-border bg-muted">
                  <div className="flex h-full items-center justify-center">
                    <MapPin className="h-12 w-12 text-muted-foreground" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </Layout>
    </>
  );
};

export default Contact;
