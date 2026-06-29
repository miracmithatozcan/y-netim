import { useGetDashboard } from '@workspace/api-client-react';
import { Layout } from '../components/layout';

export function DashboardPage() {
  const { data, isLoading } = useGetDashboard();

  if (isLoading) return <Layout><div className="p-8">Yükleniyor...</div></Layout>;

  const stats = data?.data;

  return (
    <Layout>
      <div className="p-8">
        <h1 className="text-3xl font-bold mb-8">Komuta Merkezi</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Toplam Sponsorlar */}
          <div className="bg-card/50 backdrop-blur-sm p-6 rounded-lg border border-border">
            <h3 className="text-muted-foreground text-sm mb-2">Toplam Sponsorlar</h3>
            <p className="text-3xl font-bold">{stats?.totalCompanies || 0}</p>
            <div className="mt-4 space-y-1">
              <div className="flex justify-between text-xs">
                <span>Bekleyen:</span>
                <span className="text-yellow-500">{stats?.companiesByStatus.pending || 0}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Gönderildi:</span>
                <span className="text-green-500">{stats?.companiesByStatus.sent || 0}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Başarısız:</span>
                <span className="text-red-500">{stats?.companiesByStatus.failed || 0}</span>
              </div>
            </div>
          </div>

          {/* Toplam Katılımcılar */}
          <div className="bg-card/50 backdrop-blur-sm p-6 rounded-lg border border-border">
            <h3 className="text-muted-foreground text-sm mb-2">Toplam Katılımcılar</h3>
            <p className="text-3xl font-bold">{stats?.totalParticipants || 0}</p>
            <div className="mt-4 space-y-1">
              <div className="flex justify-between text-xs">
                <span>Kayıtlı:</span>
                <span>{stats?.participantsByStatus.registered || 0}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Onaylı:</span>
                <span className="text-blue-500">{stats?.participantsByStatus.confirmed || 0}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Giriş Yaptı:</span>
                <span className="text-green-500">{stats?.participantsByStatus.checkedIn || 0}</span>
              </div>
            </div>
          </div>

          {/* Finansal Durum */}
          <div className="bg-card/50 backdrop-blur-sm p-6 rounded-lg border border-border">
            <h3 className="text-muted-foreground text-sm mb-2">Net Bakiye</h3>
            <p className="text-3xl font-bold">₺{parseFloat(stats?.financeSummary.netBalance || '0').toLocaleString('tr-TR')}</p>
            <div className="mt-4 space-y-1">
              <div className="flex justify-between text-xs">
                <span>Gelir:</span>
                <span className="text-green-500">₺{parseFloat(stats?.financeSummary.totalIncome || '0').toLocaleString('tr-TR')}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Gider:</span>
                <span className="text-red-500">₺{parseFloat(stats?.financeSummary.totalExpense || '0').toLocaleString('tr-TR')}</span>
              </div>
            </div>
          </div>

          {/* Kampanyalar */}
          <div className="bg-card/50 backdrop-blur-sm p-6 rounded-lg border border-border">
            <h3 className="text-muted-foreground text-sm mb-2">Kampanyalar</h3>
            <p className="text-3xl font-bold">{stats?.totalCampaigns || 0}</p>
            <div className="mt-4">
              <div className="flex justify-between text-xs">
                <span>Aktif:</span>
                <span className="text-primary">{stats?.activeCampaigns || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
