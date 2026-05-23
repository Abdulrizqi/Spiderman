// DATA UTAMA
let HARGA_JUAL = 4000;
let stok = 0;
let totalTerjual = 0;
let totalOmset = 0;
let daftarTransaksi = [];
let daftarUtang = [];
let filterMode = "all"; // 'all' or 'today'

// DOM ELEMENTS
const stokValueEl = document.getElementById('stokValue');
const hargaJualDisplay = document.getElementById('hargaJualDisplay');
const labaDisplay = document.getElementById('labaDisplay');
const totalUntungStat = document.getElementById('totalUntungStat');
const totalOmsetStat = document.getElementById('totalOmsetStat');
const uangCashStat = document.getElementById('uangCashStat');
const totalUtangDisplay = document.getElementById('totalUtangDisplay');
const daftarUtangList = document.getElementById('daftarUtangList');
const riwayatList = document.getElementById('riwayatList');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');

// CHART GRAFIK
let chartCtx = document.getElementById('stokChart')?.getContext('2d');
let stokChart;
function initChart() {
    if (stokChart) stokChart.destroy();
    stokChart = new Chart(chartCtx, {
        type: 'line',
        data: { labels: ['Stok'], datasets: [{ label: 'Stok Tersisa', data: [stok], borderColor: '#f5b042', backgroundColor: 'rgba(245,176,66,0.1)', tension: 0.3, fill: true }] },
        options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { labels: { color: '#ccc' } } }, scales: { y: { ticks: { color: '#ccc' } }, x: { ticks: { color: '#ccc' } } } }
    });
}
function updateChart() { if (stokChart) { stokChart.data.datasets[0].data = [stok]; stokChart.update(); } }

// ========== SLIDER CAHAYA ==========
const brightnessSlider = document.getElementById('brightnessSlider');
const appContainer = document.querySelector('.app-container');
if (brightnessSlider) {
    brightnessSlider.addEventListener('input', (e) => { appContainer.style.filter = `brightness(${e.target.value})`; localStorage.setItem('brightnessLevel', e.target.value); });
    const saved = localStorage.getItem('brightnessLevel');
    if (saved) { brightnessSlider.value = saved; appContainer.style.filter = `brightness(${saved})`; }
}

// ========== CANVAS EFEK ==========
const canvas = document.getElementById('effectCanvas');
const ctx = canvas.getContext('2d');
let efek = [];
function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
function buatEfekJatuh(x, y) { for (let i = 0; i < 15; i++) efek.push({ x: x + (Math.random() - 0.5) * 70, y: y + Math.random() * 20, r: 4 + Math.random() * 12, vy: 2 + Math.random() * 5, gravity: 0.4, opacity: 0.9 }); }
function triggerEfek() { const card = document.getElementById('stokCard'); if (card) { const rect = card.getBoundingClientRect(); buatEfekJatuh(rect.left + rect.width / 2, rect.top); } }
function animasiEfek() { if (!ctx) return; ctx.clearRect(0, 0, canvas.width, canvas.height); for (let i = 0; i < efek.length; i++) { const e = efek[i]; e.vy += e.gravity; e.y += e.vy; e.opacity -= 0.015; if (e.y > canvas.height + 100 || e.opacity <= 0) { efek.splice(i, 1); i--; continue; } ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fillStyle = `rgba(0, 212, 255, ${e.opacity * 0.7})`; ctx.fill(); } requestAnimationFrame(animasiEfek); }
animasiEfek();

// ========== FUNGSI UTAMA ==========
function refreshUI() {
    stokValueEl.innerText = stok;
    hargaJualDisplay.innerText = `Rp${HARGA_JUAL.toLocaleString()}`;
    const labaPerItem = HARGA_JUAL - 3000;
    labaDisplay.innerText = `Rp${labaPerItem.toLocaleString()}`;
    const totalUntung = totalTerjual * labaPerItem;
    const totalUtang = daftarUtang.reduce((s, i) => s + i.nominal, 0);
    const uangCash = totalUntung - totalUtang;
    totalUntungStat.innerText = `Rp${totalUntung.toLocaleString()}`;
    totalOmsetStat.innerText = `Rp${totalOmset.toLocaleString()}`;
    uangCashStat.innerText = `Rp${uangCash.toLocaleString()}`;
    totalUtangDisplay.innerText = `Rp${totalUtang.toLocaleString()}`;
    let percent = Math.min((stok / 100) * 100, 100);
    progressFill.style.width = `${percent}%`;
    progressText.innerText = `${stok} / 100`;
    renderUtang();
    renderRiwayat();
    updateChart();
    simpanData();
}

