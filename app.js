const FIREBASE_URL = "https://" + "depo-takip-35e91" + "-default-rtdb." + "firebaseio" + ".com/Hareketler";
const DEPOLAR = [
  { ad: "1. DEPO", kap: 5000000 }, { ad: "2. DEPO", kap: 5000000 }, { ad: "3. DEPO", kap: 5000000 },
  { ad: "21. DEPO", kap: 2000000 }, { ad: "22. DEPO", kap: 2000000 }, { ad: "23. DEPO", kap: 2000000 }, { ad: "24. DEPO", kap: 2000000 },
  { ad: "25. DEPO", kap: 2000000 }, { ad: "26. DEPO", kap: 2000000 }, { ad: "27. DEPO", kap: 2000000 }, { ad: "28. DEPO", kap: 2000000 },
  { ad: "YATAY DEPO", kap: 2500000 }
];

const URUNLER = ["MISIR", "MAKARNALIK BUĞDAY", "EKMEKLİK BUĞDAY", "BEYAZ EKMEKLİK BUĞDAY", "ARPA"];

let tumHareketler = [];
let seciliDepo = "TÜM DEPOLAR";
let seciliUrun = "Tüm Ürünler";
let harTur = "TÜMÜ";
let kilitliUrun = null;
let depodakiMevcutKg = 0;

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

const bugunStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const urunIkon = (u) => {
  const s = (u || "").toLowerCase("tr-TR");
  if (s.includes("mısır") || s.includes("misir")) return "🌽";
  if (s.includes("buğday") || s.includes("bugday") || s.includes("ekmeklik") || s.includes("makarnalık")) return "🌾";
  if (s.includes("arpa")) return "🌿";
  return "📦";
};

