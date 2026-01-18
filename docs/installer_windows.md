# Windows EXE Kurulum Paketi (UXP Panel)

Bu doküman, UXP panelini EXE kurulum paketine dönüştürmek için gerekli adımları açıklar.

## Gereksinimler

- Adobe UXP Developer Tool
- Inno Setup (veya NSIS)
- Sertifika (imza için önerilir)

## 1) UXP Paketini Oluşturma

1. UXP Developer Tool içinde `plugin` klasörünü açın.
2. Paneli doğrulayın ve paket oluşturun.
3. Çıktı olarak `.ccx` (UXP package) alın.

## 2) EXE Kurulum (Inno Setup)

Aşağıdaki örnek `installer/ai_subtitle.iss` dosyası ile EXE üretilebilir.

```
ISCC.exe installer\ai_subtitle.iss
```

## 3) Dağıtım

- İmzalı EXE yayınlayın.
- Kullanıcıya kurulum sonrası UXP paneli otomatik görünür.