function renderUtang() {
    if (!daftarUtangList) return;
    if (daftarUtang.length === 0) { daftarUtangList.innerHTML = '<div style="color:#aaa; text-align:center;">✨ Kosong</div>'; return; }
    daftarUtangList.innerHTML = '';
    daftarUtang.forEach((item, idx) => {
        const div = document.createElement('div'); div.className = 'utang-item';
        div.innerHTML = `<span>${item.deskripsi || 'Utang'}</span><span>Rp${item.nominal.toLocaleString()} <button class="hapusUtangBtn" data-idx="${idx}" style="background:#ff6b6b; border:none; border-radius:20px; padding:2px 8px; margin-left:6px;">Hapus</button></span>`;
        daftarUtangList.appendChild(div);
    });
    document.querySelectorAll('.hapusUtangBtn').forEach(btn => { btn.addEventListener('click', (e) => { const idx = parseInt(btn.dataset.idx); daftarUtang.splice(idx, 1); refreshUI(); }); });
}

function renderRiwayat() {
    if (!riwayatList) return;
    let filtered = daftarTransaksi;
    if (filterMode === 'today') {
        const today = new Date().toLocaleDateString('id-ID');
        filtered = daftarTransaksi.filter(t => t.waktu.split(',')[0] === today);
    }
    if (filtered.length === 0) { riwayatList.innerHTML = '<div style="text-align:center; color:#aaa;">✨ Kosong</div>'; return; }
    riwayatList.innerHTML = '';
    [...filtered].reverse().forEach(tr => {
        const div = document.createElement('div'); div.className = 'riwayat-item-ultra';
        div.innerHTML = `<strong>${tr.nama}</strong> beli ${tr.jumlah} voucher @ Rp${tr.harga.toLocaleString()}<br>Total: Rp${tr.totalBayar.toLocaleString()} | Kembalian: Rp${tr.kembalian.toLocaleString()}<br><small>${tr.waktu}</small>`;
        riwayatList.appendChild(div);
    });
}

function simpanData() { localStorage.setItem('spiderUltra', JSON.stringify({ stok, totalTerjual, totalOmset, daftarTransaksi, daftarUtang, HARGA_JUAL })); }
function muatData() { const s = localStorage.getItem('spiderUltra'); if (s) { try { const d = JSON.parse(s); stok = d.stok || 0; totalTerjual = d.totalTerjual || 0; totalOmset = d.totalOmset || 0; daftarTransaksi = d.daftarTransaksi || []; daftarUtang = d.daftarUtang || []; if (d.HARGA_JUAL) HARGA_JUAL = d.HARGA_JUAL; } catch(e) {} } refreshUI(); }

// ========== EVENT STOK & UTANG ==========
document.getElementById('btnTambahStok')?.addEventListener('click', () => { let t = parseInt(document.getElementById('inputTambahStok').value); if (isNaN(t)) t = 10; stok += t; refreshUI(); triggerEfek(); });
document.getElementById('btnSetStokAwal')?.addEventListener('click', () => { let baru = parseInt(prompt('Set stok awal:', stok)); if (!isNaN(baru) && baru >= 0) { stok = baru; refreshUI(); triggerEfek(); } });
document.getElementById('editHargaBtn')?.addEventListener('click', () => { let h = parseInt(prompt('Harga jual baru:', HARGA_JUAL)); if (!isNaN(h) && h > 0) { HARGA_JUAL = h; refreshUI(); triggerEfek(); } });
document.getElementById('btnTambahUtang')?.addEventListener('click', () => { let nom = parseInt(document.getElementById('inputUtang').value); if (isNaN(nom) || nom <= 0) return alert('Masukkan nominal'); daftarUtang.push({ deskripsi: `Utang ${new Date().toLocaleDateString()}`, nominal: nom }); document.getElementById('inputUtang').value = ''; refreshUI(); triggerEfek(); });
document.getElementById('btnUndoTransaksi')?.addEventListener('click', () => { if (daftarTransaksi.length === 0) return alert('Tidak ada transaksi'); const last = daftarTransaksi.pop(); stok += last.jumlah; totalTerjual -= last.jumlah; totalOmset -= last.totalBayar; refreshUI(); triggerEfek(); alert(`✅ Transaksi ${last.nama} dibatalkan`); });
document.getElementById('btnResetSemua')?.addEventListener('click', () => { if (confirm('Reset semua data?')) { stok = 0; totalTerjual = 0; totalOmset = 0; daftarTransaksi = []; daftarUtang = []; refreshUI(); } });
document.getElementById('btnExportStruk')?.addEventListener('click', () => { if (daftarTransaksi.length === 0) return alert('Belum ada transaksi'); const last = daftarTransaksi[daftarTransaksi.length - 1]; const struk = `🕷️ SPIDER-VOUCHER ULTRA\nNama: ${last.nama}\nJumlah: ${last.jumlah} voucher\nTotal: Rp${last.totalBayar.toLocaleString()}\nKembalian: Rp${last.kembalian.toLocaleString()}\nTerima kasih!`; navigator.clipboard.writeText(struk); alert('✅ Struk dicopy!'); });

