const fileInput = document.getElementById("fileInput");
const uploadZone = document.getElementById("uploadZone");
const imagesPanel = document.getElementById("imagesPanel");
const imageGrid = document.getElementById("imageGrid");
const imageCount = document.getElementById("imageCount");
const generateButton = document.getElementById("generateButton");
const toast = document.getElementById("toast");

let images = [];
let fitMode = "fit";
let draggedId = null;
let currentLanguage = "id";
let currentRegion = "id";
let billingPeriod = "monthly";
let selectedPlan = null;

const translations = {
  id: {
    navHome:"Beranda", navHistory:"Riwayat", upgradeTitle:"Tingkatkan Plan", upgradeText:"Pilih paket premium",
    buyPremium:"Beli Premium", historyEyebrow:"ARSIP PDF", historyTitle:"Riwayat PDF",
    eyebrow:"Konverter Dokumen", pageTitle:"Foto ke PDF", pricingEyebrow:"PILIH LANGGANAN",
    pricingTitle:"Paket untuk setiap kebutuhan", monthly:"Bulanan", yearly:"Tahunan", save:"Hem 40%",
    popular:"Paling populer", choose:"Pilih Paket", uploadTitle:"Tambah Foto", uploadText:"Seret foto ke sini atau pilih dari perangkat",
    selectPhoto:"Pilih Foto", generate:"Buat PDF", dark:"Mode gelap aktif", light:"Mode terang aktif",
    photoSelected:"foto", removeAll:"Hapus semua", addPhoto:"Tambah Foto"
  },
  en: {
    navHome:"Home", navHistory:"History", upgradeTitle:"Upgrade Plan", upgradeText:"Choose a premium plan",
    buyPremium:"Buy Premium", historyEyebrow:"PDF ARCHIVE", historyTitle:"PDF History",
    eyebrow:"Document Converter", pageTitle:"Photo to PDF", pricingEyebrow:"CHOOSE SUBSCRIPTION",
    pricingTitle:"Plans for every need", monthly:"Monthly", yearly:"Yearly", save:"Save 40%",
    popular:"Most popular", choose:"Choose Plan", uploadTitle:"Add Photos", uploadText:"Drag photos here or choose from your device",
    selectPhoto:"Select Photos", generate:"Create PDF", dark:"Dark mode enabled", light:"Light mode enabled",
    photoSelected:"photos", removeAll:"Remove all", addPhoto:"Add Photos"
  },
  ko: {
    navHome:"홈", navHistory:"기록", upgradeTitle:"플랜 업그레이드", upgradeText:"프리미엄 플랜 선택",
    buyPremium:"프리미엄 구매", historyEyebrow:"PDF 보관함", historyTitle:"PDF 기록",
    eyebrow:"문서 변환기", pageTitle:"사진을 PDF로", pricingEyebrow:"구독 선택",
    pricingTitle:"필요에 맞는 요금제", monthly:"월간", yearly:"연간", save:"40% 할인",
    popular:"인기 플랜", choose:"플랜 선택", uploadTitle:"사진 추가", uploadText:"사진을 여기에 끌어오거나 기기에서 선택하세요",
    selectPhoto:"사진 선택", generate:"PDF 만들기", dark:"다크 모드 활성화", light:"라이트 모드 활성화",
    photoSelected:"장", removeAll:"전체 삭제", addPhoto:"사진 추가"
  }
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

async function addFiles(files) {
  const valid = [...files].filter(file => file.type.startsWith("image/") && file.size <= 50 * 1024 * 1024);
  if (!valid.length) {
    showToast("Pilih file JPG, PNG, atau WEBP maksimal 50 MB");
    return;
  }

  for (const file of valid) {
    const url = URL.createObjectURL(file);
    try {
      const dimensions = await getImageDimensions(url);
      images.push({ id: crypto.randomUUID(), file, url, width: dimensions.width, height: dimensions.height });
    } catch {
      URL.revokeObjectURL(url);
    }
  }
  renderImages();
  showToast(`${valid.length} foto berhasil ditambahkan`);
}

function getImageDimensions(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = reject;
    img.src = url;
  });
}

