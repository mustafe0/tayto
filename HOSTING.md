# Tayto: Vercel iyo Firebase

## Waxa la xaqiijiyey

Vercel-ka hadda jira wuxuu soo celiyey: “Adeegga codka weli lama diyaarin.” Taasi waxay ka dhigan tahay in `GOOGLE_API_KEY` aanu ka jirin deegaanka uu appku ku shaqaynayo. Furayaasha ku kaydsan Lovable ma raacaan GitHub, mana gudbaan Vercel ama Firebase.

Astaanta iyo muunadaha codku waxay isticmaalaan `/__l5e/assets-v1/…`, oo Lovable adeegayo. Vercel wuxuu astaanta ka soo celiyey 404. `VITE_TAYTO_ASSET_ORIGIN=https://tayto.lovable.app` ayaa hadda siinaya astaanta iyo dhammaan muunadaha cinwaan shaqaynaya. Tayto-ga Lovable waa inuu sii daabacnaadaa si faylashaas loo helo; tani ma aha wareejin faylasha oo dhan laga madax-bannaan yahay Lovable.

## Environment variables

Liisaska `hosting/vercel.env.example` iyo `hosting/firebase.env.example` waxay leeyihiin qiimayaasha **guud** ee Lovable Cloud. Ma laha furayaal Google oo dhab ah.

| Magac | Halka uu shaqeeyo | Waxa la gelinayo |
| --- | --- | --- |
| `NITRO_PRESET` | Diyaarinta appka | `vercel` ama `firebase_app_hosting` |
| `VITE_TAYTO_ASSET_ORIGIN` | Diyaarinta appka | `https://tayto.lovable.app` |
| `VITE_SUPABASE_URL` | Diyaarinta appka | Qiimaha guud ee liiska |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Diyaarinta appka | Furaha guud ee liiska |
| `SUPABASE_URL` | Appka marka uu shaqaynayo | Qiimaha guud ee liiska |
| `SUPABASE_PUBLISHABLE_KEY` | Appka marka uu shaqaynayo | Furaha guud ee liiska |
| `GOOGLE_API_KEY` | Appka marka uu shaqaynayo, qarsoon | Furahaaga dhabta ah ee Google AI Studio |
| `GOOGLE_API_KEY2` ilaa `GOOGLE_API_KEY10` | Appka marka uu shaqaynayo, qarsoon | Kaliya kuwa aad rabto inaad isticmaasho |

Magacyada `SUPABASE_*` waa magacyada uu koodhku u isticmaalo Lovable Cloud; ha beddelin magacyada. `SUPABASE_PROJECT_ID` iyo `VITE_SUPABASE_PROJECT_ID` looma isticmaalo cod-samaynta. Appkan uma baahna `SUPABASE_SERVICE_ROLE_KEY`, password, `GITHUB_API_KEY`, `LOVABLE_API_KEY`, ama fure Firebase browser ah si cod-samayntu u shaqayso.

**Ha siin fure Google magac ku bilaabma `VITE_`. Ha gelin fure qarsoon GitHub ama faylka `.env.example`.** Fure hore ugu kaydsan Lovable dib loogama soo saari karo; ka soo qaado Google AI Studio ama samee mid cusub halkaas.

## Vercel

1. GitHub ha helo isbeddellada cusub. Vercel → mashruuca Tayto → Settings → Build and Deployment: isticmaal **Other**, root directory-ga meesha `package.json` yaal, iyo **Node.js 22.x**.
2. `vercel.json` wuxuu qeexayaa rakibidda iyo `bun run build:vercel`. Ka saar Output Directory override haddii aad hore ugu qortay `dist`; appkan ma aha bog static ah. Nitro ayaa sameeya `.vercel/output` oo ay ku jiraan qaybta cod-samaynta iyo faylasha muuqaalka.
3. Settings → Environment Variables: geli qiimayaasha guud ee `hosting/vercel.env.example`, kuna dar `GOOGLE_API_KEY` oo dhab ah. Kuwa 2–10 geli kaliya haddii aad hayso. Dooro **Production**; sidoo kale **Preview** haddii aad rabto tijaabada Vercel inay shaqayso. Ha import-gareyn safafka Google ee bannaan.
4. Samee **Redeploy**. Dejimaha cusub ma beddelaan deployment-kii hore. Appku codka wuxuu ka dalbanayaa isla adeegga aad ku martigelisay; ma waco Lovable si uu furaha uga helo.
5. Fur appka: hubi astaanta, taabo **Dhagayso Cabdi**, kadib **Insert sample → Generate speech**. Haddii qalad jiro, Vercel → Logs ka eeg codsigaas; ha soo dirin wax fure qarsoon ah.

