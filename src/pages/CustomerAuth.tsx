import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Mail, Lock, ArrowRight, Loader2, User, Phone, ArrowLeft, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { useCustomerAuth } from '@/contexts/CustomerAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email('Email noto\'g\'ri'),
  password: z.string().min(6, 'Parol kamida 6 ta belgi bo\'lishi kerak'),
});

const registerSchema = z.object({
  email: z.string().email('Email noto\'g\'ri'),
  password: z.string().min(6, 'Parol kamida 6 ta belgi bo\'lishi kerak'),
  confirmPassword: z.string().min(6, 'Parolni tasdiqlang'),
  fullName: z.string().min(3, 'Ism kamida 3 ta harf bo\'lishi kerak'),
  phone: z.string().min(9, 'Telefon raqami noto\'g\'ri'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Parollar mos kelmaydi',
  path: ['confirmPassword'],
});

const CustomerAuth: React.FC = () => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // Register form
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regFullName, setRegFullName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  
  const { signIn, signUp, user, customer, isBlocked } = useCustomerAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && customer && !isBlocked) {
      navigate('/cabinet');
    }
  }, [user, customer, isBlocked, navigate]);

  const texts = {
    uz: {
      title: 'Shaxsiy kabinet',
      login: 'Kirish',
      register: 'Ro\'yxatdan o\'tish',
      email: 'Email',
      password: 'Parol',
      confirmPassword: 'Parolni tasdiqlang',
      fullName: 'To\'liq ism',
      phone: 'Telefon',
      loginBtn: 'Kirish',
      registerBtn: 'Ro\'yxatdan o\'tish',
      successLogin: 'Muvaffaqiyatli kirdingiz!',
      successRegister: 'Ro\'yxatdan o\'tdingiz! Tizimga kirishingiz mumkin.',
      error: 'Xatolik yuz berdi',
      backToHome: 'Bosh sahifaga',
      alreadyHaveAccount: 'Akkauntingiz bormi?',
      noAccount: 'Akkauntingiz yo\'qmi?',
      customerPortal: 'Mijoz portali - shartnomalar va to\'lovlarni kuzating',
      blockedAccount: 'Akkountingiz vaqtincha bloklangan',
      pendingAccount: 'Akkountingiz hali admin tomonidan tasdiqlanmagan',
      rejectedAccount: 'Akkountingiz rad etilgan',
      invalidCredentials: 'Login yoki parol noto\'g\'ri',
      phoneExists: 'Bu telefon raqami allaqachon ro\'yxatdan o\'tgan',
      emailExists: 'Bu email allaqachon ro\'yxatdan o\'tgan',
      passwordMismatch: 'Parollar mos kelmaydi',
      registrationPending: 'Akkountingiz muvaffaqiyatli yaratildi. Admin tomonidan tasdiqlangandan so\'ng kirishingiz mumkin.',
    },
    ru: {
      title: 'Личный кабинет',
      login: 'Вход',
      register: 'Регистрация',
      email: 'Email',
      password: 'Пароль',
      confirmPassword: 'Подтвердите пароль',
      fullName: 'Полное имя',
      phone: 'Телефон',
      loginBtn: 'Войти',
      registerBtn: 'Зарегистрироваться',
      successLogin: 'Успешный вход!',
      successRegister: 'Регистрация завершена! Теперь вы можете войти.',
      error: 'Произошла ошибка',
      backToHome: 'На главную',
      alreadyHaveAccount: 'Уже есть аккаунт?',
      noAccount: 'Нет аккаунта?',
      customerPortal: 'Личный кабинет - следите за договорами и платежами',
      blockedAccount: 'Ваш аккаунт временно заблокирован',
      pendingAccount: 'Ваш аккаунт ожидает подтверждения администратора',
      rejectedAccount: 'Ваш аккаунт отклонен',
      invalidCredentials: 'Неверный логин или пароль',
      phoneExists: 'Этот номер телефона уже зарегистрирован',
      emailExists: 'Этот email уже зарегистрирован',
      passwordMismatch: 'Пароли не совпадают',
      registrationPending: 'Ваш аккаунт успешно создан. Вы сможете войти после подтверждения администратором.',
    },
    en: {
      title: 'Personal Cabinet',
      login: 'Login',
      register: 'Register',
      email: 'Email',
      password: 'Password',
      confirmPassword: 'Confirm Password',
      fullName: 'Full Name',
      phone: 'Phone',
      loginBtn: 'Sign In',
      registerBtn: 'Sign Up',
      successLogin: 'Successfully signed in!',
      successRegister: 'Registration complete! You can now sign in.',
      error: 'An error occurred',
      backToHome: 'Back to Home',
      alreadyHaveAccount: 'Already have an account?',
      noAccount: 'Don\'t have an account?',
      customerPortal: 'Customer portal - track your contracts and payments',
      blockedAccount: 'Your account is temporarily blocked',
      pendingAccount: 'Your account is awaiting admin approval',
      rejectedAccount: 'Your account has been rejected',
      invalidCredentials: 'Invalid email or password',
      phoneExists: 'This phone number is already registered',
      emailExists: 'This email is already registered',
      passwordMismatch: 'Passwords do not match',
      registrationPending: 'Your account was successfully created. You can log in after admin approval.',
    },
  };

  const t = texts[language];

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setGlobalError(null);
    setSuccessMessage(null);

    const result = loginSchema.safeParse({ email: loginEmail, password: loginPassword });
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        fieldErrors[err.path[0] as string] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setIsLoading(true);

    try {
      const { error, blocked, pending, rejected } = await signIn(loginEmail, loginPassword);
      if (error) {
        if (blocked) {
          setGlobalError(t.blockedAccount);
        } else if (pending) {
          setGlobalError(t.pendingAccount);
        } else if (rejected) {
          setGlobalError(t.rejectedAccount);
        } else {
          setGlobalError(error.message);
        }
        toast.error(error.message);
      } else {
        toast.success(t.successLogin);
        navigate('/cabinet');
      }
    } catch (error) {
      setGlobalError(t.error);
      toast.error(t.error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setGlobalError(null);
    setSuccessMessage(null);

    const result = registerSchema.safeParse({
      email: regEmail,
      password: regPassword,
      confirmPassword: regConfirmPassword,
      fullName: regFullName,
      phone: regPhone,
    });
    
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        fieldErrors[err.path[0] as string] = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setIsLoading(true);

    try {
      const { error, pendingApproval } = await signUp(regEmail, regPassword, regFullName, regPhone);
      if (error) {
        setGlobalError(error.message);
        toast.error(error.message);
      } else {
        // Show pending approval message instead of switching to login
        if (pendingApproval) {
          setSuccessMessage(t.registrationPending);
          toast.success(t.registrationPending);
        }
        // Clear registration form
        setRegEmail('');
        setRegPassword('');
        setRegConfirmPassword('');
        setRegFullName('');
        setRegPhone('');
      }
    } catch (error) {
      setGlobalError(t.error);
      toast.error(t.error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>{t.title} | AutoParts</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="flex min-h-screen">
        {/* Left Side - Form */}
        <div className="flex w-full flex-col justify-center px-8 lg:w-1/2 lg:px-16">
          <div className="mx-auto w-full max-w-md">
            {/* Back to Home */}
            <Button variant="ghost" size="sm" asChild className="mb-6 -ml-2">
              <Link to="/">
                <ArrowLeft className="h-4 w-4 mr-2" />
                {t.backToHome}
              </Link>
            </Button>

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
            <h1 className="mb-2 font-display text-3xl font-bold">{t.title}</h1>
            <p className="mb-6 text-muted-foreground">{t.customerPortal}</p>

            {/* Global Error Alert */}
            {globalError && (
              <Alert variant="destructive" className="mb-4">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{globalError}</AlertDescription>
              </Alert>
            )}

            {/* Success Message Alert */}
            {successMessage && (
              <Alert className="mb-4 border-green-500 bg-green-50 text-green-800 dark:bg-green-950 dark:text-green-200">
                <AlertDescription className="flex items-center gap-2">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {successMessage}
                </AlertDescription>
              </Alert>
            )}

            {/* Tabs */}
            <Tabs value={tab} onValueChange={(v) => { setTab(v as 'login' | 'register'); setGlobalError(null); setSuccessMessage(null); setErrors({}); }}>
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login">{t.login}</TabsTrigger>
                <TabsTrigger value="register">{t.register}</TabsTrigger>
              </TabsList>

              {/* Login Tab */}
              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">{t.email}</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="login-email"
                        type="email"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="pl-10"
                        placeholder="email@example.com"
                        disabled={isLoading}
                      />
                    </div>
                    {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-password">{t.password}</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="pl-10 pr-10"
                        placeholder="••••••••"
                        disabled={isLoading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
                  </div>

                  <Button type="submit" className="w-full gap-2 bg-gradient-primary" disabled={isLoading}>
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        {t.loginBtn}
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>

                  <p className="text-center text-sm text-muted-foreground">
                    {t.noAccount}{' '}
                    <button type="button" onClick={() => setTab('register')} className="text-primary hover:underline">
                      {t.register}
                    </button>
                  </p>
                </form>
              </TabsContent>

              {/* Register Tab */}
              <TabsContent value="register">
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="reg-fullname">{t.fullName} *</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="reg-fullname"
                        type="text"
                        value={regFullName}
                        onChange={(e) => setRegFullName(e.target.value)}
                        className="pl-10"
                        placeholder="Ism Familiya"
                        disabled={isLoading}
                      />
                    </div>
                    {errors.fullName && <p className="text-sm text-destructive">{errors.fullName}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-phone">{t.phone} *</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="reg-phone"
                        type="tel"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className="pl-10"
                        placeholder="+998 90 123 45 67"
                        disabled={isLoading}
                      />
                    </div>
                    {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-email">{t.email} *</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="reg-email"
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="pl-10"
                        placeholder="email@example.com"
                        disabled={isLoading}
                      />
                    </div>
                    {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-password">{t.password} *</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="pl-10 pr-10"
                        placeholder="••••••••"
                        disabled={isLoading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reg-confirm-password">{t.confirmPassword} *</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="reg-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        className="pl-10 pr-10"
                        placeholder="••••••••"
                        disabled={isLoading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.confirmPassword && <p className="text-sm text-destructive">{errors.confirmPassword}</p>}
                  </div>

                  <Button type="submit" className="w-full gap-2 bg-gradient-primary" disabled={isLoading}>
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        {t.registerBtn}
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>

                  <p className="text-center text-sm text-muted-foreground">
                    {t.alreadyHaveAccount}{' '}
                    <button type="button" onClick={() => setTab('login')} className="text-primary hover:underline">
                      {t.login}
                    </button>
                  </p>
                </form>
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Right Side - Image */}
        <div className="relative hidden bg-gradient-dark lg:block lg:w-1/2">
          <div className="absolute inset-0 bg-primary/10" />
          <div className="absolute inset-0 flex items-center justify-center p-16">
            <div className="text-center">
              <div className="mb-8 flex h-24 w-24 mx-auto items-center justify-center rounded-2xl bg-gradient-primary shadow-glow">
                <User className="h-12 w-12 text-primary-foreground" />
              </div>
              <h2 className="mb-4 font-display text-4xl font-bold">
                {language === 'uz'
                  ? 'Shaxsiy Kabinet'
                  : language === 'ru'
                  ? 'Личный Кабинет'
                  : 'Personal Cabinet'}
              </h2>
              <p className="text-muted-foreground max-w-md">
                {language === 'uz'
                  ? 'Shartnomalaringiz, to\'lovlaringiz va qarzlaringizni kuzating'
                  : language === 'ru'
                  ? 'Отслеживайте договоры, платежи и задолженности'
                  : 'Track your contracts, payments and debts'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default CustomerAuth;
