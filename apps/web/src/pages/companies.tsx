import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useGetCompanies, usePostCompanies, useDeleteCompaniesId, type CompanyInput } from '@workspace/api-client-react';
import { Layout } from '../components/layout';

export function CompaniesPage() {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<CompanyInput>({ name: '', email: '', contactPerson: '', industry: '', notes: '' });
  const queryClient = useQueryClient();

  const { data: companiesResponse } = useGetCompanies();
  const companies = companiesResponse?.data || [];

  const createMutation = usePostCompanies({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [['/companies']] });
        setShowForm(false);
        setFormData({ name: '', email: '', contactPerson: '', industry: '', notes: '' });
      },
    },
  });

  const deleteMutation = useDeleteCompaniesId({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [['/companies']] });
      },
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ data: formData });
  };

  const filteredCompanies = companies.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="p-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Sponsor Yönetimi</h1>
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90"
          >
            {showForm ? 'İptal' : 'Yeni Sponsor'}
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="mb-6 bg-card/50 p-6 rounded-lg border border-border space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <input
                placeholder="Şirket Adı *"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="px-3 py-2 bg-background border border-input rounded-md"
                required
              />
              <input
                placeholder="Email *"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="px-3 py-2 bg-background border border-input rounded-md"
                required
              />
              <input
                placeholder="İletişim Kişisi"
                value={formData.contactPerson || ''}
                onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                className="px-3 py-2 bg-background border border-input rounded-md"
              />
              <input
                placeholder="Sektör"
                value={formData.industry || ''}
                onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                className="px-3 py-2 bg-background border border-input rounded-md"
              />
            </div>
            <textarea
              placeholder="Notlar"
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-input rounded-md"
              rows={3}
            />
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90"
            >
              {createMutation.isPending ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </form>
        )}

        <input
          placeholder="Ara..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-md px-3 py-2 bg-background border border-input rounded-md mb-4"
        />

        <div className="bg-card/50 backdrop-blur-sm rounded-lg border border-border overflow-hidden">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="px-4 py-3 text-left">Şirket</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">İletişim</th>
                <th className="px-4 py-3 text-left">Sektör</th>
                <th className="px-4 py-3 text-left">Durum</th>
                <th className="px-4 py-3 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {filteredCompanies.map((company) => (
                <tr key={company.id} className="border-t border-border hover:bg-white/5">
                  <td className="px-4 py-3">{company.name}</td>
                  <td className="px-4 py-3">{company.email}</td>
                  <td className="px-4 py-3">{company.contactPerson || '-'}</td>
                  <td className="px-4 py-3">{company.industry || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs ${
                      company.status === 'pending' ? 'bg-yellow-500/20 text-yellow-500' :
                      company.status === 'sent' ? 'bg-green-500/20 text-green-500' :
                      company.status === 'failed' ? 'bg-red-500/20 text-red-500' :
                      'bg-gray-500/20 text-gray-500'
                    }`}>
                      {company.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => deleteMutation.mutate({ id: company.id })}
                      className="text-destructive hover:underline text-sm"
                    >
                      Sil
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
