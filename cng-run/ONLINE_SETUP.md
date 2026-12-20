# CNG Run online chalu korar niyom (5–10 minute, free)

Leaderboard ar "Bondhur shathe khelo" code ready. Shudhu ekta free online database lagbe. Eta **tomar nijer Google account diye** banate hobe.

1. https://console.firebase.google.com khulo, Google account diye login koro.
2. **Create a project** chapo. Naam dao, jemon `cng-run`. Google Analytics lagbe na (off kore dao).
3. Bam pasher menu theke **Realtime Database** khulo (Build-er bhitore thakte pare) → **Create Database**. (Firestore na, *Realtime Database*.)
4. Location: **Singapore (asia-southeast1)**. Bangladesh-er kache, tai druto.
5. **Start in locked mode** → **Enable**.
6. Uporer **Rules** tab khulo. Shob lekha muche `cng-run/firebase-rules.json` file-er shob lekha paste koro → **Publish**.
7. **Data** tab-e ekta address dekhbe, emon: `https://cng-run-xxxx-default-rtdb.asia-southeast1.firebasedatabase.app`. Eta copy kore Claude-ke dao, ba nijei `cng-run/online.js` file-e `window.CNG_DB=''`-er quote-er majhe boshao.

Address-ta gopon kichu na, game-er code-e shobai dekhte pabe. Password ba key kauke dio na; game-er ogula lage na.

## Koto jon khelche dekhar page
Database set hole ei page khulo: https://riajulhaqueshuvo.github.io/CTG-Rush/cng-run/stats.html
- **Ekhon online:** gotto 2.5 minute-e jader game khola chilo (game khola thakle prottek 45 second-e janay).
- **Aj / Mot:** koto ta alada phone ba browser game khuleche. Ek phone dine ek bar-i gona hoy.
- Page-ta Google-e ashbe na (noindex), kintu link je pabe se-o dekhte parbe. Title screen-eo sobai "Ekhon X jon online" dekhe.

## Jana dorkar
- **Free limit (Spark plan):** ek shathe 100 ta connection, mashe 10 GB. Limit shesh hole online kaj korbe na, kintu taka kate na (card add na korle).
- **Cheat:** login nei, tai keu chaile code likhe mittha score pathate pare. Rules shudhu onek boro number, boro naam ar onner score komano atkay.
- **Naam:** player ja likhe shobai ta dekhe. Kharap naam dekhle Firebase-er **Data** tab → `scores` theke oi line delete koro.
