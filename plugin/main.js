const licenseBadge = document.getElementById("licenseBadge");
const licenseStatus = document.getElementById("licenseStatus");
const activateTrial = document.getElementById("activateTrial");
const activateYear = document.getElementById("activateYear");
const checkLicense = document.getElementById("checkLicense");
const generateBtn = document.getElementById("generateBtn");
const generationHint = document.getElementById("generationHint");
const activityLog = document.getElementById("activityLog");
const errorLog = document.getElementById("errorLog");
const licenseKeyInput = document.getElementById("licenseKey");

const logActivity = (message) => {
  const item = document.createElement("li");
  item.textContent = `${new Date().toLocaleTimeString("tr-TR")} · ${message}`;
  activityLog.prepend(item);
};

const logError = (message) => {
  const item = document.createElement("li");
  item.textContent = `${new Date().toLocaleTimeString("tr-TR")} · ${message}`;
  errorLog.prepend(item);
};

const updateLicenseUi = (state) => {
  licenseBadge.textContent = state.badge;
  licenseBadge.style.color = state.color;
  licenseStatus.textContent = state.message;
  generationHint.textContent = state.hint;
};

const requireBackend = (actionName) => {
  const key = licenseKeyInput.value.trim();
  const message = `${actionName} için lisans sunucusuna bağlanılamadı. Lisans anahtarı: ${key || "(girilmeli)"}.`;
  logError(message);
  updateLicenseUi({
    badge: "Sunucu gerekli",
    color: "var(--warning)",
    message: "Lisans doğrulama servisi bağlanmadı. Lütfen lisans sunucusunu yapılandırın.",
    hint: "Lisans doğrulama tamamlandığında altyazı üretimi aktive olur.",
  });
};

activateTrial.addEventListener("click", () => {
  requireBackend("Deneme aktivasyonu");
});

activateYear.addEventListener("click", () => {
  requireBackend("Lisans aktivasyonu");
});

checkLicense.addEventListener("click", () => {
  requireBackend("Lisans kontrolü");
});

generateBtn.addEventListener("click", () => {
  requireBackend("Altyazı üretimi");
});

window.addEventListener("error", (event) => {
  logError(`Beklenmeyen hata: ${event.message}`);
});

window.addEventListener("unhandledrejection", (event) => {
  logError(`İşlenmeyen söz: ${event.reason}`);
});

updateLicenseUi({
  badge: "Lisans bekleniyor",
  color: "var(--warning)",
  message: "Lisans doğrulama servisi kurulmamış. Sunucu bağlantısını yapılandırın.",
  hint: "Lisans doğrulandığında altyazı üretimi aktive olur.",
});
logActivity("Panel hazır.");
