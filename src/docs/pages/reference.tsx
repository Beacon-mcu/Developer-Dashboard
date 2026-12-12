import { C, Callout, DocPage, Faq, FileCode, H3, P, Section, Table } from "../kit";

export function DomainsPage() {
  return (
    <DocPage title="Domains" description="Only sites you allow can open the wallet for your app.">
      <Section id="allowed" title="Allowed sites">
        <Table
          head={["Where your app runs", "What to do"]}
          rows={[
            [
              <>
                <C>http://localhost:3000</C>, <C>127.0.0.1</C> (any port)
              </>,
              "Nothing for testnet. For mainnet, add that exact address (for example http://localhost:3000) under Domains.",
            ],
            [
              <C key="a">https://myapp.com</C>,
              <>
                Add it under <strong>Domains</strong> on your app's page before you launch.
              </>,
            ],
          ]}
        />
        <P>
          Enter just the address, like <C>https://myapp.com</C>, with no path. Use https (http only works for localhost). You can add up to
          10. If users see "This site isn't authorized for this app", the address is missing from the list.
        </P>
      </Section>
      <Section id="mobile-apps" title="Mobile apps">
        <Table
          head={["Platform", "What to add"]}
          rows={[
            ["iOS", <>The bundle ID (like <C>com.acme.wallet</C>) and your 10-character Apple team ID.</>],
            ["Android", <>The package name and the SHA-256 fingerprint of each signing certificate (debug, release, Play signing).</>],
            ["URL scheme", <>The <C>scheme</C> from your app.json, like <C>myapp</C>, so Google and passkey sign-in return to your app.</>],
          ]}
        />
        <P>
          Add them under <strong>Domains &gt; Mobile</strong>, up to 10 of each. This links your app to the wallet so passkeys work, and
          allows mainnet. An app that isn't listed works on testnet only, which is fine for development. Expo Go (<C>exp://</C>) can
          always sign in for testing; any other scheme, including your development build's, must be listed.
        </P>
      </Section>
    </DocPage>
  );
}

