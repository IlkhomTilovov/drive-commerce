import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { z } from 'zod';

const authSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const Auth: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  
  const { signIn, signUp, user } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const texts = {
    uz: {
      loginTitle: 'Hisobga kirish',
      signupTitle: 'Roʻyxatdan oʻtish',
      email: 'Email',
      password: 'Parol',
      loginBtn: 'Kirish',
      signupBtn: 'Roʻyxatdan oʻtish',
      noAccount: 'Hisobingiz yoʻqmi?',
      hasAccount: 'Hisobingiz bormi?',
      switchToSignup: 'Roʻyxatdan oʻting',
      switchToLogin: 'Kiring',
      successLogin: 'Muvaffaqiyatli kirdingiz!',
      successSignup: 'Muvaffaqiyatli roʻyxatdan oʻtdingiz!',
      error: 'Xatolik yuz berdi',
    },
    ru: {
      loginTitle: 'Вход в аккаунт',
      signupTitle: 'Регистрация',
      email: 'Email',
      password: 'Пароль',
      loginBtn: 'Войти',
      signupBtn: 'Зарегистрироваться',
      noAccount: 'Нет аккаунта?',
      hasAccount: 'Уже есть аккаунт?',
      switchToSignup: 'Зарегистрируйтесь',
      switchToLogin: 'Войти',
      successLogin: 'Успешный вход!',
      successSignup: 'Успешная регистрация!',
      error: 'Произошла ошибка',
    },
    en: {
      loginTitle: 'Sign in to your account',
      signupTitle: 'Create an account',
      email: 'Email',
      password: 'Password',
      loginBtn: 'Sign In',
      signupBtn: 'Sign Up',
      noAccount: "Don't have an account?",
      hasAccount: 'Already have an account?',
      switchToSignup: 'Sign up',
      switchToLogin: 'Sign in',
      successLogin: 'Successfully signed in!',
      successSignup: 'Successfully signed up!',
      error: 'An error occurred',
    },
  };

  const t = texts[language];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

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
      if (isLogin) {
        const { error } = await signIn(email, password);
        if (error) {
          toast({
            variant: 'destructive',
            title: t.error,
            description: error.message,
          });
        } else {
          toast({
            title: t.successLogin,
          });
          navigate('/');
        }
      } else {
        const { error } = await signUp(email, password);
        if (error) {
          toast({
            variant: 'destructive',
            title: t.error,
            description: error.message,
          });
        } else {
          toast({
            title: t.successSignup,
          });
          navigate('/');
        }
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
        <title>{isLogin ? t.loginTitle : t.signupTitle} | AutoParts</title>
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
              {isLogin ? t.loginTitle : t.signupTitle}
            </h1>
            <p className="mb-8 text-muted-foreground">
              {isLogin ? t.noAccount : t.hasAccount}{' '}
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-primary hover:underline"
              >
                {isLogin ? t.switchToSignup : t.switchToLogin}
              </button>
            </p>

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
                    placeholder="email@example.com"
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
                    {isLogin ? t.loginBtn : t.signupBtn}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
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
