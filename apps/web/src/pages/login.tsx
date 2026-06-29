import { useState } from 'react';
import { useLocation } from 'wouter';
import { usePostAuthLogin } from '@workspace/api-client-react';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [, setLocation] = useLocation();

  const loginMutation = usePostAuthLogin({
    mutation: {
      onSuccess: (data) => {
        localStorage.setItem('token', data.data.token);
        setLocation('/dashboard');
      },
      onError: (error) => {
        alert('Giriş başarısız: ' + error.message);
      },
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({ data: { email, password } });
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="bg-card/50 backdrop-blur-sm p-8 rounded-lg border border-border w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-2 text-primary">NEXUS</h1>
        <p className="text-muted-foreground text-center mb-8">Kulüp & Etkinlik Yönetim Platformu</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Şifre</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loginMutation.isPending}
            className="w-full bg-primary text-primary-foreground py-2 rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {loginMutation.isPending ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>
        
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Hesabınız yok mu?{' '}
          <a href="/register" className="text-primary hover:underline">
            Kayıt Ol
          </a>
        </p>
      </div>
    </div>
  );
}
