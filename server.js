const express = require("express");
const fileUpload = require("express-fileupload");
const cors = require("cors");
const { exec } = require("child_process");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(cors());
app.use(fileUpload());

app.post("/generate-apk", async (req, res) => {
  const webUrl = req.body.webUrl;
  const appName = req.body.appName;
  const iconFile = req.files?.icon;

  if(!webUrl || !appName) return res.status(400).send("Missing parameters");

  const tempDir = path.join(__dirname, "temp", Date.now().toString());
  fs.mkdirSync(tempDir, { recursive:true });

  if(iconFile) {
    fs.writeFileSync(path.join(tempDir,"icon.png"), iconFile.data);
  }

  // Bubblewrap CLI deve estar instalado no Render
  // Instala via: npm install -g @bubblewrap/cli
  // Comando para gerar APK:
  const cmd = `bubblewrap init --manifestUrl ${webUrl} --appId com.example.${Date.now()} --appVersion 1.0.0 --apkPath ${tempDir}/app.apk --display ${appName} ${iconFile ? '--icon '+path.join(tempDir,'icon.png') : ''}`;

  exec(cmd, (err) => {
    if(err) {
      console.error(err);
      return res.status(500).send("Failed to generate APK");
    }

    const apkPath = path.join(tempDir,"app.apk");
    if(!fs.existsSync(apkPath)) return res.status(500).send("APK not found");

    res.download(apkPath, appName+".apk", () => {
      fs.rmSync(tempDir, { recursive:true, force:true });
    });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