Cod-samayntu waxay isticmaali kartaa ilaa 110 ilbiriqsi isku-dayada Google; dejinta Vercel waxaa loo dhigay 120 ilbiriqsi. Muddada iyo cabbirka jawaabtu waxay ku xiran yihiin xadka qorshaha Vercel; qoraal aad u dheer wuxuu weli gaari karaa xadka jawaabta. Ku bilow muunadda gaaban.

## Firebase

Isticmaal **Firebase App Hosting**, ee ha isticmaalin Firebase Hosting static oo keliya: appkan wuxuu u baahan yahay qayb server ah oo ilaalisa furayaasha Google. App Hosting wuxuu u baahan yahay qorshaha **Blaze** iyo billing. Nitro wuxuu taageeraa TanStack Start iyadoo loo marayo preset-ka Firebase App Hosting; ma aha adapter-ka Next.js.

1. Firebase console → samee ama dooro mashruuca → **Build → App Hosting → Get started**. Xidhiidhi GitHub, dooro repository-ga Tayto, laanta saxda ah, iyo root directory-ga `package.json`.
2. `apphosting.yaml` wuxuu leeyahay diyaarinta `npm run build:firebase`, preset-ka Firebase, iyo dejimaha guud. Firebase waa inuu rakibaa dependencies-ka oo dhan, kuwa diyaarinaya appka ku jiraan. Ku hay `bun.lock` repository-ga.
3. App Hosting → backend-kaaga → **Settings → Environment**: **Add new → Secret**, kuna dar `GOOGLE_API_KEY` oo dhab ah, kana dhig mid shaqeeya **RUNTIME**. Ku dar kuwa 2–10 sidaas oo kale haddii loo baahan yahay. Geli qiimaha gudaha Firebase/Google Cloud Secret Manager, ee ha gelin YAML ama GitHub.
4. Haddii aad adeegsato CLI: `firebase apphosting:secrets:set GOOGLE_API_KEY` ayaa ku waydiinaya qiimaha si gooni ah, wuxuuna kaa caawinayaa oggolaanshaha. Secret hore u jira waxaa loo oggolaadaa backend-ka `firebase apphosting:secrets:grantaccess GOOGLE_API_KEY`. Tallaabadan ku samee akoonkaaga Firebase.
5. Samee rollout cusub. Nitro wuxuu soo saaraa `.apphosting/bundle.yaml` iyo `.output/server/index.mjs`; ha beddelin appka bog static ah ama rewrite u dira `index.html`.
6. Marka rollout-ku guulaysto, isticmaal cinwaanka Firebase ku tuso. Domain gaar ah waxaad ku xidhi kartaa App Hosting. Xaqiiji astaanta, muunadda kaydsan, iyo cod cusub.

## Xaaladda hubinta

Labada diyaarinta waxaa lagu tijaabin karaa `bun run build:vercel` iyo `bun run build:firebase`. Guusha diyaarintu ma xaqiijiso in akoonkaaga lagu daabacay ama in furayaasha Google lagu daray. Martigelinta dhabta ah waxay weli sugaysaa inaad dejimaha iyo furayaasha ku darto adeegga aad dooratay, kadibna dib u daabacdo.

## Tixraacyada

- https://nitro.build/deploy/providers/vercel
- https://nitro.build/deploy/providers/firebase
- https://firebase.google.com/docs/app-hosting/configure
- https://firebase.google.com/docs/app-hosting/frameworks-tooling