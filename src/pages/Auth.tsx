import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Mail, Lock, ArrowRight, Loader2, Shield, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { z } from 'zod';

const authSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const Auth: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [notAdminError, setNotAdminError] = useState(false);
  
  const { signIn, user, isAdmin, isLoading: authLoading } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();

  // Redirect if already authenticated as admin
  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      navigate('/admin');
    }
  }, [user, isAdmin, authLoading, navigate]);

  const texts = {
    uz: {
      loginTitle: 'Admin kirish',
      email: 'Email',
      password: 'Parol',
      loginBtn: 'Kirish',
      adminOnly: 'Faqat adminlar uchun kirish',
      successLogin: 'Muvaffaqiyatli kirdingiz!',
      error: 'Xatolik yuz berdi',
      notAdminWarning: 'Bu kirish faqat adminlar uchun. Agar siz mijoz bo\'lsangiz, quyidagi havoladan foydalaning.',
      customerLogin: 'Mijoz sifatida kirish',
      invalidCredentials: 'Email yoki parol noto\'g\'ri',
    },
    ru: {
      loginTitle: 'Вход для администратора',
      email: 'Email',
      password: 'Пароль',
      loginBtn: 'Войти',
      adminOnly: 'Только для администраторов',
      successLogin: 'Успешный вход!',
      error: 'Произошла ошибка',
      notAdminWarning: 'Этот вход только для администраторов. Если вы клиент, используйте ссылку ниже.',
      customerLogin: 'Войти как клиент',
      invalidCredentials: 'Неверный email или пароль',
    },
    en: {
      loginTitle: 'Admin Login',
      email: 'Email',
      password: 'Password',
      loginBtn: 'Sign In',
      adminOnly: 'Admin access only',
      successLogin: 'Successfully signed in!',
      error: 'An error occurred',
      notAdminWarning: 'This login is for admins only. If you are a customer, please use the link below.',
      customerLogin: 'Login as Customer',
      invalidCredentials: 'Invalid email or password',
    },
  };

  const t = texts[language];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setNotAdminError(false);

    const result = authSchema.safeParse({ email, password });
    if (!result.success) {
      const fieldErrors: { email?: string; password?: string } = {};
      result.error.errors.forEach((err) => {
        if (err.path[0] === 'email') fieldErrors.email = err.message;
        if (err.path[0] === 'password') fieldErrors.password = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setIsLoading(true);

    try {
      const { error, notAdmin } = await signIn(email, password);
      
      if (notAdmin) {
        setNotAdminError(true);
        setIsLoading(false);
        return;
      }
      
      if (error) {
        const errorMessage = error.message.includes('Invalid login credentials') 
          ? t.invalidCredentials 
          : error.message;
        toast({
          variant: 'destructive',
          title: t.error,
          description: errorMessage,
        });
      } else {
        toast({
          title: t.successLogin,
        });
        navigate('/admin');
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: t.error,
        description: 'Something went wrong',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>{t.loginTitle} | AutoParts</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="flex min-h-screen">
        {/* Left Side - Form */}
        <div className="flex w-full flex-col justify-center px-8 lg:w-1/2 lg:px-16">
          <div className="mx-auto w-full max-w-md">
            {/* Logo */}
            <div className="mb-8 flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-primary">
                <span className="font-display text-xl font-bold text-primary-foreground">AP</span>
              </div>
              <span className="font-display text-xl font-bold tracking-tight">
                Auto<span className="text-primary">Parts</span>
              </span>
            </div>

            {/* Title */}
            <h1 className="mb-2 font-display text-3xl font-bold">
              {t.loginTitle}
            </h1>
            
            {/* Admin Only Notice */}
            <div className="mb-6 flex items-center gap-2 rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
              <Shield className="h-4 w-4 text-primary" />
              <span>{t.adminOnly}</span>
            </div>

            {/* Not Admin Warning */}
            {notAdminError && (
              <Alert variant="destructive" className="mb-6">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="flex flex-col gap-3">
                  <span>{t.notAdminWarning}</span>
                  <Link to="/customer-auth">
                    <Button variant="outline" size="sm" className="w-full">
                      {t.customerLogin}
                    </Button>
                  </Link>
                </AlertDescription>
              </Alert>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">{t.email}</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    placeholder="admin@example.com"
                  />
                </div>
                {errors.email && (
                  <p className="text-sm text-destructive">{errors.email}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">{t.password}</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                    placeholder="••••••••"
                  />
                </div>
                {errors.password && (
                  <p className="text-sm text-destructive">{errors.password}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full gap-2 bg-gradient-primary"
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    {t.loginBtn}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>

            {/* Customer Login Link */}
            <div className="mt-6 text-center text-sm text-muted-foreground">
              <Link to="/customer-auth" className="text-primary hover:underline">
                {t.customerLogin}
              </Link>
            </div>
          </div>
        </div>

        {/* Right Side - Image */}
        <div className="relative hidden bg-gradient-dark lg:block lg:w-1/2">
          <div className="absolute inset-0 bg-primary/10" />
          <div className="absolute inset-0 flex items-center justify-center p-16">
            <div className="text-center">
              <div className="mb-8 flex h-24 w-24 mx-auto items-center justify-center rounded-2xl bg-gradient-primary shadow-glow">
                <span className="font-display text-4xl font-bold text-primary-foreground">AP</span>
              </div>
              <h2 className="mb-4 font-display text-4xl font-bold">
                {language === 'uz'
                  ? 'Premium Avtomobil Qismlari'
                  : language === 'ru'
                  ? 'Премиум Автозапчасти'
                  : 'Premium Auto Parts'}
              </h2>
              <p className="text-muted-foreground">
                {language === 'uz'
                  ? '10 yillik tajriba va minglab mamnun mijozlar'
                  : language === 'ru'
                  ? '10 лет опыта и тысячи довольных клиентов'
                  : '10 years of experience and thousands of satisfied customers'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Auth;
