# Modules extérieurs

Copies non modifiées (sauf mise en forme indiquée) des paquets officiels. L'appli vérifie l'empreinte SHA-256 de chaque fichier avant de s'en servir.

| Fichier | Origine | Licence |
|---|---|---|
| tesseract.min.js, tesseract-worker.min.js | tesseract.js 5.1.1 | Apache-2.0 |
| tesseract-core-lstm.wasm.js | tesseract.js-core 5.1.1 | Apache-2.0 |
| fra.bin | @tesseract.js-data/fra 1.0.0 (4.0.0_best_int/fra.traineddata.gz) | MIT (paquet), Apache-2.0 (modèle) |
| mrz.bin | DoubangoTelecom/tesseractMRZ, commit 1e7adfe (tessdata_fast/mrz.traineddata) | voir le dépôt d'origine |
| html2canvas.min.js | html2canvas 1.4.1 | MIT |
| qrcode.js | qrcode-generator 1.4.4 | MIT |
| jsQR.js | jsqr 1.4.0 | Apache-2.0 |
| communes.txt | @etalab/decoupage-administratif 6.0.0 (data/communes.json, mis en forme « nom;code postal ») | voir LICENSE du paquet |
| adr.json | hazmat-cfr-mcp 0.3.0 (hmt-generated.js, regroupé par numéro ONU) | MIT |

## Dossier moteur/ (lecture des plaques et des pièces, en essai)

Les fichiers « .bin.js » sont des données (moteur compilé, réseaux), renommées pour passer par le canal développeur et être compressées à l'envoi. Ils ne sont jamais exécutés comme script.

| Fichier | Origine | Licence |
|---|---|---|
| ort.js, ort-charge.js, ort-wasm.bin.js | onnxruntime-web 1.20.1 (ort.wasm.min.js sans sa ligne sourceMappingURL, ort-wasm-simd-threaded.mjs, ort-wasm-simd-threaded.wasm) | MIT |
| plaque-repere.bin.js | ankandrew/open-image-models (yolo-v9-t-256-license-plates-end2end.onnx) | MIT |
| plaque-lit.bin.js | ankandrew/fast-plate-ocr (cct_s_v2_global.onnx) | MIT |
| texte-repere.bin.js, texte-lit.bin.js, texte-signes.json | PaddleOCR, PP-OCRv5 mobile (détection ; lecture, modèle latin), conversion ONNX publiée par GreatV/oar-ocr v0.3.0 | Apache 2.0 |
| bande-lit.bin.js | sivakumar-mahalingam/fastmrz 3 (mrz_rec.onnx), entraîné sur des bandes fabriquées | Apache 2.0 |

## Villes du monde

villes-monde.json : GeoNames (geonames.org), licence CC BY 4.0, d'après all-the-cities 3.1.0 (MIT). Modifié : quartiers et communes françaises retirés, signes de transcription simplifiés, noms français courants et noms de pays ajoutés.
