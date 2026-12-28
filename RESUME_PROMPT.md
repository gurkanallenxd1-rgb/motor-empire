# Yeni Codex oturumuna verilecek talimat

MOTOR EMPIRE v0.27 A4.7.1.1 projesini devral. Türkçe yanıtla. İlk turda yalnız inceleme yap. Kullanıcı ayrı izin vermeden kod, kayıt, ekonomi, dal, yayın veya CI değiştirme. Main merge, dal silme ve uzun simülasyon yapma. A4.7.2 başlamadı. GitHub gurkanallenxd1-rgb/motor-empire içinde feature/v0.27-a41-integration dalını ve e41bd8b35a0c3f4e2732effaecb53255a56e405c uygulama tabanını doğrula. Daha yeni commit varsa zorla geri alma. Git status, log, remote ve farkları raporla.

Önce AGENTS.md, MASTER_PROJECT_MEMORY.md, PROJECT_STATE.md, ROADMAP.md, CHANGELOG.md, README.md ve BRANCH_AND_COMMIT_MAP.md oku. Ardından TECHNICAL_ARCHITECTURE, ECONOMY_AND_FINANCE, SAVE_SYSTEM, GRAPHICS_AND_AUDIO, TEST_HISTORY, KNOWN_ISSUES, FUTURE_ROADMAP ve BACKUP_MANIFEST belgelerini kodla karşılaştır. Tarihsel başlıkların güncel talimatları geçersiz kılmasına izin verme. docs/backup ölçümlerini kullan. Özel Site 17, mobil 6/6, geliştirici kalıcılığı ve borçlar sahibi tarafından doğrulandı. MT-09 senaryo bazlı fiziksel kanıt açık. Ayrı ses ve egzoz dallarını koru. Önce mevcut durumu, eksikleri ve önerilen ilk kısa kontrolü sun. Sahibin hedefini bekle.

## Windows üzerinde geri dönüş
Git for Windows, Node.js 22 LTS veya uyumlu sürüm ve Python 3 kur. PowerShell’de kısa ve boş bir çalışma dizini seç. Get-FileHash ile teslim raporundaki SHA-256 değerlerini karşılaştır. Her yöntem için farklı boş hedef kullan.

~~~powershell
Get-FileHash .\MOTOR_EMPIRE_v027_A4711_FULL_BACKUP.zip -Algorithm SHA256
git clone --branch feature/v0.27-a41-integration https://github.com/gurkanallenxd1-rgb/motor-empire.git oyun
cd oyun
git status -sb
git log -3 --oneline
git diff --stat e41bd8b HEAD
~~~

GitHub yoksa bundle’ı içeren klasörde aşağıdakileri kullan. Klonun origin adresi yerel dosyadır. İnternete göndermek için önce asıl adresi ve güncel dalı kontrol et. Zorla push kullanma.

~~~powershell
git clone -b feature/v0.27-a41-integration .\MOTOR_EMPIRE_v027_A4711.bundle kurtarma
cd kurtarma
git branch -a
git fsck --full
git bundle verify ..\MOTOR_EMPIRE_v027_A4711.bundle
~~~

Yalnız ZIP varsa 7-Zip veya Expand-Archive ile kısa yola çıkar. MOTOR_EMPIRE klasörüne gir. Gizli .github dizinini koru. ZIP’te .git geçmişi yoktur. Aşağıdaki kısa testler kayıtlı Safari profilini kullanmaz.

~~~powershell
node --test --test-name-pattern="A4.7.1.1 Yamaha" factory-sales.test.mjs
py -m http.server 8080 --bind 127.0.0.1
~~~

Tarayıcıda http://127.0.0.1:8080/?dev=1 aç. Ctrl+C durdurur. Tam tarayıcı testleri gerekiyorsa ayrı kopyada .github/workflows/showroom-a41.yml içindeki baseline ve HTML hazırlığını incele. Playwright 1.55.0, Chromium ve WebKit kullanılmıştır. İş akışının tümünü otomatik çalıştırma.

## Kariyer aktarımı ve iPhone
[Özel test](https://motor-empire-a41-iphone.affablerosemary16.chatgpt.site/?dev=1&build=e41bd8b) oturum gerektirir. SAVE_SYSTEM.md sırasıyla eski kökenden .mec al. Yeni hedefte boş profil kullan. Site kapanırsa ZIP içindeki IPHONE_SITE_17/dist klasörünü statik kök yap. GitHub’dan yeniden oluşturmak gerekirse oyun kökünde yeni, boş hedefle çalış.

~~~powershell
node tools/build-transfer-test.mjs ../iphone-test
Copy-Item showroom.css,showroom-people.webp ../iphone-test/
py -m http.server 8081 --directory ../iphone-test --bind 127.0.0.1
~~~

http://127.0.0.1:8081/transfer.html üzerinden dene. Bu yapı özel yayın etiketini otomatik eklemez. iPhone için erişim kontrollü HTTPS statik barındırmada yalnız dist içeriğini yayımla. Alternatif olarak güvenilir ev ağında PC’nin özel IPv4 adresini ipconfig ile bul, yalnız o adrese bağlan ve güvenlik duvarını özel ağla sınırla. Telefonda http://PC-IP:8081/ aç. HTTP’de bazı tarayıcı özellikleri kısıtlanabilir. Deneme bitince sunucuyu durdur. Herkese açık GitHub Pages’i özel kariyer aktarım hedefi yapma. Yeni alan adı eski Safari kayıtlarını kendiliğinden taşımaz.
