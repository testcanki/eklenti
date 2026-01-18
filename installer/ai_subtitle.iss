[Setup]
AppName=AI Altyazı Paneli
AppVersion=0.1.0
DefaultDirName={pf}\AIAltyaziPaneli
DefaultGroupName=AI Altyazı Paneli
OutputBaseFilename=AIAltyaziPaneliInstaller
Compression=lzma
SolidCompression=yes

[Files]
Source: "{#SourcePath}\\..\\plugin\\*"; DestDir: "{app}\\plugin"; Flags: recursesubdirs
Source: "{#SourcePath}\\..\\plugin\\manifest.json"; DestDir: "{app}\\plugin"; Flags: ignoreversion

[Icons]
Name: "{group}\\AI Altyazı Paneli"; Filename: "{app}\\plugin\\index.html"

[Run]
Filename: "{cmd}"; Parameters: "/c echo UXP package must be installed via Adobe UXP Developer Tool."; Flags: runhidden