// FILTER RIWAYAT
document.getElementById('filterAllBtn')?.addEventListener('click', () => { filterMode = 'all'; document.getElementById('filterAllBtn').classList.add('active'); document.getElementById('filterTodayBtn').classList.remove('active'); renderRiwayat(); });
document.getElementById('filterTodayBtn')?.addEventListener('click', () => { filterMode = 'today'; document.getElementById('filterTodayBtn').classList.add('active'); document.getElementById('filterAllBtn').classList.remove('active'); renderRiwayat(); });

// ========== ALUR JUALAN (MODAL) ==========
const modal = document.getElementById('alurModal');
const alurContainer = document.getElementById('alurContainer');
function bukaModal() { modal.style.display = 'flex'; triggerEfek(); }
function tutupModal() { modal.style.display = 'none'; while (alurContainer.children.length > 1) alurContainer.removeChild(alurContainer.lastChild); }

function mulaiAlur() {
    alurContainer.innerHTML = '';
    const step = document.createElement('div'); step.className = 'step-card';
    step.innerHTML = `<div class="form-step"><label>📝 NAMA PEMBELI</label><input type="text" id="stepNama" placeholder="Nama pembeli"><button id="stepLanjut" class="btn-lanjut">LANJUT</button></div>`;
    alurContainer.appendChild(step);
    document.getElementById('stepLanjut')?.addEventListener('click', () => { const nama = document.getElementById('stepNama')?.value.trim(); if (!nama) return alert('Isi nama'); stepJumlah(nama); });
}
function stepJumlah(nama) { const step = document.querySelector('.step-card'); step.innerHTML = `<div class="form-step"><label>🔢 ${nama} beli berapa voucher? (1 = Rp${HARGA_JUAL.toLocaleString()})</label><input type="number" id="stepJumlah" min="1" value="1"><button id="stepLanjut2" class="btn-lanjut">LANJUT</button></div>`;
    document.getElementById('stepLanjut2')?.addEventListener('click', () => { let j = parseInt(document.getElementById('stepJumlah')?.value); if (isNaN(j) || j < 1) j = 1; if (j > stok) return alert(`Stok cuma ${stok}`); stepBayar(nama, j); }); }
function stepBayar(nama, jumlah) { const total = jumlah * HARGA_JUAL; const step = document.querySelector('.step-card'); step.innerHTML = `<div class="form-step"><label>💵 TOTAL: Rp${total.toLocaleString()}</label><label>Uang diterima:</label><input type="number" id="stepUang" placeholder="Nominal"><button id="stepBayarBtn" class="btn-lanjut">HITUNG KEMBALIAN</button></div>`;
    document.getElementById('stepBayarBtn')?.addEventListener('click', () => { let uang = parseInt(document.getElementById('stepUang')?.value); if (isNaN(uang) || uang < total) return alert(`Uang kurang! Minimal Rp${total.toLocaleString()}`); stepSelesai(nama, jumlah, total, uang - total); }); }
function stepSelesai(nama, jumlah, totalBayar, kembalian) {
    stok -= jumlah; totalTerjual += jumlah; totalOmset += totalBayar;
    daftarTransaksi.push({ nama, jumlah, totalBayar, kembalian, harga: HARGA_JUAL, waktu: new Date().toLocaleString('id-ID') });
    refreshUI(); triggerEfek();
    const step = document.querySelector('.step-card');
    step.innerHTML = `<div class="hasil-bayar"><p>✅ TRANSAKSI BERHASIL</p><p>${nama} beli ${jumlah} voucher</p><p>💰 Bayar: Rp${totalBayar.toLocaleString()} | Kembali: Rp${kembalian.toLocaleString()}</p><p>📦 Stok: ${stok}</p><button id="jualLagi" class="btn-lanjut">JUAL LAGI</button><button id="selesai" style="margin-top:10px; background:#333; border:none; padding:10px; border-radius:40px;">Tutup</button></div>`;
    document.getElementById('jualLagi')?.addEventListener('click', () => { mulaiAlur(); });
    document.getElementById('selesai')?.addEventListener('click', () => { tutupModal(); });
}

document.getElementById('btnMulaiJual')?.addEventListener('click', () => { bukaModal(); mulaiAlur(); });
document.getElementById('btnMulaiJualModal')?.addEventListener('click', () => { bukaModal(); mulaiAlur(); });

// TOGGLE MODE (hanya untuk gaya)
let modeKeren = true;
document.getElementById('toggleModeBtn')?.addEventListener('click', () => {
    modeKeren = !modeKeren;
    document.body.style.filter = modeKeren ? 'none' : 'grayscale(0.2) contrast(1.1)';
    alert(modeKeren ? "Mode Keren Aktif" : "Mode Simple Aktif");
});

// INIT
muatData();
initChart();