export function ReferencePage() {
  return (
    <DocPage title="API reference" description="Options, methods, events and errors of @beaconmcu/auth.">
      <Section id="options" title="Options">
        <Table
          head={["Option", "Default", "What it does"]}
          rows={[
            [<C key="1">clientId</C>, "required", "Your app's Client ID from the dashboard."],
            [<C key="2">defaultNetwork</C>, "the dashboard's network", <>"testnet" or "mainnet", used on login.</>],
            [<C key="3">supportedNetworks</C>, "just the default", <>Networks <C>switchNetwork</C> may use.</>],
            [<C key="4">showWalletUI</C>, "true", "false signs single plain XLM payments without a prompt, on testnet only."],
            [<C key="5">walletUrl</C>, "built in", "Only to test a different wallet. Must be https (http only for localhost)."],
          ]}
        />
      </Section>

      <Section id="methods" title="Methods">
        <Table
          head={["Method", "Returns"]}
          rows={[
            [<C key="1">login()</C>, <><C>{"{ address, network, provider }"}</C>. Opens the wallet and signs the user in. <C>network</C> is the one the wallet is on. <C>provider</C> is <C>"beacon"</C> or <C>"external"</C>. The address is not proof of who someone is: see Verify an address.</>],
            [<C key="2">logout()</C>, "Signs the user out."],
            [<C key="3">switchNetwork(network)</C>, "Switches to another supported network."],
            [<C key="4">sendPayment({"{ to, amount, memo? }"})</C>, <><C>{"{ hash }"}</C>. Builds, signs and submits an XLM payment.</>],
            [<C key="5">signMessage(message)</C>, <C>{"{ signedMessage, signerAddress }"}</C>],
            [<C key="6">signTransaction(xdr)</C>, <C>{"{ signedTxXdr, signerAddress }"}</C>],
            [<C key="7">signAuthEntry(preimage)</C>, <C>{"{ signedAuthEntry, signerAddress }"}</C>],
            [<C key="8">exportWallet()</C>, <><C>{"{ revealed: true }"}</C>. Shows the user their secret key.</>],
            [<><C>getAddress()</C> <C>getNetwork()</C></>, "The current address (or null) and network."],
            [<C key="9">getWalletInterface()</C>, "The SEP-43 wallet shape."],
            [<C key="10">on(event, callback)</C>, "Subscribes. Returns a function that unsubscribes."],
            [<C key="11">destroy()</C>, "Removes the wallet from the page."],
          ]}
        />
      </Section>

      <Section id="events" title="Events">
        <Table
          head={["Event", "When", "Value"]}
          rows={[
            [<C key="1">connect</C>, "The user signed in, or was signed back in after a refresh.", <C key="a">{"{ address, network }"}</C>],
            [<C key="2">disconnect</C>, "The user signed out.", "none"],
            [<C key="3">accountChanged</C>, "The address changed, or the user signed out.", <><C>string</C> or <C>null</C></>],
            [<C key="4">networkChanged</C>, "The active network changed.", <C key="b">"testnet" | "mainnet"</C>],
            [<C key="5">error</C>, "Something failed in the wallet or the SDK, including errors the wallet recovered from on its own. The user cancelling is not included.", <C key="c">{"{ from, source, message, code?, method?, time }"}</C>],
          ]}
        />
        <H3>Error logs</H3>
        <P>
          The wallet does not show technical errors to your users. Send them to your own logs or error tracker instead. Needs{" "}
          <C>@beaconmcu/auth</C> 0.1.17 or newer.
        </P>
        <FileCode
          name="errors.ts"
          code={`beacon.on("error", (error) => {
  // from: "wallet" or "sdk"   source: "login", "email", "session", "request", ...
  console.warn("[beacon]", error.from, error.source, error.code ?? "", error.message);
  // or: Sentry.captureMessage(\`Beacon \${error.source}: \${error.message}\`, { extra: error });
});`}
        />
      </Section>

      <Section id="errors" title="Errors">
        <P>
          Errors are <C>BeaconError</C> objects with a numeric <C>code</C>, following the Stellar wallet standard. Compare it with{" "}
          <C>ErrorCode</C> (<C>@beaconmcu/auth</C> 0.2.6 or newer) instead of writing the numbers yourself.
        </P>
        <FileCode
          name="example.ts"
          code={`import { BeaconError, ErrorCode } from "@beaconmcu/auth"; // React Native: "@beaconmcu/auth/react-native"

try {
  await beacon.exportWallet();
} catch (e) {
  if (e instanceof BeaconError && e.code === ErrorCode.USER_REJECTED) return; // the user closed it
  if (e instanceof BeaconError && e.code === ErrorCode.UNSUPPORTED) return; // an external wallet
  throw e;
}`}
        />
        <Table
          head={["ErrorCode", "Code", "Meaning"]}
          rows={[
            [<C key="1">INTERNAL</C>, "-1", "Internal wallet error."],
            [<C key="2">EXTERNAL</C>, "-2", "An outside service (the network) failed."],
            [<C key="3">INVALID_REQUEST</C>, "-3", "Invalid request: bad parameters, malformed transaction, or wrong network."],
            [<C key="4">USER_REJECTED</C>, "-4", "The user rejected the request. Do not retry automatically."],
            [<C key="5">NOT_CONNECTED</C>, "-5", "Not connected. Call login() first."],
            [<C key="6">UNSUPPORTED</C>, "-6", "Not possible here, for example a network you did not list, or backing up an external wallet."],
            [<C key="7">BUSY</C>, "-7", "Another request is already waiting for the user."],
            [<C key="8">UNKNOWN_OUTCOME</C>, "-8", "A payment was sent but the result is not known. Look up error.hash before sending it again."],
            [<C key="9">TIMEOUT</C>, "-9", "The wallet did not answer in time. The request was cancelled."],
          ]}
        />
      </Section>
    </DocPage>
  );
}