const formatKg = (n) => Math.round(n || 0).toLocaleString("tr-TR") + " Kg";
const formatTarih = (iso) => {
  const d = new Date(iso);
  if (isNaN(d)) return "-";
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

window.addEventListener("DOMContentLoaded", () => {
  const b = bugunStr();
  ["ozet-baslangic", "ozet-bitis", "har-baslangic", "har-bitis", "rap-baslangic", "rap-bitis"].forEach(id => {
    document.getElementById(id).value = b;
  });

  const selOzetUrun = document.getElementById("sel-ozet-urun");
  const selHarUrun = document.getElementById("har-urun");
  const selIslemUrun = document.getElementById("islem-urun");
  selHarUrun.innerHTML = `<option value="Tüm Ürünler">Tüm Ürünler</option>`;

  URUNLER.forEach(u => {
    selOzetUrun.innerHTML += `<option value="${u}">${urunIkon(u)} ${u}</option>`;
    selHarUrun.innerHTML += `<option value="${u}">${urunIkon(u)} ${u}</option>`;
    selIslemUrun.innerHTML += `<option value="${u}">${urunIkon(u)} ${u}</option>`;
  });

  verileriYukle();
});
async function verileriYukle() {
  try {
    const res = await fetch(`${FIREBASE_URL}.json`);
    const data = await res.json();
    tumHareketler = data
      ? Object.entries(data).map(([id, val]) => ({ id, ...val })).sort((a, b) => new Date(b.Tarih) - new Date(a.Tarih))
      : [];
    depoSecicileriGuncelle();
    filtreOzet();
    cizSilolar();
    filtreHareketler();
    kontrolDepoKilit();
  } catch (err) {
    alert("Firebase bağlantı hatası: " + err.message);
  }
}

function gecSekme(ad, btn) {
  document.querySelectorAll(".tab-page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  document.getElementById(`tab-${ad}`).classList.add("active");
  btn.classList.add("active");
}

function depoNetStok(depoAd) {
  const map = {};
  tumHareketler.filter(x => x.DepoAdi === depoAd && x.UrunAdi).forEach(x => {
    map[x.UrunAdi] = (map[x.UrunAdi] || 0) + (x.IslemTuru === "GİRİŞ" ? Number(x.MiktarKg) : -Number(x.MiktarKg));
  });
  const aktif = Object.entries(map).find(([, net]) => net > 0);
  return aktif ? { urun: aktif[0], net: aktif[1] } : null;
}

function depoSecicileriGuncelle() {
  const selOzet = document.getElementById("sel-ozet-depo");
  const selIslem = document.getElementById("islem-depo");
  const selHar = document.getElementById("har-depo");
  const prevIslem = selIslem.value;

  selOzet.innerHTML = `<option value="TÜM DEPOLAR">🏭 DEPO SEÇ ▾</option>`;
  selIslem.innerHTML = "";
  selHar.innerHTML = `<option value="Tüm Depolar">Tüm Depolar</option>`;

  DEPOLAR.forEach(d => {
    const st = depoNetStok(d.ad);
    const etiketOzet = st ? `🏭 ${d.ad} (${urunIkon(st.urun)})` : `🏭 ${d.ad} (BOŞ)`;
    const etiketIslem = st ? `🏭 ${d.ad} (${urunIkon(st.urun)} ${st.urun} • ${formatKg(st.net)})` : `🏭 ${d.ad} (BOŞ)`;
    selOzet.innerHTML += `<option value="${d.ad}">${etiketOzet}</option>`;
    selIslem.innerHTML += `<option value="${d.ad}">${etiketIslem}</option>`;
    selHar.innerHTML += `<option value="${d.ad}">🏭 ${d.ad}</option>`;
  });

  selOzet.value = seciliDepo;
  if (prevIslem) selIslem.value = prevIslem;
}

function secDepo(depo) {
  seciliDepo = depo;
  document.getElementById("sel-ozet-depo").value = depo;
  const btn = document.getElementById("btn-tum-depolar");
  btn.className = depo === "TÜM DEPOLAR" ? "pill-btn active-green" : "pill-btn";
  filtreOzet();
}

function secUrun(urun) {
  seciliUrun = urun;
  document.getElementById("sel-ozet-urun").value = urun;
  const btn = document.getElementById("btn-tum-urunler");
  btn.className = urun === "Tüm Ürünler" ? "pill-btn active-navy" : "pill-btn";
  filtreOzet();
}

function filtreOzet() {
  const bas = document.getElementById("ozet-baslangic").value;
  const bit = document.getElementById("ozet-bitis").value;

  const stokBaz = tumHareketler.filter(x =>
    (seciliDepo === "TÜM DEPOLAR" || x.DepoAdi === seciliDepo) &&
    (seciliUrun === "Tüm Ürünler" || x.UrunAdi === seciliUrun)
  );
  const netStok = stokBaz.reduce((acc, x) => acc + (x.IslemTuru === "GİRİŞ" ? Number(x.MiktarKg) : -Number(x.MiktarKg)), 0);

  const liste = stokBaz.filter(x => {
    const gun = (x.Tarih || "").slice(0, 10);
    return (!bas || gun >= bas) && (!bit || gun <= bit);
  });

  const giris = liste.filter(x => x.IslemTuru === "GİRİŞ").reduce((s, x) => s + Number(x.MiktarKg), 0);
  const cikis = liste.filter(x => x.IslemTuru === "ÇIKIŞ").reduce((s, x) => s + Number(x.MiktarKg), 0);

  document.getElementById("lbl-ozet-baslik").textContent = `GÜNCEL NET STOK (${seciliDepo}):`;
  document.getElementById("lbl-net-stok").textContent = formatKg(netStok);
  document.getElementById("lbl-donem-giris").textContent = formatKg(giris);
  document.getElementById("lbl-donem-cikis").textContent = formatKg(cikis);
  document.getElementById("lbl-son-baslik").textContent = `SON HAREKETLER (${liste.length} Kayıt)`;

  const cont = document.getElementById("ozet-liste");
  cont.innerHTML = liste.length === 0
    ? `<p class="muted" style="text-align:center;padding:18px;">Seçilen tarih ve filtrede kayıt bulunamadı.</p>`
    : liste.map(k => hareketKartHtml(k, true)).join("");
}
function hareketKartHtml(k, butonlu) {
  const girisMi = k.IslemTuru === "GİRİŞ";
  const renk = girisMi ? "txt-green" : "txt-red";
  const rozet = girisMi ? "🚚 GELİŞ (GİRİŞ)" : "🚚 GİDİŞ (ÇIKIŞ)";
  const miktar = `${girisMi ? "+" : "-"}${formatKg(k.MiktarKg)}`;
  const yerEtiket = girisMi ? "Geldiği Yer" : "Gittiği Yer";

  const detay = (k.Plaka && k.Plaka !== "-") || (k.GelinenGidilenYer && k.GelinenGidilenYer !== "-") || (k.FirmaNot && k.FirmaNot !== "-")
    ? [
        k.Plaka && k.Plaka !== "-" ? `🪪 ${k.Plaka}` : "",
        k.GelinenGidilenYer && k.GelinenGidilenYer !== "-" ? `📍 ${yerEtiket}: ${k.GelinenGidilenYer}` : "",
        k.FirmaNot && k.FirmaNot !== "-" ? `📝 ${k.FirmaNot}` : ""
      ].filter(Boolean).join(" • ")
    : (k.PlakaFirmaNot || "-");

  return `
    <div class="mov-card">
      <div class="mov-row"><strong class="${renk}">${rozet}</strong><strong class="${renk}">${miktar}</strong></div>
      <div class="mov-row"><strong>${urunIkon(k.UrunAdi)} ${k.UrunAdi} • 🏭 ${k.DepoAdi}</strong><span class="mov-meta">Nem: %${Number(k.NemOrani || 0).toFixed(1)}</span></div>
      <div class="mov-row"><span class="mov-sub">${detay}</span><span class="mov-meta">${k.Yetkili || "Yetkili"} | ${formatTarih(k.Tarih)}</span></div>
      ${butonlu ? `<div class="mov-actions"><button class="btn-edit" onclick="guncelleKayit('${k.id}')">🔄 Güncelle</button><button class="btn-del" onclick="silKayit('${k.id}')">🗑️ Sil</button></div>` : ""}
    </div>`;
}

function cizSilolar() {
  let genel = 0;
  const html = DEPOLAR.map(d => {
    const st = depoNetStok(d.ad);
    const mevcut = st ? st.net : 0;
    genel += mevcut;
    const oran = Math.min(100, Math.max(0, (mevcut / d.kap) * 100));
    const ayakRenk = oran <= 0 ? "#546E7A" : oran <= 30 ? "#2563EB" : oran <= 60 ? "#78350F" : oran <= 85 ? "#15803D" : "#B91C1C";
    const tahilRenk = !st ? "transparent" : st.urun.includes("MISIR") ? "#E59A24" : st.urun.includes("ARPA") ? "#9CB83B" : "#DFA53A";

    return `
      <div class="silo-card ${mevcut > 0 ? "filled" : ""}">
        <div class="silo-visual">
          <div class="silo-cap"></div><div class="silo-dome"></div>
          <div class="silo-tank">
            <div class="silo-ladder"></div>
            <div class="silo-window"><div class="silo-grain" style="height:${oran}%;background:${tahilRenk}"></div></div>
            <span class="silo-pct">${mevcut <= 0 ? "BOŞ" : "%" + Math.round(oran)}</span>
          </div>
          <div class="silo-ring" style="background:${ayakRenk}"></div>
          <div class="silo-legs"><span style="background:${ayakRenk}"></span><span style="background:${ayakRenk}"></span><span style="background:${ayakRenk}"></span></div>
        </div>
        <div class="silo-info">
          <div class="mov-row"><h4>${d.ad}</h4><span class="cap">Kapasite: ${(d.kap / 1000).toLocaleString("tr-TR")} Ton</span></div>
          <span class="prod">${st ? `${urunIkon(st.urun)} ${st.urun}` : "BOŞ SİLO"}</span>
          <span class="kg">${formatKg(mevcut)}</span>
          <span class="ton">(${(mevcut / 1000).toFixed(1)} Ton / ${(d.kap / 1000).toLocaleString("tr-TR")} Ton)</span>
        </div>
      </div>`;
  }).join("");

  document.getElementById("lbl-silo-genel").textContent = `${formatKg(genel)} (${(genel / 1000).toFixed(1)} Ton)`;
  document.getElementById("silo-liste").innerHTML = html;
}

function kontrolDepoKilit() {
  const depo = document.getElementById("islem-depo").value;
  const selUrun = document.getElementById("islem-urun");
  const uyari = document.getElementById("lbl-kilit-uyari");
  const st = depoNetStok(depo);

  if (st) {
    kilitliUrun = st.urun;
    depodakiMevcutKg = st.net;
    selUrun.value = st.urun;
    selUrun.disabled = true;
    uyari.textContent = `🔒 ${depo} içinde ${formatKg(st.net)} ${st.urun} var. Bitene kadar sadece bu ürünle işlem yapılabilir.`;
    uyari.classList.remove("hidden");
  } else {
    kilitliUrun = null;
    depodakiMevcutKg = 0;
    selUrun.disabled = false;
    uyari.classList.add("hidden");
  }
}

async function kaydetHareket(tur) {
  const depo = document.getElementById("islem-depo").value;
  const urun = kilitliUrun || document.getElementById("islem-urun").value;
  const miktar = parseFloat(document.getElementById("islem-miktar").value);
  const nem = parseFloat(document.getElementById("islem-nem").value) || 0;
  const plaka = (document.getElementById("islem-plaka").value || "-").trim().toUpperCase();
  const yer = (document.getElementById("islem-yer").value || "-").trim();
  const not = (document.getElementById("islem-not").value || "-").trim();
  const yetkili = (document.getElementById("islem-yetkili").value || "Yetkili").trim();

  if (!miktar || miktar <= 0) return alert("Lütfen geçerli bir miktar (Kg) girin.");
  if (tur === "ÇIKIŞ" && miktar > depodakiMevcutKg) return alert(`Yetersiz stok! ${depo} içinde mevcut miktar: ${formatKg(depodakiMevcutKg)}`);

  const yeni = {
    IslemTuru: tur, DepoAdi: depo, UrunAdi: urun, MiktarKg: miktar, NemOrani: nem,
    Plaka: plaka, GelinenGidilenYer: yer, FirmaNot: not,
    PlakaFirmaNot: `${plaka} | ${yer} | ${not}`, Yetkili: yetkili, Tarih: new Date().toISOString()
  };

  await fetch(`${FIREBASE_URL}.json`, { method: "POST", body: JSON.stringify(yeni) });
  ["islem-miktar", "islem-nem", "islem-plaka", "islem-yer", "islem-not"].forEach(id => document.getElementById(id).value = "");
  await verileriYukle();
  alert(`${depo} için ${urun} (${tur}) kaydı eklendi.`);
}
async function silKayit(id) {
  if (!confirm("Bu kaydı silmek istediğinize emin misiniz?")) return;
  await fetch(`${FIREBASE_URL}/${id}.json`, { method: "DELETE" });
  await verileriYukle();
}

async function guncelleKayit(id) {
  const k = tumHareketler.find(x => x.id === id);
  if (!k) return;
  const yeniMiktar = prompt("Yeni miktarı (Kg) girin:", k.MiktarKg);
  if (yeniMiktar === null) return;
  const m = parseFloat(yeniMiktar);
  if (!m || m <= 0) return alert("Geçersiz miktar.");
  await fetch(`${FIREBASE_URL}/${id}.json`, { method: "PATCH", body: JSON.stringify({ MiktarKg: m }) });
  await verileriYukle();
}

function secTur(tur) {
  harTur = tur;
  document.getElementById("f-tumu").className = tur === "TÜMÜ" ? "seg-btn active-navy" : "seg-btn";
  document.getElementById("f-giris").className = tur === "GİRİŞ" ? "seg-btn active-navy" : "seg-btn soft-green";
  document.getElementById("f-cikis").className = tur === "ÇIKIŞ" ? "seg-btn active-navy" : "seg-btn soft-red";
  filtreHareketler();
}

function filtreHareketler() {
  const bas = document.getElementById("har-baslangic").value;
  const bit = document.getElementById("har-bitis").value;
  const depo = document.getElementById("har-depo").value || "Tüm Depolar";
  const urun = document.getElementById("har-urun").value || "Tüm Ürünler";

  const liste = tumHareketler.filter(x => {
    const gun = (x.Tarih || "").slice(0, 10);
    return (!bas || gun >= bas) && (!bit || gun <= bit) &&
      (depo === "Tüm Depolar" || x.DepoAdi === depo) &&
      (urun === "Tüm Ürünler" || x.UrunAdi === urun) &&
      (harTur === "TÜMÜ" || x.IslemTuru === harTur);
  });

  const giris = liste.filter(x => x.IslemTuru === "GİRİŞ").reduce((s, x) => s + Number(x.MiktarKg), 0);
  const cikis = liste.filter(x => x.IslemTuru === "ÇIKIŞ").reduce((s, x) => s + Number(x.MiktarKg), 0);
  document.getElementById("har-top-giris").textContent = formatKg(giris);
  document.getElementById("har-top-cikis").textContent = formatKg(cikis);

  document.getElementById("hareketler-liste").innerHTML = liste.length === 0
    ? `<p class="muted" style="text-align:center;padding:18px;">Kayıt bulunamadı.</p>`
    : liste.map(k => hareketKartHtml(k, false)).join("");
}

function yazdirSiloPdf() {
  const topKap = DEPOLAR.reduce((s, d) => s + d.kap, 0);
  const topMev = DEPOLAR.reduce((s, d) => { const st = depoNetStok(d.ad); return s + (st ? st.net : 0); }, 0);
  const genelOran = topKap > 0 ? ((topMev / topKap) * 100).toFixed(1) : "0.0";

  const kartlar = DEPOLAR.map(d => {
    const st = depoNetStok(d.ad);
    const m = st ? st.net : 0;
    const oran = Math.min(100, Math.max(0, (m / d.kap) * 100));
    const ayak = oran <= 0 ? "#546E7A" : oran <= 30 ? "#2563EB" : oran <= 60 ? "#78350F" : oran <= 85 ? "#15803D" : "#B91C1C";
    const tahil = !st ? "transparent" : st.urun.includes("MISIR") ? "#E59A24" : st.urun.includes("ARPA") ? "#9CB83B" : "#DFA53A";

    return `
      <div class="card ${m > 0 ? "dolu" : ""}">
        <div class="silo">
          <div class="cap"></div><div class="dome"></div>
          <div class="tank">
            <div class="ladder"></div>
            <div class="win"><div class="grain" style="height:${oran}%;background:${tahil}"></div></div>
            <span class="pct">${m <= 0 ? "BOŞ" : "%" + Math.round(oran)}</span>
          </div>
          <div class="ring" style="background:${ayak}"></div>
          <div class="legs"><span style="background:${ayak}"></span><span style="background:${ayak}"></span><span style="background:${ayak}"></span></div>
        </div>
        <div class="info">
          <div class="row"><b>${d.ad}</b><span>${m <= 0 ? "BOŞ" : "%" + Math.round(oran) + " Dolu"}</span></div>
          <div class="prod">${st ? urunIkon(st.urun) + " " + st.urun : "BOŞ SİLO"}</div>
          <div class="kg">${formatKg(m)} (${(m/1000).toFixed(1)} Ton)</div>
          <div class="sub">Kapasite: ${(d.kap/1000).toLocaleString("tr-TR")} Ton | Boş: ${((d.kap-m)/1000).toFixed(1)} Ton</div>
        </div>
      </div>`;
  }).join("");

  const w = window.open("", "_blank");
  w.document.write(`<!DOCTYPE html><html><head><title>Agalar Tarım Silo Durum Raporu</title><style>
    *{box-sizing:border-box;margin:0;padding:0;font-family:-apple-system,sans-serif;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
    body{padding:18px;background:#fff;color:#0D2137}
    .banner{background:#0D2137;color:#fff;padding:14px 18px;border-bottom:4px solid #D9A721;display:flex;justify-content:space-between;align-items:center}
    .banner h2{font-size:18px} .banner p{font-size:11px;color:#CBD5E1;margin-top:2px}
    .stats{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin:12px 0}
    .st{padding:10px;border-radius:8px;border:1px solid #CBD5E1} .st span{font-size:10px;font-weight:700;display:block} .st strong{font-size:14px}
    .g{background:#E8F5E9;border-color:#A5D6A7;color:#1B5E20} .b{background:#EEF2F6;color:#0D2137} .a{background:#FFF8E1;border-color:#FFE082;color:#B45309}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    .card{border:1.5px solid #CBD5E1;border-radius:10px;padding:10px;display:flex;gap:12px;align-items:center;page-break-inside:avoid}
    .card.dolu{border-color:#135D38}
    .silo{width:54px;display:flex;flex-direction:column;align-items:center;flex-shrink:0}
    .cap{width:10px;height:3px;background:#607D8B}
    .dome{width:50px;height:10px;border-radius:50% 50% 0 0;background:linear-gradient(90deg,#90A4AE,#ECEFF1 35%,#78909C);border:1px solid #455A64}
    .tank{width:50px;height:58px;background:linear-gradient(90deg,#8FA3AD,#F5F7F8 28%,#CFD8DC 62%,#607D8B);border:1px solid #455A64;position:relative;display:flex;justify-content:center;align-items:center}
    .ladder{position:absolute;right:3px;top:2px;bottom:2px;width:4px;border-left:1px solid #37474F;border-right:1px solid #37474F}
    .win{width:22px;height:46px;background:#263238;border:1.5px solid #1C2428;border-radius:3px;display:flex;align-items:flex-end;margin-right:3px;overflow:hidden}
    .grain{width:100%}
    .pct{position:absolute;bottom:1px;background:#0D2137;color:#fff;font-size:8px;font-weight:700;padding:1px 4px;border-radius:4px}
    .ring{width:50px;height:3px}
    .legs{width:46px;height:10px;display:flex;justify-content:space-between} .legs span{width:2.5px;height:100%}
    .info{flex:1;font-size:11px} .row{display:flex;justify-content:space-between;font-size:13px} .prod{color:#B45309;font-weight:700;margin:2px 0} .kg{font-weight:800;font-size:12.5px;color:#135D38} .sub{color:#64748B;font-size:10px;margin-top:2px}
  </style></head><body>
    <div class="banner"><div><h2>🌾 AGALAR TARIM DEPO MERKEZ</h2><p>ANLIK SİLO & DEPO DOLULUK DURUM RAPORU</p></div><div><b>${new Date().toLocaleString("tr-TR")}</b></div></div>
    <div class="stats">
      <div class="st g"><span>TOPLAM MEVCUT STOK</span><strong>${formatKg(topMev)} (${(topMev/1000).toFixed(1)} Ton)</strong></div>
      <div class="st b"><span>TOPLAM DEPO KAPASİTESİ</span><strong>${(topKap/1000).toLocaleString("tr-TR")} Ton</strong></div>
      <div class="st a"><span>GENEL DOLULUK ORANI</span><strong>%${genelOran} Dolu</strong></div>
    </div>
    <div class="grid">${kartlar}</div>
    <script>setTimeout(()=>window.print(),300);</script>
  </body></html>`);
  w.document.close();
}
function yazdirHareketPdf() {
  const bas = document.getElementById("rap-baslangic").value;
  const bit = document.getElementById("rap-bitis").value;
  const liste = tumHareketler.filter(x => { const g = (x.Tarih || "").slice(0, 10); return (!bas || g >= bas) && (!bit || g <= bit); });
  const girisler = liste.filter(x => x.IslemTuru === "GİRİŞ");
  const cikislar = liste.filter(x => x.IslemTuru === "ÇIKIŞ");
  const topG = girisler.reduce((s, x) => s + Number(x.MiktarKg), 0);
  const topC = cikislar.reduce((s, x) => s + Number(x.MiktarKg), 0);
  const net = topG - topC;

  const tablo = (baslik, renk, kayitlar, toplam) => `
    <div class="sec-bar" style="background:${renk}">${baslik} (${kayitlar.length} İşlem — Toplam: ${formatKg(toplam)})</div>
    <table><tr><th>Tarih</th><th>Depo</th><th>Ürün Cinsi</th><th>Miktar</th><th>Nem</th><th>Plaka & Geldiği/Gittiği Yer</th></tr>
    ${kayitlar.length === 0 ? `<tr><td colspan="6" style="text-align:center;color:#64748B">Kayıt bulunmamaktadır.</td></tr>` :
      kayitlar.map(k => `<tr><td>${formatTarih(k.Tarih)}</td><td><b>${k.DepoAdi}</b></td><td>${k.UrunAdi}</td><td style="color:${renk};font-weight:700">${formatKg(k.MiktarKg)}</td><td>%${Number(k.NemOrani||0).toFixed(1)}</td><td>${k.Plaka||"-"} - ${k.GelinenGidilenYer||"-"} (${k.FirmaNot||"-"})</td></tr>`).join("")}
    </table>`;

  const w = window.open("", "_blank");
  w.document.write(`<!DOCTYPE html><html><head><title>Agalar Tarım Hareket Raporu</title><style>
    *{box-sizing:border-box;margin:0;padding:0;font-family:-apple-system,sans-serif;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
    body{padding:18px;color:#0D2137}
    .banner{background:#0D2137;color:#fff;padding:14px 18px;border-bottom:4px solid #D9A721;display:flex;justify-content:space-between;align-items:center}
    .stats{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin:12px 0}
    .st{padding:10px;border-radius:8px;border-left:5px solid} .st span{font-size:10px;font-weight:700;display:block} .st strong{font-size:15px}
    .g{background:#E8F5E9;border-color:#1E8E3E;color:#1B5E20} .r{background:#FFEBEE;border-color:#C5221F;color:#B71C1C} .b{background:#EEF2F6;border-color:#0D2137;color:#0D2137}
    .sec-bar{color:#fff;padding:8px 12px;font-size:12px;font-weight:700;margin-top:14px;border-radius:6px 6px 0 0}
    table{width:100%;border-collapse:collapse;font-size:11px} th{background:#E2E8F0;text-align:left;padding:7px;border:1px solid #CBD5E1} td{padding:6px 7px;border:1px solid #CBD5E1} tr:nth-child(even){background:#F8FAFC}
  </style></head><body>
    <div class="banner"><div><h2>🌾 AGALAR TARIM DEPO MERKEZ</h2><p style="font-size:11px;color:#CBD5E1">STOK GELİŞ / GİDİŞ HAREKET RAPORU</p></div><div style="text-align:right;font-size:11px"><b>Dönem: ${bas} / ${bit}</b><br>${new Date().toLocaleString("tr-TR")}</div></div>
    <div class="stats">
      <div class="st g"><span>TOPLAM GELİŞ (${girisler.length})</span><strong>+${formatKg(topG)}</strong></div>
      <div class="st r"><span>TOPLAM GİDİŞ (${cikislar.length})</span><strong>-${formatKg(topC)}</strong></div>
      <div class="st b"><span>DÖNEM NET FARKI</span><strong>${net >= 0 ? "+" : ""}${formatKg(net)}</strong></div>
    </div>
    ${tablo("1. STOK GELİŞ (GİRİŞ) HAREKETLERİ", "#1E8E3E", girisler, topG)}
    ${tablo("2. STOK GİDİŞ (ÇIKIŞ) HAREKETLERİ", "#C5221F", cikislar, topC)}
    <script>setTimeout(()=>window.print(),300);</script>
  </body></html>`);
  w.document.close();
}


function indirCsv() {
  let csv = "\uFEFFTarih;Islem;Depo;Urun;Miktar(Kg);Nem(%);Plaka;Yer;Not;Yetkili\n";
  tumHareketler.forEach(k => { csv += `${formatTarih(k.Tarih)};${k.IslemTuru};${k.DepoAdi};${k.UrunAdi};${k.MiktarKg};${k.NemOrani || 0};${k.Plaka || "-"};${k.GelinenGidilenYer || "-"};${k.FirmaNot || "-"};${k.Yetkili || "-"}\n`; });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  a.download = `AgalarTarim_${bugunStr()}.csv`;
  a.click();
}

function paylasWhatsapp() {
  const giris = tumHareketler.filter(x => x.IslemTuru === "GİRİŞ").reduce((s, x) => s + Number(x.MiktarKg), 0);
  const cikis = tumHareketler.filter(x => x.IslemTuru === "ÇIKIŞ").reduce((s, x) => s + Number(x.MiktarKg), 0);
  const txt = encodeURIComponent(`*AGALAR TARIM DEPO ÖZETİ*\nToplam Geliş: ${formatKg(giris)}\nToplam Gidiş: ${formatKg(cikis)}\nGüncel Net Stok: ${formatKg(giris - cikis)}`);
  window.open("https://" + "wa.me/?text=" + txt, "_blank");
}
