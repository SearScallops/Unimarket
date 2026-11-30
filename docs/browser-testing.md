# Automated browser checks — R7 foundation

The optional Playwright runner reduces repeated manual viewport checks. It is separate from the Node.js regression and PostgreSQL integration suites and does not start the Express application or use a database. Existing CI security gates remain unchanged.

## Windows (PowerShell)

In the repository root, install the browser test tools in a dedicated Python 3.10+ environment once:

```powershell
py -3 -m venv .venv-browser
.\.venv-browser\Scripts\python.exe -m pip install -r scripts/browser-requirements.txt
.\.venv-browser\Scripts\python.exe -m playwright install chromium
```

Run the offline layout sweep:

```powershell
.\.venv-browser\Scripts\python.exe scripts/browser-smoke.py --static-only
```

If the virtual environment's Python is already on PATH, `npm run test:browser` is equivalent. An optional `--browser firefox` can be used after installing that Playwright browser separately. Chromium was used for initial validation; Firefox automation is not yet validated.

## Coverage and safety

The layout sweep examines every public HTML page at eight viewport sizes, three text sizes and two themes. Application scripts are removed for this phase, local stylesheets are inlined, and external network requests are blocked. It checks document-level horizontal overflow, not pixel-perfect appearance or every interactive state. A pass does not prove accessibility conformance or physical device compatibility.

The experimental fixture-smoke phase can be run without `--static-only` (or with `npm run test:browser:flows` when Python is on PATH). It runs real client-side JavaScript against a temporary loopback HTTP server serving only public files and synthetic guest API responses. All non-GET mutations are refused, unknown API GETs return 401, service workers are blocked, and the browser is prevented from navigating to or fetching external origins. It does not access the development server, credentials, uploads, account records, or PostgreSQL. The phase covers Browse search and filters, empty results, invalid price ranges, simulated search failure and retry, guest request suppression, populated Browse layout and navigation stacking, appearance persistence and reset, and keyboard skip navigation. These flows have not been validated in the initial restricted execution environment because local browser navigation was blocked by its browser policy. They require a successful local run before being treated as accepted.

The runner writes a separate timestamped JSON report and screenshots of failed checks under the ignored `browser-test-results/` directory. A non-zero exit code signals failure. Reports contain synthetic data only; do not treat a static-only pass as a pass of the experimental flows. The browser runner itself does not modify runtime files or the dependency lockfile.

Full authenticated end-to-end tests, live API integration through the browser, mobile keyboard behaviour and physical-device acceptance are outside this initial foundation. The existing database isolation rules must be retained when live browser integration is added.
