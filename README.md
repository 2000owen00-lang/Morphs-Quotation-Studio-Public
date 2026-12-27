# Morphs | 3D Print Quotation Studio

Client-side quotation, invoice, and internal cost/profit studio for **Morphs Design Group**, supporting both **Print Upon Demand** (FDM & SLA) and **Consultancy Services** workflows in English and Traditional Chinese (`EN / 繁體中文`).

## Live Site

Hosted on GitHub Pages:
`https://2000owen00-lang.github.io/Morphs-Quotation-Studio-Public/`

## Key Features

- **Project Nature Selection**: Animated opening sequence with interactive WebGL shader hero for **Print Upon Demand** and **Consultancy Services**.
- **3D Model Import & Preview**: Client-side STL, OBJ, 3MF, and STEP/CAD import (powered by OpenCASCADE WebAssembly) with an interactive 3D build-plate viewer.
- **In-Browser Slicing & Profiles**: Built-in Kiri:Moto slicing worker with Bambu Lab H2C official profiles for automated print time and filament weight estimates.
- **Pricing & Approval Engine**: Multi-plate FDM/SLA costing, labour line splitting, agreed-price reverse margin solver, expedited/student discounts, payment plans (`F/P`, `D/P + B/P`, `P/P`), and internal approval tracking.
- **Bilingual PDF Generation**: Client-side PDF export (`Inter` + `Source Han Sans TC`) for Client Quotations/Invoices, Internal Profit References, and Appendix A build sheets.
- **Local Project Files**: Open, Save, and Save As `.json` project files directly in the browser.

## Run Locally

Serve the repository root with any static HTTP server (required for ES modules, Web Workers, and WebAssembly):

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080` in your browser.