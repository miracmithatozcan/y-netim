# NEXUS — Kulüp & Etkinlik Yönetim Platformu

Etkinlik organizatörleri ve kulüp yöneticileri için geliştirilmiş tam kapsamlı yönetim sistemi. Sponsor takibi, katılımcı yönetimi, finans merkezi ve kişiselleştirilmiş mail kampanyası gönderimini tek çatı altında birleştirir.

## Hızlı Başlangıç

### Gereksinimler

- Node.js 24+
- pnpm
- PostgreSQL veritabanı
- Gmail hesabı (App Password etkin)

### Kurulum

```bash
# Bağımlılıkları yükle
pnpm install

# .env dosyasını oluştur ve düzenle
cp .env.example .env

# Veritabanı şemasını oluştur
pnpm db:push

# API sunucusunu başlat
pnpm dev:api

# Yeni terminalde frontend'i başlat (henüz hazır değil, sonraki adımlarda eklenecek)
pnpm dev:web
```

## Proje Yapısı

```
workspace/
├── apps/
│   ├── api-server/          # Express 5 API sunucusu (port 8080)
│   └── web/                 # React + Vite frontend (port 23204)
├── packages/
│   ├── db/                  # Drizzle ORM şemaları
│   ├── api-spec/            # OpenAPI 3.1 spec
│   ├── api-client-react/    # Orval ile üretilen React Query hook'ları
│   └── api-zod/             # Orval ile üretilen Zod şemaları
└── scripts/
```

## Özellikler (Tamamlanan / Devam Eden)

### ✅ Tamamlanan
- **Veritabanı Şeması**: Users, Companies, Participants, Finance, Templates, Campaigns tabloları
- **Auth Sistemi**: JWT ile kayıt/giriş, bcrypt şifre hashleme
- **API Altyapısı**: Express 5, CORS, Pino logging
- **OpenAPI Spec**: Tüm endpoint'lerin tanımı
- **Şirket Yönetimi**: CRUD + toplu CSV import
- **Dashboard Endpoint'i**: İstatistik özeti

### 🚧 Devam Eden
- Katılımcı yönetimi route'ları
- Finans yönetimi route'ları
- Mail taslakları route'ları
- Kampanya yönetimi ve batch mail gönderimi
- Frontend React uygulaması

## Ortam Değişkenleri

`.env` dosyasında bulunması gerekenler:

| Değişken | Zorunlu | Açıklama |
|---|---|---|
| DATABASE_URL | Evet | PostgreSQL bağlantı stringi |
| GMAIL_USER | Evet | Gönderici Gmail adresi |
| GMAIL_APP_PASSWORD | Evet | Gmail uygulama şifresi (16 hane) |
| SESSION_SECRET | Evet | JWT şifreleme anahtarı (min 32 karakter) |
| PORT | Hayır | API sunucu portu (varsayılan: 8080) |
| NODE_ENV | Hayır | development / production |

### Gmail App Password Nasıl Alınır?

1. Google Hesabınıza gidin → Güvenlik
2. "2 Adımlı Doğrulama" açık olmalı
3. Arama kutusuna "Uygulama şifreleri" yazın
4. "Posta" için 16 haneli şifre oluşturun

## API Endpoint'leri

### Auth
- `POST /api/auth/register` - Yeni kullanıcı kaydı
- `POST /api/auth/login` - Kullanıcı girişi
- `GET /api/auth/me` - Mevcut kullanıcı bilgisi (Bearer Token gerekli)

### Dashboard
- `GET /api/dashboard` - Tüm istatistiklerin özeti (Bearer Token gerekli)

### Companies (Sponsorlar)
- `GET /api/companies` - Tüm şirketleri listele
- `GET /api/companies/stats` - Durum istatistikleri
- `POST /api/companies` - Yeni şirket ekle
- `POST /api/companies/import` - Toplu CSV import
- `GET /api/companies/:id` - Tekil şirket
- `PATCH /api/companies/:id` - Şirket güncelle
- `DELETE /api/companies/:id` - Şirket sil

*(Diğer modüller devam ediyor...)*

## Geliştirme Komutları

```bash
# OpenAPI spec'ten kod üret (spec değiştiğinde)
pnpm codegen

# Veritabanı şemasını push et
pnpm db:push

# Drizzle Studio'yu aç
pnpm db:studio

# API sunucusunu geliştirme modunda çalıştır
pnpm dev:api

# Tüm paketlerde typecheck
pnpm typecheck
```

## Sonraki Adımlar

1. ✅ Auth sistemi tamamlandı
2. ✅ Batch mail kampanyaları için veritabanı yapısı hazır (`campaignRecipients`)
3. ⏳ Kalan route'ların yazılması (participants, finance, templates, campaigns)
4. ⏳ Campaign sender servisi (batch mail kuyruğu)
5. ⏳ Frontend React uygulaması
6. ⏳ Bordo/siyah uzay teması UI

## Lisans

MIT