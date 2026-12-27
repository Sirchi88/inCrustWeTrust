# In Crust We Trust – Hof-Pizza by Dani

Private Bestellseite für den Pizza-Abend. Die Seite liegt in `app/`, frühere Entwürfe in `design/`.

- `app/public/` Oberfläche: Bestellablauf (`app.js`), Pizza und Pfeile (`pizza.js`), 3D-Ofen (`ofen.js`), Admin (`admin.js`)
- `app/src/kern.js` alle Regeln (Zeitfenster, Teiglinge, Codes, Preise), `start.js` Startbestand der Karte
- `app/src/worker.js` Cloudflare Worker mit Durable Object als Speicher
- `app/werkzeug/` Bilder freistellen (`bilder.py`), Vorschau ohne Server bauen (`vorschau.mjs`)

## Lokal

    cd app && npm install
    echo "ADMIN_PIN=1234" > .dev.vars
    npm run dev
    npm test

## Online stellen (Cloudflare)

Workers & Pages → Create → Repository verbinden. Projektname: `incrustwetrust` (muss zu `app/wrangler.jsonc` passen), Branch `main`, Path: `app`, Deploy command: `npx wrangler deploy`.
Danach unter Settings → Variables and Secrets das Geheimnis `ADMIN_PIN` anlegen. **Der Code gehört nie ins Repo**, es ist öffentlich.
Wird der Code geändert, sind alle Admin-Geräte automatisch abgemeldet.
