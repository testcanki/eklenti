# Premiere Pro AI Altyazı Eklentisi – Ürün Özeti

Bu repo, Adobe Premiere Pro için lisanslı, yapay zekâ destekli altyazı üretimi yapan eklenti ürününün gereksinim ve tasarım özetini içerir. Amaç, profesyonel görünümlü bir panel, kolay kurulum (EXE tabanlı kurulum) ve süreli lisans yönetimiyle satışa hazır bir paket sunmaktır.

## Hedefler

- **Tek tıkla altyazı üretimi** (AI tabanlı, zaman kodlu SRT/PrPro Captions oluşturma).
- **Profesyonel UI/UX** (temiz, modern, yüksek kontrast ve erişilebilir tasarım).
- **Lisans kontrolü** (30 gün / 1 yıl, çevrimiçi doğrulama + offline tolerans).
- **Kolay kurulum** (Windows için EXE installer, imzalı paket).

## Çekirdek Özellikler

1. **AI Altyazı Oluşturma**
   - Ses izinden otomatik transkripsiyon.
   - Türkçe ve çok dilli destek.
   - Konuşmacı bazlı etiketleme (opsiyonel).
   - Noktalama ve büyük/küçük harf düzeltme.

2. **Premiere Pro Entegrasyonu**
   - Seçili sekansın sesini çıkarma.
   - Altyazıyı timecode uyumlu oluşturma.
   - SRT / VTT dışa aktarma ve doğrudan Captions track’e import.

3. **Lisanslama**
   - 30 günlük deneme ve 1 yıllık lisans.
   - Online doğrulama, lisans durumu panelde görünür.
   - Son doğrulamadan sonra kısa süreli offline çalışma (ör. 7 gün).

4. **Pro UI Tasarım**
   - Modern panel tasarımı (UXP panel/CEP panel standardına uygun).
   - Durum göstergeleri (işleniyor, lisans geçerli, hata vb.).
   - Minimal sürtünme, anlaşılır call-to-action butonları.

## Önerilen Mimari

- **UI Panel:** UXP (tercih) veya CEP tabanlı panel.
- **Transkripsiyon Servisi:**
  - Bulut (API tabanlı) veya lokal model (Whisper gibi).
  - Bulut kullanımında token bazlı maliyet kontrolü.
- **Lisans Sunucusu:**
  - Basit lisans API (JWT / signed license payload).
  - Aktivasyon/deaktivasyon yönetimi.

## Kurulum ve Dağıtım

- **Windows için EXE kurulum**
  - UXP package + imzalı kurulum.
  - Otomatik güncelleme opsiyonu (gelecek faz).
- **Mac için DMG** (ikincil hedef).

Detaylı EXE paketleme adımları için `docs/installer_windows.md` dosyasını inceleyin.

## Müşteriye Sunum

- Profesyonel landing page + kısa demo video.
- Lisans yönetimi paneli (kullanıcı portalı).
- Net fiyatlandırma ve planlar.

## Prototip Panel

Bu repoda UXP tabanlı panelin ilk prototipi yer alır. Panel, lisans durumunu gösteren, hata logları sunan ve altyazı üretimini tetiklemeye hazır bir arayüz sağlar.

- `plugin/manifest.json` ile UXP paneli tanımlanır.
- `plugin/index.html` arayüzü sağlar.
- `plugin/main.js` hata loglarını ve lisans doğrulama istemlerini yönetir.

### Paneli Çalıştırma (Geliştirici Modu)

1. Adobe UXP Developer Tool ile yeni bir proje ekleyin.
2. `plugin` klasörünü seçin.
3. Premiere Pro üzerinde paneli açın.

> Not: Lisans doğrulama ve altyazı üretimi için sunucu entegrasyonu gereklidir. Panel şu an backend bağlantısını bekleyen üretim arayüzü olarak hazırlanmıştır.
