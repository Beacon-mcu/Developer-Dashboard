import { Link } from "react-router-dom";
import { C, Callout, DocPage, FileCode, Install, P, Section, Table, Tabs } from "../kit";

const VITE_ENV = `VITE_BEACON_CLIENT_ID=bcn_app_xxxxxxxxxxxxxxxxxxxxxxxx`;

const VITE_BEACON = `import { BeaconAuth } from "@beaconmcu/auth";

export const beacon = new BeaconAuth({
  clientId: import.meta.env.VITE_BEACON_CLIENT_ID,
  defaultNetwork: "testnet",
});`;

const VITE_HOOK = `import { useEffect, useState } from "react";
import { BeaconError, ErrorCode } from "@beaconmcu/auth";
import { beacon } from "../lib/beacon";

const quiet = (run: Promise<unknown>) =>
  run.catch((e) => {
    if (!(e instanceof BeaconError && e.code === ErrorCode.USER_REJECTED)) throw e;
  });

export function useBeacon() {
  const [address, setAddress] = useState(beacon.getAddress());

  useEffect(() => beacon.on("accountChanged", setAddress), []);

  return {
    address,
    login: () => quiet(beacon.login()),
    logout: () => beacon.logout(),
    backupKey: () => quiet(beacon.exportWallet()),
  };
}`;

const VITE_APP = `import { useBeacon } from "./hooks/useBeacon";

export default function App() {
  const { address, login, logout, backupKey } = useBeacon();

  if (!address) return <button onClick={login}>Log in</button>;

  return (
    <div>
      <p>{address}</p>
      <button onClick={backupKey}>Back up key</button>
      <button onClick={logout}>Log out</button>
    </div>
  );
}`;

const NEXT_ENV = `NEXT_PUBLIC_BEACON_CLIENT_ID=bcn_app_xxxxxxxxxxxxxxxxxxxxxxxx`;

const NEXT_BEACON = `import { BeaconAuth } from "@beaconmcu/auth";

export const beacon = new BeaconAuth({
  clientId: process.env.NEXT_PUBLIC_BEACON_CLIENT_ID!,
  defaultNetwork: "testnet",
});`;

const NEXT_HOOK = `"use client";

${VITE_HOOK}`;

const NEXT_PAGE = `"use client";

${VITE_APP.replace('"./hooks/useBeacon"', '"@/hooks/useBeacon"')}`;

const JS_BEACON = `import { BeaconAuth } from "@beaconmcu/auth";

export const beacon = new BeaconAuth({
  clientId: import.meta.env.VITE_BEACON_CLIENT_ID,
  defaultNetwork: "testnet",
});`;

const JS_MAIN = `import { beacon } from "./beacon";

const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = \`
  <button id="login">Log in</button>
  <button id="backup" hidden>Back up key</button>
  <button id="logout" hidden>Log out</button>
  <p id="address"></p>\`;

const $ = (id: string) => document.getElementById(id)!;

function show(address: string | null) {
  $("address").textContent = address ?? "";
  $("login").hidden = !!address;
  $("backup").hidden = !address;
  $("logout").hidden = !address;
}

$("login").onclick = async () => show((await beacon.login()).address);
$("backup").onclick = () => beacon.exportWallet();
$("logout").onclick = () => beacon.logout();
beacon.on("accountChanged", show);`;

function ClientId() {
  return (
    <Callout>
      Your Client ID is in the <Link to="/apps" className="font-medium text-brand-text hover:underline">dashboard</Link>: open your
      app and copy it. It is public, so it is safe in browser code.
    </Callout>
  );
}

function Next() {
  return (
    <Section id="next" title="Next">
      <ul className="list-disc space-y-1 pl-5 text-sm text-ink-soft">
        <li>
          <Link to="/docs/signing" className="text-brand-text hover:underline">
            Send XLM and sign
          </Link>
        </li>
        <li>
          <Link to="/docs/email" className="text-brand-text hover:underline">
            Add email, passkeys or wallets
          </Link>
        </li>
        <li>
          <Link to="/docs/domains" className="text-brand-text hover:underline">
            Add your live site before you launch
          </Link>{" "}
          (<C>localhost</C> works as is, on testnet)
        </li>
      </ul>
    </Section>
  );
}

export function ReactPage() {
  return (
    <DocPage title="React" description="Add Beacon to a React or Next.js app.">
      <Section id="installation" title="Installation">
        <Install pkg="@beaconmcu/auth" />
      </Section>

      <Section id="environment" title="Environment">
        <ClientId />
        <Tabs
          tabs={[
            { id: "vite", label: "Vite", content: <FileCode name=".env" code={VITE_ENV} note="Stores your Client ID." /> },
            { id: "next", label: "Next.js", content: <FileCode name=".env.local" code={NEXT_ENV} note="Stores your Client ID." /> },
          ]}
        />
      </Section>

      <Section id="code" title="Code">
        <Tabs
          tabs={[
            {
              id: "vite",
              label: "Vite",
              content: (
                <>
                  <FileCode name="src/lib/beacon.ts" code={VITE_BEACON} note="Creates the one Beacon connection your whole app uses." />
                  <FileCode
                    name="src/hooks/useBeacon.ts"
                    code={VITE_HOOK}
                    note="A hook that gives your components the address, login, logout and key backup."
                  />
                  <FileCode
                    name="src/App.tsx"
                    code={VITE_APP}
                    note="Shows a Log in button, then the address with Back up key and Log out once signed in."
                  />
                </>
              ),
            },
            {
              id: "next",
              label: "Next.js",
              content: (
                <>
                  <FileCode name="lib/beacon.ts" code={NEXT_BEACON} note="Creates the one Beacon connection your whole app uses." />
                  <FileCode
                    name="hooks/useBeacon.ts"
                    code={NEXT_HOOK}
                    note="The same hook, marked as a client component. It gives your components the address, login, logout and key backup."
                  />
                  <FileCode
                    name="app/page.tsx"
                    code={NEXT_PAGE}
                    note="The home page: a Log in button, then the address with Back up key and Log out once signed in."
                  />
                </>
              ),
            },
          ]}
        />
        <P>
          Run it and click <strong>Log in</strong>. Create one <C>BeaconAuth</C> for the whole app, as in <C>beacon.ts</C>.
        </P>
      </Section>

      <Next />
    </DocPage>
  );
}