function renderImages() {
  const hasImages = images.length > 0;
  uploadZone.hidden = hasImages;
  imagesPanel.hidden = !hasImages;
  generateButton.disabled = !hasImages;
  imageCount.textContent = `${images.length} ${translations[currentLanguage].photoSelected}`;
  imageGrid.innerHTML = "";

  images.forEach((image, index) => {
    const card = document.createElement("div");
    card.className = "image-card";
    card.draggable = true;
    card.dataset.id = image.id;
    card.innerHTML = `
      <img src="${image.url}" alt="Foto ${index + 1}">
      <span class="image-number">${index + 1}</span>
      <div class="image-actions">
        <button class="image-action rotate" type="button" title="Putar" aria-label="Putar foto">
          <svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>
        </button>
        <button class="image-action remove" type="button" title="Hapus" aria-label="Hapus foto">
          <svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>
        </button>
      </div>`;
    card.querySelector(".remove").addEventListener("click", () => removeImage(image.id));
    card.querySelector(".rotate").addEventListener("click", () => rotateImage(image.id));
    card.addEventListener("dragstart", () => {
      draggedId = image.id;
      card.classList.add("dragging");
    });
    card.addEventListener("dragend", () => card.classList.remove("dragging"));
    card.addEventListener("dragover", event => event.preventDefault());
    card.addEventListener("drop", event => {
      event.preventDefault();
      moveImage(draggedId, image.id);
    });
    imageGrid.appendChild(card);
  });
}

function removeImage(id) {
  const image = images.find(item => item.id === id);
  if (image) URL.revokeObjectURL(image.url);
  images = images.filter(item => item.id !== id);
  renderImages();
}

function moveImage(fromId, toId) {
  if (!fromId || fromId === toId) return;
  const fromIndex = images.findIndex(item => item.id === fromId);
  const toIndex = images.findIndex(item => item.id === toId);
  const [moved] = images.splice(fromIndex, 1);
  images.splice(toIndex, 0, moved);
  renderImages();
}

async function rotateImage(id) {
  const image = images.find(item => item.id === id);
  if (!image) return;
  const img = await loadHtmlImage(image.url);
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalHeight;
  canvas.height = img.naturalWidth;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  URL.revokeObjectURL(image.url);
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", .92));
  image.url = URL.createObjectURL(blob);
  image.file = new File([blob], image.file.name, { type: "image/jpeg" });
  [image.width, image.height] = [image.height, image.width];
  renderImages();
  showToast("Foto diputar 90°");
}

function loadHtmlImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function openPdfDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("PictTwoPDFHistory", 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("pdfs")) db.createObjectStore("pdfs", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function savePdfHistory(fileName, blob) {
  const db = await openPdfDatabase();
  const record = { id: crypto.randomUUID(), fileName, blob, size: blob.size, createdAt: Date.now() };
  await new Promise((resolve, reject) => {
    const transaction = db.transaction("pdfs", "readwrite");
    transaction.objectStore("pdfs").put(record);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
  db.close();
}

async function getPdfHistory() {
  const db = await openPdfDatabase();
  const records = await new Promise((resolve, reject) => {
    const request = db.transaction("pdfs", "readonly").objectStore("pdfs").getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return records.sort((a, b) => b.createdAt - a.createdAt).slice(0, 30);
}

async function deletePdfHistory(id) {
  const db = await openPdfDatabase();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction("pdfs", "readwrite");
    transaction.objectStore("pdfs").delete(id);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
  db.close();
  openHistory();
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function openHistory() {
  const modal = document.getElementById("historyModal");
  const list = document.getElementById("historyList");
  modal.hidden = false;
  list.innerHTML = `<div class="history-empty">Memuat riwayat...</div>`;
  try {
    const records = await getPdfHistory();
    if (!records.length) {
      list.innerHTML = `<div class="history-empty">Belum ada PDF yang dibuat</div>`;
      return;
    }
    list.innerHTML = records.map(record => `
      <article class="history-item">
        <div class="history-icon">PDF</div>
        <div class="history-info">
          <strong>${escapeHtml(record.fileName)}</strong>
          <span>${new Date(record.createdAt).toLocaleString()} · ${formatSize(record.size)}</span>
        </div>
        <div class="history-actions">
          <button type="button" data-download="${record.id}">Unduh</button>
          <button type="button" data-delete="${record.id}">Hapus</button>
        </div>
      </article>`).join("");
    records.forEach(record => {
      const item = list.querySelector(`[data-download="${record.id}"]`);
      item?.addEventListener("click", () => downloadBlob(record.blob, record.fileName));
    });
    records.forEach(record => {
      const item = list.querySelector(`[data-delete="${record.id}"]`);
      item?.addEventListener("click", () => deletePdfHistory(record.id));
    });
  } catch (error) {
    console.error(error);
    list.innerHTML = `<div class="history-empty">Riwayat tidak dapat dimuat</div>`;
  }
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML;
}

async function createPdf() {
  if (!window.jspdf) {
    showToast("Library PDF gagal dimuat. Periksa koneksi internet.");
    return;
  }
  generateButton.disabled = true;
  generateButton.querySelector("span").textContent = "Menyiapkan PDF...";

  try {
    const { jsPDF } = window.jspdf;
    const pageSize = document.getElementById("pageSize").value;
    const orientationSetting = document.getElementById("orientation").value;
    const margin = Number(document.getElementById("marginRange").value);
    const quality = Number(document.getElementById("qualityRange").value) / 100;
    const grayscale = document.getElementById("grayscale").checked;
    const pageNumbers = document.getElementById("pageNumbers").checked;
    let pdf = null;

    for (let i = 0; i < images.length; i++) {
      const image = await prepareImage(images[i], grayscale);
      const landscape = orientationSetting === "landscape" ||
        (orientationSetting === "auto" && image.width > image.height);
      const orientation = orientationSetting === "portrait" ? "portrait" : (landscape ? "landscape" : "portrait");

      if (!pdf) {
        pdf = new jsPDF({ orientation, unit: "mm", format: pageSize, compress: true });
      } else {
        pdf.addPage(pageSize, orientation);
      }

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const availableWidth = pageWidth - margin * 2;
      const availableHeight = pageHeight - margin * 2;
      const ratio = image.width / image.height;
      let drawWidth = availableWidth;
      let drawHeight = drawWidth / ratio;

      if (fitMode === "fit") {
        if (drawHeight > availableHeight) {
          drawHeight = availableHeight;
          drawWidth = drawHeight * ratio;
        }
      } else if (fitMode === "fill") {
        drawWidth = availableWidth;
        drawHeight = availableHeight;
      } else {
        drawWidth = Math.min(image.width * 0.264583, availableWidth);
        drawHeight = drawWidth / ratio;
      }

      const x = (pageWidth - drawWidth) / 2;
      const y = (pageHeight - drawHeight) / 2;

      if (fitMode === "fill") {
        const scale = Math.max(availableWidth / drawWidth, availableHeight / drawHeight);
        const tempWidth = availableWidth / scale;
        const tempHeight = availableHeight / scale;
        void tempWidth;
        void tempHeight;
      }
      pdf.addImage(image.dataUrl, "JPEG", x, y, drawWidth, drawHeight, undefined, "FAST");

      if (pageNumbers) {
        pdf.setFontSize(9);
        pdf.setTextColor(130);
        pdf.text(`${i + 1}`, pageWidth / 2, pageHeight - 5, { align: "center" });
      }
    }

    let name = document.getElementById("fileName").value.trim() || "dokumen-foto";
    name = name.replace(/[<>:"/\\|?*]+/g, "-").replace(/\.pdf$/i, "");
    const fileName = `${name}.pdf`;
    const blob = pdf.output("blob");
    await savePdfHistory(fileName, blob);
    downloadBlob(blob, fileName);
    showToast("PDF berhasil dibuat");
  } catch (error) {
    console.error(error);
    showToast("Gagal membuat PDF");
  } finally {
    generateButton.disabled = images.length === 0;
    generateButton.querySelector("span").textContent = "Buat PDF";
  }
}

async function prepareImage(image, grayscale) {
  const img = await loadHtmlImage(image.url);
  const maxDimension = 2400;
  let width = img.naturalWidth;
  let height = img.naturalHeight;
  if (Math.max(width, height) > maxDimension) {
    const scale = maxDimension / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  if (grayscale) {
    const pixels = ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const gray = pixels.data[i] * .299 + pixels.data[i + 1] * .587 + pixels.data[i + 2] * .114;
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = gray;
    }
    ctx.putImageData(pixels, 0, 0);
  }
  const quality = Number(document.getElementById("qualityRange").value) / 100;
  return { dataUrl: canvas.toDataURL("image/jpeg", quality), width, height };
}

document.getElementById("selectButton").addEventListener("click", () => fileInput.click());
document.getElementById("addMoreButton").addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", event => addFiles(event.target.files));

["dragenter", "dragover"].forEach(type => uploadZone.addEventListener(type, event => {
  event.preventDefault();
  uploadZone.classList.add("dragover");
}));
["dragleave", "drop"].forEach(type => uploadZone.addEventListener(type, event => {
  event.preventDefault();
  uploadZone.classList.remove("dragover");
}));
uploadZone.addEventListener("drop", event => addFiles(event.dataTransfer.files));

document.getElementById("clearButton").addEventListener("click", () => {
  images.forEach(image => URL.revokeObjectURL(image.url));
  images = [];
  renderImages();
});

document.getElementById("fitMode").addEventListener("click", event => {
  if (!event.target.dataset.fit) return;
  fitMode = event.target.dataset.fit;
  document.querySelectorAll("#fitMode button").forEach(button => button.classList.remove("active"));
  event.target.classList.add("active");
});

document.getElementById("marginRange").addEventListener("input", event => {
  document.getElementById("marginValue").textContent = `${event.target.value} mm`;
});
document.getElementById("qualityRange").addEventListener("input", event => {
  document.getElementById("qualityValue").textContent = `${event.target.value}%`;
});
generateButton.addEventListener("click", createPdf);
document.getElementById("themeButton").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  showToast(document.body.classList.contains("dark") ? translations[currentLanguage].dark : translations[currentLanguage].light);
});

document.getElementById("upgradeButton").addEventListener("click", () => {
  document.getElementById("pricingModal").hidden = false;
  renderPlans();
});
document.getElementById("topUpgradeButton").addEventListener("click", () => {
  document.getElementById("pricingModal").hidden = false;
  renderPlans();
});
document.getElementById("closePricing").addEventListener("click", () => {
  document.getElementById("pricingModal").hidden = true;
});
document.getElementById("closeCheckout").addEventListener("click", () => {
  document.getElementById("checkoutModal").hidden = true;
});
document.getElementById("historyButton").addEventListener("click", openHistory);
document.getElementById("closeHistory").addEventListener("click", () => {
  document.getElementById("historyModal").hidden = true;
});
document.getElementById("billingToggle").addEventListener("click", event => {
  const button = event.target.closest("[data-period]");
  if (!button) return;
  billingPeriod = button.dataset.period;
  document.querySelectorAll("#billingToggle button").forEach(item => item.classList.remove("active"));
  button.classList.add("active");
  renderPlans();
});
document.getElementById("languageSelect").addEventListener("change", event => {
  currentLanguage = event.target.value;
  applyLanguage();
});

applyLanguage();

function applyLanguage() {
  const t = translations[currentLanguage];
  document.documentElement.lang = currentLanguage === "ko" ? "ko" : currentLanguage;
  document.querySelectorAll("[data-i18n]").forEach(element => {
    const key = element.dataset.i18n;
    if (t[key]) element.textContent = t[key];
  });
  const uploadTitle = document.querySelector(".upload-zone h2");
  const uploadText = document.querySelector(".upload-zone p");
  const selectPhoto = document.querySelector("#selectButton");
  if (uploadTitle) uploadTitle.textContent = t.uploadTitle;
  if (uploadText) uploadText.textContent = t.uploadText;
  if (selectPhoto) selectPhoto.lastChild.textContent = ` ${t.selectPhoto}`;
  generateButton.querySelector("span").textContent = t.generate;
  const clearButton = document.getElementById("clearButton");
  if (clearButton) clearButton.textContent = t.removeAll;
  renderPlans();
}

function formatPrice(amount) {
  if (currentRegion === "id") return `Rp${amount.toLocaleString("id-ID")}`;
  if (currentRegion === "kr") return `₩${amount.toLocaleString("ko-KR")}`;
  return `$${amount.toFixed(2)}`;
}

function getPlanPrices() {
  if (currentRegion === "id") {
    return billingPeriod === "monthly"
      ? [{ name:"Basic", monthly:49000, features:["100 PDF / hari","Tanpa watermark","Kualitas tinggi"] }, { name:"Pro", monthly:79000, featured:true, features:["PDF tanpa batas","Batch processing","OCR & kompresi"] }, { name:"Team", monthly:129000, features:["5 pengguna","Riwayat tersinkron","Prioritas dukungan"] }]
      : [{ name:"Basic", yearly:350000, features:["100 PDF / hari","Tanpa watermark","Kualitas tinggi"] }, { name:"Pro", yearly:570000, featured:true, features:["PDF tanpa batas","Batch processing","OCR & kompresi"] }, { name:"Team", yearly:930000, features:["5 pengguna","Riwayat tersinkron","Prioritas dukungan"] }];
  }
  if (currentRegion === "kr") {
    return billingPeriod === "monthly"
      ? [{ name:"Basic", monthly:3900, features:["일일 PDF 100개","워터마크 없음","고화질"] }, { name:"Pro", monthly:6900, featured:true, features:["무제한 PDF","일괄 처리","OCR 및 압축"] }, { name:"Team", monthly:9900, features:["사용자 5명","동기화 기록","우선 지원"] }]
      : [{ name:"Basic", yearly:28000, features:["일일 PDF 100개","워터마크 없음","고화질"] }, { name:"Pro", yearly:50000, featured:true, features:["무제한 PDF","일괄 처리","OCR 및 압축"] }, { name:"Team", yearly:71000, features:["사용자 5명","동기화 기록","우선 지원"] }];
  }
  return billingPeriod === "monthly"
    ? [{ name:"Basic", monthly:2.99, features:["100 PDFs/day","No watermark","High quality"] }, { name:"Pro", monthly:5.99, featured:true, features:["Unlimited PDFs","Batch processing","OCR & compression"] }, { name:"Team", monthly:9.99, features:["5 users","Synced history","Priority support"] }]
    : [{ name:"Basic", yearly:21.49, features:["100 PDFs/day","No watermark","High quality"] }, { name:"Pro", yearly:43.09, featured:true, features:["Unlimited PDFs","Batch processing","OCR & compression"] }, { name:"Team", yearly:71.99, features:["5 users","Synced history","Priority support"] }];
}

function renderPlans() {
  const t = translations[currentLanguage];
  const plans = getPlanPrices();
  document.getElementById("planGrid").innerHTML = plans.map(plan => {
    const amount = billingPeriod === "monthly" ? plan.monthly : plan.yearly;
    return `<article class="plan-card${plan.featured ? " featured" : ""}">
      ${plan.featured ? `<span class="popular-badge">${t.popular}</span>` : ""}
      <h3>${plan.name}</h3>
      <div class="plan-price"><strong>${formatPrice(amount)}</strong><span> / ${billingPeriod === "monthly" ? t.monthly.toLowerCase() : t.yearly.toLowerCase()}</span></div>
      <ul>${plan.features.map(feature => `<li>${feature}</li>`).join("")}</ul>
      <button class="plan-button" type="button" data-plan="${plan.name}" data-featured="${plan.featured ? "1" : "0"}">${t.choose}</button>
    </article>`;
  }).join("");
  document.querySelectorAll(".plan-button").forEach(button => button.addEventListener("click", () => openCheckout(button.dataset.plan)));
}

function openCheckout(planName) {
  selectedPlan = getPlanPrices().find(plan => plan.name === planName);
  document.getElementById("pricingModal").hidden = true;
  document.getElementById("checkoutModal").hidden = false;
  renderCheckout();
}

function getPaymentMethods() {
  if (currentRegion === "id") return [
    { id:"qris", name:"QRIS", logo:"QRIS", detail:"Pindai dengan aplikasi bank atau e-wallet" },
    { id:"bank", name:"BCA / Mandiri / BNI", logo:"BANK", detail:"Transfer bank" },
    { id:"paypal", name:"PayPal", logo:"PayPal", detail:"Pembayaran melalui WhatsApp" }
  ];
  if (currentRegion === "kr") return [
    { id:"card", name:"Kartu Kredit / Debit", logo:"CARD", detail:"Visa · Mastercard" },
    { id:"bank", name:"Toss / KakaoPay / Bank", logo:"PAY", detail:"Pembayaran lokal" },
    { id:"paypal", name:"PayPal", logo:"PayPal", detail:"PayPal" }
  ];
  return [
    { id:"paypal", name:"PayPal", logo:"PayPal", detail:"PayPal & kartu" },
    { id:"card", name:"Credit / Debit Card", logo:"CARD", detail:"Visa · Mastercard · AMEX" },
    { id:"bank", name:"Bank Transfer", logo:"BANK", detail:"ACH / bank transfer" }
  ];
}

function renderCheckout(selectedMethod = null) {
  const amount = billingPeriod === "monthly" ? selectedPlan.monthly : selectedPlan.yearly;
  const methods = getPaymentMethods();
  const method = methods.find(item => item.id === (selectedMethod || methods[0].id));
  const content = document.getElementById("checkoutContent");
  content.innerHTML = `
    <div class="checkout-head">
      <div class="checkout-icon">✓</div>
      <h2 id="checkoutTitle">${translations[currentLanguage].choose}</h2>
      <p>PictTwoPDF ${selectedPlan.name} · ${billingPeriod === "monthly" ? translations[currentLanguage].monthly : translations[currentLanguage].yearly}</p>
    </div>
    <div class="checkout-summary"><strong>${selectedPlan.name} Plan</strong><span>${formatPrice(amount)}</span></div>
    <div class="payment-list">
      ${methods.map(item => `<button class="payment-option" type="button" data-method="${item.id}">
        <span><b class="payment-logo">${item.logo}</b>${item.name}</span><span>›</span>
      </button>`).join("")}
    </div>
    <div class="payment-detail" id="paymentDetail"></div>
  `;
  document.querySelectorAll(".payment-option").forEach(button => button.addEventListener("click", () => renderCheckout(button.dataset.method)));
  renderPaymentDetail(method, amount);
}

function renderPaymentDetail(method, amount) {
  const detail = document.getElementById("paymentDetail");
  if (method.id === "qris") {
    detail.innerHTML = `<small id="qrisStatus">Memeriksa QRIS Dana...</small><div class="qris-box" id="qrisCanvas"><span>QRIS belum dimuat</span></div><strong>${formatPrice(amount)}</strong><button class="checkout-submit" type="button" id="openDanaQris">Minta QRIS Dana via WhatsApp</button>`;
    document.getElementById("openDanaQris").addEventListener("click", () => openWhatsApp(
      "6285135893891",
      `Halo, saya ingin membayar Premium PictTwoPDF plan ${selectedPlan?.name || "Pro"} sebesar ${formatPrice(amount)} melalui QRIS Dana. Mohon kirim QRIS QR Code Dana Bisnis.`
    ));
    loadConfiguredQris();
  } else if (method.id === "bank") {
    detail.innerHTML = `<small>${method.detail}</small><strong>${formatPrice(amount)}</strong><button class="checkout-submit" type="button" id="requestBankAccount">Minta Rekening via WhatsApp</button>`;
    document.getElementById("requestBankAccount").addEventListener("click", () => openWhatsApp(
      "6285222933101",
      `Halo, saya ingin membeli Premium PictTwoPDF plan ${selectedPlan?.name || "Pro"} sebesar ${formatPrice(amount)}. Mohon berikan nomor rekening untuk pembayaran bank dan petunjuk verifikasi.`
    ));
  } else {
    detail.innerHTML = `<small>Pembayaran manual melalui WhatsApp</small><strong>${formatPrice(amount)}</strong><button class="checkout-submit" type="button" id="openPaypalPayment">Bayar via WhatsApp</button>`;
    document.getElementById("openPaypalPayment").addEventListener("click", () => openWhatsApp(
      "6285222933101",
      `Halo, saya ingin membayar Premium PictTwoPDF plan ${selectedPlan?.name || "Pro"} sebesar ${formatPrice(amount)} menggunakan PayPal. Mohon berikan instruksi pembayaran.`
    ));
  }
}

function openWhatsApp(phone, message) {
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

async function loadConfiguredQris() {
  const qrBox = document.getElementById("qrisCanvas");
  const status = document.getElementById("qrisStatus");
  if (!qrBox || !status) return;

  const showUnavailable = (message) => {
    qrBox.className = "qris-box unavailable";
    qrBox.innerHTML = "<span>QRIS belum dikonfigurasi.<br>Gunakan tombol WhatsApp untuk meminta QR Dana.</span>";
    status.textContent = message;
  };

  try {
    const response = await fetch("/api/payment/qris");
    if (!response.ok) throw new Error("QRIS API unavailable");
    const data = await response.json();
    if (data.error) throw new Error(data.error);
    if (data.qr_image) {
      await displayQrisImage(qrBox, data.qr_image);
    } else if (data.qr_string && window.QRCode) {
      qrBox.className = "qris-real";
      qrBox.innerHTML = "";
      new window.QRCode(qrBox, { text: data.qr_string, width: 164, height: 164 });
    } else {
      throw new Error("QRIS belum dikonfigurasi");
    }
    status.textContent = "QRIS Dana Bisnis siap dipindai";
  } catch (error) {
    try {
      await displayQrisImage(qrBox, "/dana-qris.png");
      status.textContent = "QRIS Dana Bisnis siap dipindai";
    } catch {
      const message = error.message === "QRIS API unavailable"
        ? "Server QRIS belum aktif. Jalankan npm start."
        : "QR Dana asli belum dikonfigurasi di server";
      showUnavailable(message);
    }
  }
}

function displayQrisImage(container, src) {
  return new Promise((resolve, reject) => {
    const image = document.createElement("img");
    image.alt = "QRIS Dana Bisnis";
    image.onload = () => {
      container.className = "qris-real";
      container.replaceChildren(image);
      resolve();
    };
    image.onerror = reject;
    image.src = src;
  });
}
