import { useState } from 'react';
import { useLocation } from 'wouter';
import { usePostAuthRegister } from '@workspace/api-client-react';

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [, setLocation] = useLocation();

  const registerMutation = usePostAuthRegister({
    mutation: {
      onSuccess: (data) => {
        localStorage.setItem('token', data.data.token);
        setLocation('/dashboard');
      },
      onError: (error) => {
        alert('Kayıt başarısız: ' + error.message);
      },
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    registerMutation.mutate({ data: { name, email, password } });
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="bg-card/50 backdrop-blur-sm p-8 rounded-lg border border-border w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-2 text-primary">NEXUS</h1>
        <p className="text-muted-foreground text-center mb-8">Hesap Oluştur</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Ad Soyad</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
              required
            />
          </div>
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
              minLength={6}
            />
          </div>
          <button
            type="submit"
            disabled={registerMutation.isPending}
            className="w-full bg-primary text-primary-foreground py-2 rounded-md hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {registerMutation.isPending ? 'Kaydediliyor...' : 'Kayıt Ol'}
          </button>
        </form>
        
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Zaten hesabınız var mı?{' '}
          <a href="/" className="text-primary hover:underline">
            Giriş Yap
          </a>
        </p>
      </div>
    </div>
  );
}