export function JavaScriptPage() {
  return (
    <DocPage title="JavaScript" description="Use Beacon with plain JavaScript or TypeScript, with no framework.">
      <Section id="installation" title="Installation">
        <Install pkg="@beaconmcu/auth" />
      </Section>

      <Section id="environment" title="Environment">
        <ClientId />
        <FileCode name=".env" code={VITE_ENV} note="Stores your Client ID." />
      </Section>

      <Section id="code" title="Code">
        <FileCode name="src/beacon.ts" code={JS_BEACON} note="Creates the one Beacon connection your whole app uses." />
        <FileCode name="src/main.ts" code={JS_MAIN} note="Draws the buttons and shows the address once the user signs in." />
      </Section>

      <Next />
    </DocPage>
  );
}

const RN_INSTALL = `npx expo install @beaconmcu/auth react-native-webview expo-web-browser expo-linking`;

const RN_ENV = `EXPO_PUBLIC_BEACON_CLIENT_ID=bcn_app_xxxxxxxxxxxxxxxxxxxxxxxx`;

const RN_APP = `import { Button, Text, View } from "react-native";
import * as Linking from "expo-linking";
import { BeaconError, BeaconProvider, ErrorCode, useBeacon } from "@beaconmcu/auth/react-native";

export default function App() {
  return (
    <BeaconProvider
      clientId={process.env.EXPO_PUBLIC_BEACON_CLIENT_ID!}
      appId="com.acme.wallet"
      redirectUrl={Linking.createURL("beacon")}
      defaultNetwork="testnet"
    >
      <Home />
    </BeaconProvider>
  );
}

const quiet = (run: Promise<unknown>) =>
  run.catch((e) => {
    if (!(e instanceof BeaconError && e.code === ErrorCode.USER_REJECTED)) throw e;
  });

function Home() {
  const { address, login, logout, exportWallet } = useBeacon();

  if (!address) return <Button title="Log in" onPress={() => quiet(login())} />;

  return (
    <View>
      <Text>{address}</Text>
      <Button title="Back up key" onPress={() => quiet(exportWallet())} />
      <Button title="Log out" onPress={logout} />
    </View>
  );
}`;

export function ReactNativePage() {
  return (
    <DocPage title="React Native" description="Add Beacon to an iOS or Android app built with React Native or Expo.">
      <Section id="installation" title="Installation">
        <FileCode name="terminal" code={RN_INSTALL} />
        <P>
          Needs Expo SDK 53 or later (React Native 0.79+). It runs in a development build (<C>npx expo run:ios</C> or{" "}
          <C>npx expo run:android</C>).
        </P>
      </Section>

      <Section id="environment" title="Environment">
        <Callout>
          Use the <strong>same Client ID</strong> as your website. People who already have a wallet there get the same wallet in the app.
        </Callout>
        <FileCode name=".env" code={RN_ENV} note="Stores your Client ID." />
      </Section>

      <Section id="code" title="Code">
        <FileCode
          name="App.tsx"
          code={RN_APP}
          note="BeaconProvider goes at the root of the app. The wallet opens as a sheet over your screens."
        />
        <Table
          head={["Prop", "What it is"]}
          rows={[
            [<C key="1">clientId</C>, "Your app's Client ID from the dashboard."],
            [<C key="2">appId</C>, <>Your iOS bundle ID and Android package name, or <C>{"{ ios, android }"}</C> if they differ.</>],
            [<C key="3">redirectUrl</C>, "A link back into your app. Google sign-in opens in the phone's browser sheet and this link closes it."],
            [<C key="4">defaultNetwork</C>, <>"testnet" or "mainnet".</>],
          ]}
        />
        <P>
          <C>useBeacon()</C> has the same methods as the web SDK: <C>login</C>, <C>logout</C>, <C>exportWallet</C>, <C>sendPayment</C>,{" "}
          <C>signTransaction</C>, <C>signMessage</C>, <C>signAuthEntry</C> and <C>switchNetwork</C>. <C>address</C> and <C>network</C>{" "}
          update by themselves.
        </P>
      </Section>

      <Section id="go-live" title="Before you launch">
        <P>
          Add your app under <strong>Domains &gt; Mobile</strong> in the dashboard: the bundle ID with your Apple team ID, the
          package name with your signing certificate's SHA-256, and your app's URL scheme (the <C>scheme</C> in app.json). Until then
          the app works on <strong>testnet only</strong>, and Google and passkey sign-in only return to Expo Go (<C>exp://</C>).
        </P>
        <P>Browser extension wallets (Freighter and others) are not offered inside apps.</P>
      </Section>

      <Next />
    </DocPage>
  );
}
