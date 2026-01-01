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
import { InlineEdit } from '@/components/InlineEdit';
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

  const defaults = {
    title: { uz: 'Biz bilan bogʻlaning', ru: 'Свяжитесь с нами', en: 'Contact Us' },
    subtitle: {
      uz: 'Savollaringiz bormi? Biz bilan bogʻlaning va tez orada javob oling.',
      ru: 'Есть вопросы? Свяжитесь с нами и получите ответ в ближайшее время.',
      en: 'Have questions? Contact us and get a response soon.',
    },
    name: { uz: 'Ismingiz', ru: 'Ваше имя', en: 'Your Name' },
    phone: { uz: 'Telefon raqamingiz', ru: 'Номер телефона', en: 'Phone Number' },
    message: { uz: 'Xabaringiz', ru: 'Сообщение', en: 'Message' },
    send: { uz: 'Yuborish', ru: 'Отправить', en: 'Send Message' },
    success: { uz: 'Xabaringiz yuborildi!', ru: 'Сообщение отправлено!', en: 'Message sent successfully!' },
    contactInfo: { uz: 'Aloqa maʼlumotlari', ru: 'Контактная информация', en: 'Contact Information' },
    address: { uz: 'Toshkent, Oʻzbekiston', ru: 'Ташкент, Узбекистан', en: 'Tashkent, Uzbekistan' },
    phoneLabel: { uz: 'Telefon', ru: 'Телефон', en: 'Phone' },
    addressLabel: { uz: 'Manzil', ru: 'Адрес', en: 'Address' },
  };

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
      title: defaults.success[language],
    });

    setForm({ name: '', phone: '', message: '' });
    setIsLoading(false);
  };

  return (
    <>
      <Helmet>
        <title>{defaults.title[language]} | AutoParts</title>
        <meta name="description" content={defaults.subtitle[language]} />
      </Helmet>

      <Layout>
        {/* Hero */}
        <section className="border-b border-border bg-gradient-dark py-16">
          <div className="container">
            <h1 className="mb-4 font-display text-4xl font-bold md:text-5xl">
              <InlineEdit
                contentKey="contact_title"
                fallback={defaults.title[language]}
                as="span"
              />
            </h1>
            <p className="max-w-2xl text-lg text-muted-foreground">
              <InlineEdit
                contentKey="contact_subtitle"
                fallback={defaults.subtitle[language]}
                as="span"
              />
            </p>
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
                    <Label htmlFor="name">{defaults.name[language]}</Label>
                    <Input
                      id="name"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder={defaults.name[language]}
                    />
                    {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">{defaults.phone[language]}</Label>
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
                    <Label htmlFor="message">{defaults.message[language]}</Label>
                    <Textarea
                      id="message"
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder={defaults.message[language]}
                      rows={5}
                    />
                    {errors.message && <p className="text-sm text-destructive">{errors.message}</p>}
                  </div>

                  <Button type="submit" className="w-full gap-2 bg-gradient-primary" disabled={isLoading}>
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <InlineEdit
                          contentKey="contact_send_button"
                          fallback={defaults.send[language]}
                          as="span"
                        />
                        <Send className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </form>
              </div>

              {/* Contact Info */}
              <div className="space-y-8">
                <h2 className="font-display text-2xl font-bold">
                  <InlineEdit
                    contentKey="contact_info_title"
                    fallback={defaults.contactInfo[language]}
                    as="span"
                  />
                </h2>

                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <Phone className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="mb-1 font-medium">
                        <InlineEdit
                          contentKey="contact_phone_label"
                          fallback={defaults.phoneLabel[language]}
                          as="span"
                        />
                      </h3>
                      <p className="text-muted-foreground">
                        <InlineEdit
                          contentKey="contact_phone_1"
                          fallback="+998 90 123 45 67"
                          as="span"
                        />
                      </p>
                      <p className="text-muted-foreground">
                        <InlineEdit
                          contentKey="contact_phone_2"
                          fallback="+998 91 234 56 78"
                          as="span"
                        />
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <Mail className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="mb-1 font-medium">Email</h3>
                      <p className="text-muted-foreground">
                        <InlineEdit
                          contentKey="contact_email_1"
                          fallback="info@autoparts.uz"
                          as="span"
                        />
                      </p>
                      <p className="text-muted-foreground">
                        <InlineEdit
                          contentKey="contact_email_2"
                          fallback="sales@autoparts.uz"
                          as="span"
                        />
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <MapPin className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="mb-1 font-medium">
                        <InlineEdit
                          contentKey="contact_address_label"
                          fallback={defaults.addressLabel[language]}
                          as="span"
                        />
                      </h3>
                      <p className="text-muted-foreground">
                        <InlineEdit
                          contentKey="contact_address"
                          fallback={defaults.address[language]}
                          as="span"
                        />
                      </p>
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
