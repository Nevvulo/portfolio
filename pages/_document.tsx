import type { AppPropsType, AppType } from "next/dist/shared/lib/utils";
import Document, { type DocumentContext, Head, Html, Main, NextScript } from "next/document";
import { ServerStyleSheet } from "styled-components";
import { GOOGLE_FONTS_URL, NOSCRIPT_REVEAL_STYLE, THEME_BOOT_SCRIPT } from "../lib/theme-boot";

export default class MyDocument extends Document {
  static override async getInitialProps(ctx: DocumentContext) {
    const sheet = new ServerStyleSheet();
    const originalRenderPage = ctx.renderPage;

    try {
      ctx.renderPage = () =>
        originalRenderPage({
          enhanceApp: (App: AppType) => (props: AppPropsType) =>
            sheet.collectStyles(<App {...props} />),
        });

      const initialProps = await Document.getInitialProps(ctx);
      return {
        ...initialProps,
        styles: (
          <>
            {initialProps.styles}
            {sheet.getStyleElement()}
          </>
        ),
      };
    } finally {
      sheet.seal();
    }
  }

  override render() {
    return (
      <Html lang="en">
        <Head>
          {/* Theme + reveal classes before first paint — must stay first */}
          {/* biome-ignore lint/security/noDangerouslySetInnerHtml: trusted static theme-boot script, must run inline before first paint */}
          <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
          {/* biome-ignore lint/security/noDangerouslySetInnerHtml: trusted static no-JS reveal stylesheet */}
          <noscript dangerouslySetInnerHTML={{ __html: NOSCRIPT_REVEAL_STYLE }} />
          {/* Google Fonts */}
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
          {/* Load fonts with display=swap - shows fallback immediately, swaps when ready */}
          <link href={GOOGLE_FONTS_URL} rel="stylesheet" />
          <link rel="icon" href="/favicon.ico" sizes="48x48" />
          <link rel="icon" href="/icon.svg" type="image/svg+xml" />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
          <meta httpEquiv="Content-Type" content="text/html; charset=utf-8" />
          <meta charSet="utf-8" />
          <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#140b17" />
          <meta name="theme-color" media="(prefers-color-scheme: light)" content="#fbf6f3" />
          <link rel="me" href="https://lounge.nev.so/@nevulo" />
          <link rel="me" href="https://github.com/Nevvulo" />
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
