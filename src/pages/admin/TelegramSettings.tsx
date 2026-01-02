import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Bot, Save, TestTube, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

const extractBotToken = (raw: string) => {
  const match = raw.match(/(\d+:[A-Za-z0-9_-]{20,})/);
  return (match?.[1] ?? raw).trim();
};

const TelegramSettings: React.FC = () => {
  const queryClient = useQueryClient();
  const [botToken, setBotToken] = useState('');
  const [chatId, setChatId] = useState('');
  const [isEnabled, setIsEnabled] = useState(false);
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');

  const { data: settings, isLoading } = useQuery({
    queryKey: ['telegram-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('telegram_settings')
        .select('*')
        .limit(1)
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      return data;
    },
  });

  useEffect(() => {
    if (settings) {
      setBotToken(extractBotToken(settings.bot_token || ''));
      setChatId((settings.chat_id || '').trim());
      setIsEnabled(settings.is_enabled || false);
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      const normalizedToken = botToken ? extractBotToken(botToken) : null;
      const normalizedChatId = chatId ? chatId.trim() : null;

      if (settings?.id) {
        const { error } = await supabase
          .from('telegram_settings')
          .update({
            bot_token: normalizedToken,
            chat_id: normalizedChatId,
            is_enabled: isEnabled,
          })
          .eq('id', settings.id);
        if (error) throw error;
        return;
      }

      const { error } = await supabase.from('telegram_settings').insert({
        bot_token: normalizedToken,
        chat_id: normalizedChatId,
        is_enabled: isEnabled,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['telegram-settings'] });
      toast.success('Sozlamalar saqlandi');
    },
    onError: () => {
      toast.error('Xatolik yuz berdi');
    },
  });

  const testConnection = async () => {
    const normalizedToken = extractBotToken(botToken);
    const normalizedChatId = chatId.trim();

    if (!normalizedToken || !normalizedChatId) {
      toast.error('Bot token va Chat ID kiritilishi kerak');
      return;
    }

    setTestStatus('testing');

    try {
      const { data, error } = await supabase.functions.invoke('telegram-test', {
        body: {
          botToken: normalizedToken,
          chatId: normalizedChatId,
        },
      });

      if (error) throw error;

      if (data?.ok) {
        setTestStatus('success');
        toast.success('Test xabari yuborildi!');
      } else {
        setTestStatus('error');
        toast.error(`Xatolik: ${data?.error ?? 'Noma’lum xatolik'}`);
      }
    } catch (error) {
      setTestStatus('error');
      toast.error("Telegram bilan bog'lanishda xatolik");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p>Yuklanmoqda...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold">Telegram Sozlamalari</h1>
        <p className="text-muted-foreground">
          Yangi buyurtmalar haqida Telegram orqali xabar olish
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" />
            Telegram Bot sozlamalari
          </CardTitle>
          <CardDescription>
            Telegram bot yaratish uchun @BotFather ga murojaat qiling
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Enable Switch */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="enabled">Telegram bildirishnomalarini yoqish</Label>
              <p className="text-sm text-muted-foreground">
                Yangi buyurtmalarda avtomatik xabar yuboriladi
              </p>
            </div>
            <Switch
              id="enabled"
              checked={isEnabled}
              onCheckedChange={setIsEnabled}
            />
          </div>

          {/* Bot Token */}
          <div className="space-y-2">
            <Label htmlFor="botToken">Bot Token</Label>
            <Input
              id="botToken"
              type="password"
              placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz..."
              value={botToken}
              onChange={(e) => setBotToken(extractBotToken(e.target.value))}
            />
            <p className="text-xs text-muted-foreground">
              @BotFather dan olingan bot token
            </p>
          </div>

          {/* Chat ID */}
          <div className="space-y-2">
            <Label htmlFor="chatId">Chat ID</Label>
            <Input
              id="chatId"
              placeholder="-1001234567890 yoki @channel_username"
              value={chatId}
              onChange={(e) => setChatId(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Xabar yuboriladigan guruh yoki kanal ID si
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t">
            <Button
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
            >
              <Save className="h-4 w-4 mr-2" />
              {saveMutation.isPending ? 'Saqlanmoqda...' : 'Saqlash'}
            </Button>

            <Button
              variant="outline"
              onClick={testConnection}
              disabled={testStatus === 'testing' || !botToken || !chatId}
            >
              {testStatus === 'testing' ? (
                <>Tekshirilmoqda...</>
              ) : testStatus === 'success' ? (
                <>
                  <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
                  Muvaffaqiyatli
                </>
              ) : testStatus === 'error' ? (
                <>
                  <XCircle className="h-4 w-4 mr-2 text-destructive" />
                  Xatolik
                </>
              ) : (
                <>
                  <TestTube className="h-4 w-4 mr-2" />
                  Test xabari
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Qanday sozlash kerak?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="font-medium">1. Bot yaratish:</p>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
              <li>Telegram'da @BotFather ni oching</li>
              <li>/newbot buyrug'ini yuboring</li>
              <li>Bot nomini va username'ini kiriting</li>
              <li>Olingan token'ni yuqoridagi maydonga kiriting</li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-medium">2. Chat ID olish:</p>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
              <li>Botni guruhga qo'shing</li>
              <li>@getidsbot ni guruhga qo'shing va ID ni oling</li>
              <li>Yoki kanal uchun @username dan foydalaning</li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-medium">3. Tekshirish:</p>
            <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
              <li>"Test xabari" tugmasini bosing</li>
              <li>Telegram'da xabar kelganini tekshiring</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TelegramSettings;
