# akvaryum hub

Ev akvaryumunu anlatan özel site. Yalnızca izin verilen kişiler girer. Kayıtlar ve fotoğraflar Firebase'de (Firestore, ücretsiz Spark planı) durur, site GitHub Pages'te yayınlanır.

## Siteyi bu bilgisayarda açmak

1. Bu klasörde bir terminal aç (VS Code'da **Terminal > Yeni Terminal**).
2. `npm run dev` yaz, Enter'a bas. Site `http://localhost:5180` adresinde açılır.
3. **Google ile giriş yap**'a bas.

Kapatmak için terminalde `Ctrl + C`. "Port 5180 is already in use" yazarsa site zaten açıktır. Yeni bir bilgisayarda önce bir kez `npm install` yaz.

Buradaki site de gerçek kayıtları gösterir: burada eklediğin ya da sildiğin her şey yayındaki sitede de değişir.

## Kişiler

Profil menüsündeki **Kullanıcılar** kişileri ve son girişlerini gösterir, rol oradan da değişir. Kişi eklemek ve çıkarmak için **Yönetim > Kullanıcılar**:

- **Ekle:** Kişinin Google hesabının e-postasını yaz. Yeni eklenen herkes üyedir: her şeyi görür, hiçbir şeyi değiştiremez. İlk girişine kadar "Davet edildi · Henüz girmedi" yazar, üyelik tarihi o girişte başlar.
- **Çıkar:** Erişimi hemen kesilir, açık sayfası kapanır.
- **Admin yap / Üye yap:** Adminler içeriği değiştirir, kişi ekleyip çıkarır. Ana adminin rolü değişmez, listeden çıkarılamaz.

## Giriş ve şifre

- Herkes ilk kez **Google ile giriş yap** düğmesiyle girer. Başta şifre yoktur.
- İsteyen **Profil simgesi > Ayarlar > Şifre ekle** ile şifre ekler, sonra e-posta ve şifresiyle de girer.
- Şifre aynı yerden değişir: eski şifre, yeni şifre ve yeni şifrenin tekrarı sorulur.
- **Şifremi unuttum** e-postaya bir bağlantı gönderir, yeni şifre o bağlantıda belirlenir. Posta gelmezse gereksiz (spam) klasörüne bak.

Siteyi üye gözüyle görmek için **Profil simgesi > Üye görünümü**.

## Kart eklemek

1. Sağ alttaki **+** düğmesine bas, **Kart ekle**'yi seç.
2. Türü seç. Zorunlu tek alan budur, boş bıraktıkların kartta `-` görünür.
3. Fotoğrafları ekle: **Kart görseli** kapakta görünür, **Orijinal fotoğraf** gerçek çekimdir.
4. Duyuru ya da günlük kaydı istiyorsan alttaki kutucukları işaretle, sonra **Kaydet**.

- Neon ya da karides gibi tek tek izlemediklerin için **Grup** ekle. Her alımı ayrı satır yaz (akvaryumcu, adet, tarih), toplam kendiliğinden hesaplanır. Kendi kartı olan balığı grubun adedine katma.
- **Nereden alındı:** Yazmaya başlayınca kayıtlı yerler çıkar, altında oradan alınan balıklar yazar. Listeden seç ya da **Yeni yer olarak ekle**ye bas; adı aynı olsa da ayrı yer olur. Adres yazma.
- **Yönetim > Yerler:** Yerin adını değiştirir, not ekler, iki yeri birleştirir, balığı başka yere taşırsın. Eskiden yazılmış yerler burada sorulur; onaylamadan hiçbiri birleştirilmez.
- Çoktan ölmüş bir balığı eklerken formda **Durumu: Vefat etti**yi seç. Kart doğrudan Anısına'ya gider, günlüğe yalnızca ölümü yazılır.
- Gruptan ölen olunca karttaki **Vefat etti**ye bas; kaç tane olduğunu sorar, sayı azalır, günlüğe yazılır. Yanlışsa karttaki **Kayıplar** listesinden geri al. Hepsi ölen grup yalnızca Anısına'da kalır.
- Hangi türde hangi alanların görüneceği **Yönetim > Türler > Düzenle**'den değişir. Kapatılan alan yalnızca gizlenir, yazılmış bilgi silinmez.
- **Sayım:** Günlük eklerken türü **Sayım** seç; tek türü ya da **Akvaryum sayımı** ile sayımı açık bütün türleri yaz. Kart sayısı farklı çıkarsa ne yapılacağını sorar, sen seçmeden hiçbir sayı değişmez. En yeni sayım ve geçmişi grup kartında görünür.
- Hangi türlerde sayım yapılacağı **Yönetim > Türler > Düzenle**'den, renk ve çeşit satırları **Yönetim > Günlük ayarları**'ndan değişir. Salyangozda yalnızca büyükler sayılır, evresi Genç ya da Yavru olanlar hiçbir sayıya katılmaz.
- **Günlük sırası:** Günü belirsiz kayıtların ay içindeki yerini bilgisayarda tutamağından sürükleyerek, telefonda oklarla değiştirirsin. Günü belli olanlar tarih sırasında kalır.
- Balık öldüyse silme, kartındaki **Vefat etti** düğmesini kullan. Sebebi bir sağlık kaydına bağlayabilir, elle yazabilir ya da "Bilinmiyor" bırakabilirsin.
- **Sağlık:** Kartta **Sağlık kaydı ekle**'ye bas. İyileşme tarihini girince balık yeniden "Sağlıklı" görünür.
- **Aile:** Kartı olmayan balığın yalnızca adını yazabilirsin. Sonra adına basıp **Kart oluştur** ile kartını açarsın. Birden fazla eş eklenebilir; bağlantı iki kartta birden kurulur, birini çıkarınca yalnızca o bağlantı kalkar.
- **Fotoğraf geçmişi** kartın altından açılır; fotoğraf, tarih ve açıklama oradan da eklenir.
- "Yeni" etiketi ilk 7 gün görünür: alınanda geliş gününden, doğanda doğum gününden sayılır. Günü belli olmayan tarihte çıkmaz. Kart formundaki **Yeni etiketi** ile elle de gösterilir ya da gizlenir; **Göster** 7 gün sonra kendiliğinden Otomatik'e döner.
- Kartın en altındaki eklenme ve son düzenleme satırını yalnızca ana admin görür. **Yönetim > Kartlar** listesi de ona göre sıralanır.
- Silinenler **Yönetim > Çöp kutusu**'nda 30 gün durur.
- Kapak görseli **Yönetim > Ana Sayfa**'dan değişir. En alttaki ad ve kuruluş tarihi de aynı sayfadaki **Alt bilgi** bölümündedir.
- Sitenin adı `src/ayarlar/site.ts` dosyasındadır. El yazısı hâli bu ada özel çizildi (`src/varlik/elYazisi.ts`, yazı tipi Birthstone, SIL Open Font License); ad değişirse yenisi çizilene kadar düz yazıyla görünür.

## Duyurular ve güncellemeler

- Okunmamış duyuruların sayısı menüde kırmızı görünür, Duyurular açılınca kalkar. Okundu bilgisi kişinin hesabında durur, bütün cihazlarında geçerlidir.
- **Girişte göster** işaretli duyuru, siteye giren herkesin karşısına bir kez çıkar. İşaretlemezsen yalnızca Duyurular'da durur. Kendi yayınladığın duyuru sana çıkmaz; nasıl görüneceğine **Önizle** ile bak.
- Sitenin yenilikleri **Profil simgesi > Güncellemeler** sayfasındadır, en alttaki sürüm numarası da oraya götürür. Notlar `src/ayarlar/guncellemeler.ts` dosyasında durur.

## Uygulama olarak yüklemek

- **Android ve bilgisayar (Chrome, Edge):** Profil simgesi > **Uygulamayı yükle**.
- **iPhone:** Siteyi Safari'de aç, **Paylaş > Ana Ekrana Ekle**. Profil menüsündeki **Uygulamayı yükle** adımları resimle gösterir.
- iPhone'daki uygulama Safari'den ayrı sayılır, ilk açılışta yeniden giriş ister. Google penceresi orada takılırsa e-posta ve şifreyle gir; şifre Safari'de **Ayarlar > Şifre ekle** ile eklenir.
- Yeni sürüm çıkınca en üstte **Yeni sürüm hazır · Yenile** yazar. Basmadıkça sayfa yenilenmez.
- Cihazda sitenin kendi dosyaları uygulama için saklanır. Kayıtların kopyası çıkış yapınca ya da izin kalkınca silinir.
- Simgeler `node araclar/simge-ciz.mjs` ile yeniden çizilir.

## Yedek ve ücretsiz sınırlar

**Yönetim > Yedekleme > Yedeği indir.** Bütün kayıtlar ve fotoğraflar tek bir `.zip` dosyasına iner. Ayda bir al, başka bir yerde de sakla. Geri yüklemek için aynı sayfada **Yedek dosyası seç**; şimdiki kayıtların yerine yedektekiler gelir. 1. aşamada alınan yedekler de yüklenir.

- Alan 1 GB'tır, yaklaşık 1.000 fotoğraf eder. Kullanılan alan Yedekleme sayfasında yazar.
- Büyük fotoğraflar en fazla 900 KB olacak şekilde küçültülür. Orijinallerini kendin de sakla.
- Günde 50.000 okuma ve 20.000 yazma ücretsizdir. Dolarsa site bunu söyler, ertesi gün öğlene doğru açılır. Ücret çıkmaz.

## Güvenlik kuralları

Kimin neyi görebileceğini `firestore.rules` belirler. Admin e-postası yalnızca `yerel/admin.json` dosyasında durur ve kurallar yüklenirken eklenir. `yerel/` klasörü GitHub'a gitmez; yeni bilgisayara geçerken kopyala.

```
firebase deploy --only firestore:rules      kuralları yükler
node testler/canli-kural-denetimi.mjs       yayındaki kuralları yabancı gözüyle dener
```

## Denetimler (geliştirme için)

```
npm test                                    kurallar, giriş ve veri katmanı
node testler/site-denetimi.mjs              siteyi uçtan uca dener
node testler/gorunum-denetimi.mjs           taşma, kontrast ve dokunma alanları
node testler/yayin-denetimi.mjs             yayın sürümü: özel bilgi, çevrimdışı açılış, sürüm geçişi
```

Bunlar sahte giriş ve sahte veriyle çalışır, gerçek kayıtlara dokunmaz. Yüklü bir Google Chrome ister.
