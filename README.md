# SYSTEM // Solo Leveling Hatırlatıcı

Solo Leveling temalı, çevrimdışı çalışabilen (PWA) seviye atlamalı görev ve hatırlatıcı uygulaması.

## Hızlı Yayınlama (Ücretsiz)
1. **Netlify Drop:** https://app.netlify.com/drop adresine git ve bu klasörü sürükleyip bırak.
2. **GitHub Pages:** Bu dosyaları bir GitHub reposuna yükle → Settings → Pages → Branch: `main` seç.
3. **Vercel:** Klasörü Vercel'e yükle; `index.html` otomatik açılır.

## Mobil Uygulama (PWA) Kurulumu
- Yayınladıktan sonra telefon tarayıcısından açıp **Ana Ekrana Ekle** diyerek uygulama gibi kurabilirsin.
- Service Worker (`sw.js`) ve yerel stiller sayesinde internet kesilse bile çevrimdışı çalışır.

## Kaydetme & Yedekleme
- Tüm seviye, stat, ırk, sınıf, ünvan, boss ve görev verilerin tarayıcında (`localStorage`) otomatik kaydedilir.
- Sağ üstteki **Ayarlar (⚙) → Veri Yedekle / Yükle** menüsünden `.json` dosyasını indirebilir veya başka cihaza aktarabilirsin.
