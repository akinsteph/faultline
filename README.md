# Faultline

[Play Faultline online](https://faultline-6xe.pages.dev/)

An open-source engineering learning game. Learn why systems fail, then design, write, test and defend your own solutions.

115 missions map 87 chapters in five book editions. The course starts with simple rules about state and concurrency, then progresses through databases, caches, messaging, payments, architecture, data systems and production failures.

## Run locally

Requires Node.js 22.12+ (22 LTS recommended).

```sh
git clone https://github.com/akinsteph/faultline.git
cd faultline
npm ci
npm run dev
```

Open the printed local URL. A production build:

```sh
npm test
npm run validate
npm run build
npm run preview
```

## How it works

1. **Learn**: a short lesson, exact business rule, recall cards, deeper detail.
2. **Predict**: choose an outcome before stepping through the event trace.
3. **Build**: propose a design; implement code or test modelled candidates.
4. **Break**: introduce failure cases; inspect the evidence and revise.
5. **Defend**: explain trade-offs, reflect on performance and simplicity, and copy a mentor review request.

The Three.js fault table visualizes the current trace state. It is lazy-loaded and has a keyboard-operable text fallback. The models are deliberate simplifications, not actual live infrastructure measurements. JavaScript runs in a disposable browser worker; PHP, Python and Go run on your computer through a Node CLI. These runners are not security sandboxes. Never execute untrusted code.

The 40 code missions include 160 test cases. The other 75 design labs contain 300 scenario checks, not automated judgments of free-text architecture proposals. The book track includes 246 recall cards.

## Practise in your language

For JavaScript use the in-browser editor. In the Build or Break step, select **View sample answer** for an optional solution in your current language. Read the numbered line-by-line explanation to learn what each part does and why it is needed, or switch to Code only. Copy or download the sample without changing your draft. Try the exercise first, then compare approaches. For PHP, Python or Go choose your language, download the draft into this repository, and run the command shown in the lesson. For example:

```sh
node scripts/check.mjs 01 php mission-01.php --phase normal --output report.json
```

Install the selected runtime (PHP, Python 3 or Go 1.21+). Each solution exposes the documented solve function. Import the generated report in the app. Run the separate incident phase when prompted. The runner executes local code with a time limit; do not use it to execute code from strangers.

Progress and drafts are stored in your browser, not on a server. Export JSON in Progress before changing browsers, origins or migrating from Faultline 3.0. Import that backup in the new app.

## Curriculum

- [Chapter map](docs/BOOK_COVERAGE.md)
- [Real infrastructure capstone](docs/CAPSTONE.md)
- [Contribution guide](CONTRIBUTING.md)
- [Design system](DESIGN.md)
- [Architecture notes](docs/ARCHITECTURE.md)
- [Deployment guide](docs/DEPLOYMENT.md)
- [Attributions and source boundaries](docs/ATTRIBUTION.md)

## Contributing

Fork the repository, create a branch, make a focused change, run the tests and open a pull request. Help with new learning missions, clearer examples, scenario accuracy, translations, accessibility, performance, and realistic failure tests. See CONTRIBUTING.md.

MIT licensed. Original learning material is not a substitute for the books or an official certification.