export function SecurityPage() {
  return (
    <DocPage title="Security" description="How Beacon keeps keys and sessions safe.">
      <Section id="keys" title="Keys">
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-soft">
          <li>
            <strong>Your app never sees the private key.</strong> The Beacon package contains no keys, and the wallet runs on its own
            domain.
          </li>
          <li>
            <strong>One wallet per person per app.</strong> An app can only reach the wallet made for it, never one from another app.
          </li>
          <li>
            <strong>Every key is split into three shares (Shamir 2-of-3).</strong> A device share, a server share and a recovery
            share. Any two rebuild the key; one share alone reveals nothing about it. The full key is never stored anywhere.
          </li>
          <li>
            <strong>Older wallets move to shares automatically.</strong> A wallet made before shares is split the next time its user
            signs in. The address does not change.
          </li>
        </ul>
        <Table
          head={["", "Free and Starter", "Pro and Scale"]}
          rows={[
            ["Where the key is rebuilt", "In the wallet window, in memory, for the session", "Inside an AWS Nitro Enclave to sign. In the wallet window only when the user backs up their key. Never on Beacon's servers"],
            ["Device share", "In the user's browser, locked with a key the browser cannot export", "In the user's browser, sent to the enclave only to sign"],
            ["Server share", "Encrypted with AWS KMS", "Encrypted with a KMS key that only the enclave can use"],
            ["Recovery share", "Locked with the user's passkey. Beacon cannot open it", "Held for the enclave, encrypted with KMS"],
            ["Who can rebuild the key", "Only the user: their browser or their passkey is always needed", "The user, or Beacon's enclave (this is what makes recovery automatic)"],
          ]}
        />
        <Callout>
          Beacon has not had an independent security audit yet. On Pro and Scale, Beacon's enclave can sign without the user's
          device, so do not describe those wallets as non-custodial to your users.
        </Callout>
      </Section>

      <Section id="recovery" title="New device and recovery">
        <Table
          head={["", "Free and Starter", "Pro and Scale"]}
          rows={[
            ["First sign-in", "The wallet is created, then the user adds a passkey to protect it. This step is required.", "Nothing extra to do."],
            ["Same browser again", "No prompt.", "No prompt."],
            ["New browser or device", "The user taps their passkey. Their wallet opens with the same address.", "Automatic. The user just signs in."],
            ["Wallets in other apps", "The same passkey protects them: one tap, no new passkey.", "Automatic."],
            ["Lost every passkey and browser", "The wallet cannot be recovered, unless the user backed up their key.", "Automatic. The user just signs in."],
          ]}
        />
        <P>
          The passkey must support the PRF extension: iCloud Keychain, Google Password Manager and most passkey managers in an
          up-to-date browser do. If an app moves from Starter to Pro, each wallet moves into the enclave at its user's next sign-in,
          at the same address. Moving back down leaves wallets in the enclave.
        </P>
      </Section>

      <Section id="sites" title="Sites and sessions">
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-soft">
          <li>
            <strong>Your site and the wallet talk only through messages</strong>, and both sides check who sent them.
          </li>
          <li>
            <strong>Only your allowed domains can open the wallet</strong> for your app, plus localhost for development (testnet only, unless you list it).
          </li>
          <li>
            <strong>The sign-in session</strong> (one hour, two hours for email) is kept in the wallet's own tab storage so a refresh
            keeps the user signed in. It is cleared on logout.
          </li>
          <li>
            <strong>Nothing risky is signed silently.</strong> Even with the prompt off, mainnet, messages, contract calls and account changes always ask.
          </li>
        </ul>
      </Section>

      <Section id="more" title="Good to know">
        <H3>Backing up</H3>
        <P>
          On Free and Starter, show a "Back up key" button. A key shown inside the Beacon window is never sent to your app. Pro and
          Scale keys stay in the enclave and cannot be shown.
        </P>
      </Section>
    </DocPage>
  );
}

export function FaqPage() {
  return (
    <DocPage title="FAQ">
      <div className="space-y-4">
        <Faq q="Users see “This site isn't authorized for this app”.">
          The site's address is not in your app's Domains list. Add it in the dashboard. Localhost works on testnet without adding it; list it only to use mainnet from your own machine.
        </Faq>
        <Faq q="Do I have to set up Google credentials?">No. Beacon runs the Google sign-in for every app. You only need a Client ID.</Faq>
        <Faq q="Is the wallet address the same across apps?">
          No. A person signs in once, but each app gets a separate wallet with its own address and key.
        </Faq>
        <Faq q="Why does the balance show 0 or “not activated”?">
          A Stellar account must receive at least 1 XLM before it exists. Fund it with Friendbot on testnet.
        </Faq>
        <Faq q="Does a page refresh log the user out?">
          No. The wallet keeps the session (one hour, two hours for email) for that browser tab. After that, or after logout, they sign
          in again.
        </Faq>
      </div>
    </DocPage>
  );
}
