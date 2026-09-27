# GÖLGE ARENA — 3B Dövüş Oyunu

Tarayıcıda çalışan, Three.js ile yapılmış 3 boyutlu bir dövüş oyunu. Ekran kaymaz; tek bir arenada iki
dövüşçü karşı karşıya gelir. **KAAN**'ı sen klavyeyle yönetirsin, **KURT**'u yapay zekâ yönetir.

## Nasıl çalıştırılır

Kurulum gerekmez. `index.html` dosyasını çift tıklayıp tarayıcıda (Chrome, Edge, Firefox) aç.
Three.js kütüphanesi `lib/` klasöründe hazır olduğundan internet bağlantısı da gerekmez.

İstersen yerel bir sunucuyla da açabilirsin:

```bash
npx serve .      # ya da: python3 -m http.server
```

## Kontroller

| Tuş | Hareket |
| --- | --- |
| `←` `→` | Sağa / sola yürü |
| `↑` | Zıpla (yönle birlikte takla atar) |
| `↓` | Çömel |
| `Z` | Yumruk |
| `X` | Tekme |
| `C` | Korunma (`↓` ile birlikte alçak blok) |
| `Esc` / `P` | Duraklat |
| `M` | Müziği aç / kapat |

Alternatif tuşlar: `W A S D` + `J` (yumruk) `K` (tekme) `L` (korunma).

## Özel hareketler

`→` her zaman **rakibe doğru** yön demektir (karakter sağa ya da sola baksa da).

| Komut | Hareket |
| --- | --- |
| `↓` `→` + `Z` | **Ateş Topu**: enerji topu fırlatır |
| `→` `↓` `→` + `Z` | **Ejderha Yumruğu**: yükselen aparkat, başlangıçta hasar almaz |
| `↓` `←` + `X` | **Kasırga Tekmesi**: dönerek ilerler, birden çok kez vurur |
| `→` `→` / `←` `←` | İleri / geri atılma |
| `→` `→` + `X` | **Uçan Diz** |
| Havada `↓` + `X` | **Şahin Dalışı**: çapraz aşağı dalış tekmesi |
| Yakında `C` + `Z` | **Fırlatma**: bloğu kırar, rakibi arkana atar |
| `Z` `Z` `Z` | 3 vuruşluk yumruk kombosu (son vuruş rakibi yere serer) |
| `X` `X` | Tekme + dönen ters tekme |
| `↓`+`Z` → `↓`+`X` | Çömelerek yumruk → süpürme |
| Öfke barı dolunca `Z`+`X` | **ÖFKE FIRTINASI**: süper kombo |

## Oyun kuralları ve ipuçları

- Raund 99 saniyedir. İki raund kazanan maçı alır.
- Havadan gelen saldırılar **ayakta**, süpürme tekmesi **çömelerek** bloklanır.
- Normal bir vuruş değdiğinde özel harekete geçebilirsin (ör. `Z` `Z` → `↓` `→` + `Z`).
- Öfke barı vurdukça ve darbe aldıkça dolar.
- Aynı komboda art arda gelen vuruşların hasarı giderek azalır.
- Yapay zekânın üç zorluk seviyesi var: **Kolay**, **Orta** ve **Zor**. Bu seviyeler tepki süresini, blok oranını,
  hava saldırılarına karşılık vermesini ve kombo becerisini değiştirir.

## Dosya yapısı

```
index.html        Sayfa, arayüz ve menüler
css/style.css     Arayüz stilleri
js/audio.js       Anlık üretilen ses efektleri ve müzik (WebAudio)
js/input.js       Klavye, hareket tamponu ve özel hareket algılama
js/effects.js     Kıvılcım, toz, aura efektleri ve enerji topları
js/fighter.js     3B karakter modeli, animasyon pozları, hareket verileri ve durum makinesi
js/ai.js          Yapay zekâ rakip
js/stage.js       Gece tapınağı sahnesi
js/game.js        Oyun döngüsü, çarpışma, raund akışı ve HUD
lib/three.min.js  Three.js r149 (MIT lisansı)
```
