import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Synthetic fixture only; never used in application configuration or a request.
const measurementId = "G-TESTONLY00";
const origin = "https://podcast-guest-graph.vercel.app";

const setupBrowser = (url = `${origin}/`) => {
  const script = {
    id: "",
    src: "",
    async: false,
    referrerPolicy: "",
    onerror: undefined as (() => void) | undefined,
  };
  const browser = {
    location: new URL(url),
    navigator: {
      doNotTrack: null as string | null,
      globalPrivacyControl: false,
    },
    doNotTrack: undefined as string | undefined,
    dataLayer: undefined as unknown[] | undefined,
  };
  const append = vi.fn();
  vi.stubGlobal("window", browser);
  vi.stubGlobal("document", {
    title: "Private search: someone@example.test",
    referrer: "https://private.example/account?token=secret#identity",
    createElement: vi.fn(() => script),
    head: { appendChild: append },
  });
  return { browser, script, append };
};

const commands = (dataLayer: unknown[] | undefined) =>
  (dataLayer ?? []).map((command) => Array.from(command as IArguments));

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_GA4_MEASUREMENT_ID", measurementId);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("GA4 privacy and production gates", () => {
  it("does not initialize tracking when configuration is absent", async () => {
    vi.stubEnv("NEXT_PUBLIC_GA4_MEASUREMENT_ID", "");
    const { browser, append } = setupBrowser();
    const { trackPageView } = await import("@/lib/analytics");

    trackPageView();

    expect(append).not.toHaveBeenCalled();
    expect(browser.dataLayer).toBeUndefined();
  });

  it("rejects malformed configuration without loading a script", async () => {
    vi.stubEnv("NEXT_PUBLIC_GA4_MEASUREMENT_ID", 'invalid"><script>');
    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { browser, append } = setupBrowser();
    const { trackPageView } = await import("@/lib/analytics");

    trackPageView();

    expect(append).not.toHaveBeenCalled();
    expect(browser.dataLayer).toBeUndefined();
    expect(warning).toHaveBeenCalledWith(
      "GA4 is disabled: NEXT_PUBLIC_GA4_MEASUREMENT_ID has an invalid format.",
    );
  });

  it.each([
    ["development", `${origin}/`],
    ["production", "http://localhost:3000/"],
    ["production", "https://podcast-guest-graph-preview.vercel.app/"],
    ["production", "https://podcast-guest-graph.vercel.app.attacker.test/"],
    ["production", "http://podcast-guest-graph.vercel.app/"],
    ["production", "https://podcast-guest-graph.vercel.app:444/"],
  ])("stays disabled in %s at %s", async (environment, url) => {
    vi.stubEnv("NODE_ENV", environment);
    const { browser, append } = setupBrowser(url);
    const { trackPageView } = await import("@/lib/analytics");

    trackPageView();

    expect(append).not.toHaveBeenCalled();
    expect(browser.dataLayer).toBeUndefined();
  });

  it.each(["navigator", "window", "gpc"])("honors the %s privacy opt-out", async (signal) => {
    const { browser, append } = setupBrowser();
    if (signal === "navigator") browser.navigator.doNotTrack = "1";
    if (signal === "window") browser.doNotTrack = "1";
    if (signal === "gpc") browser.navigator.globalPrivacyControl = true;
    const { trackPageView } = await import("@/lib/analytics");

    trackPageView();

    expect(append).not.toHaveBeenCalled();
    expect(browser.dataLayer).toBeUndefined();
  });

  it.each(["/people/someone@example.test", "/search/private-text", "/account", "/api/graph", "/unknown"])(
    "does not load tracking on unreviewed route %s",
    async (pathname) => {
      const { browser, append } = setupBrowser(`${origin}${pathname}?token=secret#identity`);
      const { trackPageView } = await import("@/lib/analytics");

      trackPageView();

      expect(append).not.toHaveBeenCalled();
      expect(browser.dataLayer).toBeUndefined();
    },
  );
});

describe("GA4 initialization and page views", () => {
  it("queues sanitized defaults before loading and emits one explicit initial view", async () => {
    const { browser, script, append } = setupBrowser(
      `${origin}/?q=someone@example.test&utm_campaign=private#token=secret`,
    );
    const { trackPageView } = await import("@/lib/analytics");

    append.mockImplementation(() => {
      expect(commands(browser.dataLayer).map(([command]) => command)).toEqual([
        "consent", "set", "js", "config", "event",
      ]);
    });
    trackPageView();

    const metadata = {
      page_location: `${origin}/`,
      page_title: "Podcast Guest Graph",
      page_referrer: "",
    };
    expect(commands(browser.dataLayer)).toEqual([
      ["consent", "default", {
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      }],
      ["set", metadata],
      ["js", expect.any(Date)],
      ["config", measurementId, {
        ...metadata,
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        ignore_referrer: true,
      }],
      ["event", "page_view", { ...metadata, send_to: measurementId }],
    ]);
    expect(script.src).toBe(`https://www.googletagmanager.com/gtag/js?id=${measurementId}`);
    expect(script.async).toBe(true);
    expect(script.referrerPolicy).toBe("no-referrer");
    expect(append).toHaveBeenCalledOnce();
    expect(JSON.stringify(commands(browser.dataLayer))).not.toMatch(
      /someone|private|secret|token|utm_|identity/,
    );
  });

  it("deduplicates repeated effects and query/hash changes, but counts a return to the homepage", async () => {
    const { browser, append } = setupBrowser();
    const { trackPageView } = await import("@/lib/analytics");

    trackPageView();
    trackPageView();
    browser.location = new URL(`${origin}/?q=private#secret`);
    trackPageView();
    browser.location = new URL(`${origin}/account/private`);
    trackPageView();
    expect(Reflect.get(browser, `ga-disable-${measurementId}`)).toBe(true);
    browser.location = new URL(`${origin}/`);
    trackPageView();
    trackPageView();

    expect(append).toHaveBeenCalledOnce();
    expect(commands(browser.dataLayer).filter(([command]) => command === "config")).toHaveLength(1);
    expect(commands(browser.dataLayer).filter(([command]) => command === "event")).toHaveLength(2);
    expect(Reflect.get(browser, `ga-disable-${measurementId}`)).toBe(false);
    expect(JSON.stringify(commands(browser.dataLayer))).not.toContain("private");
  });

  it("stops further collection when an opt-out is observed after initialization", async () => {
    const { browser } = setupBrowser();
    const { trackPageView } = await import("@/lib/analytics");
    trackPageView();
    const initialCommands = commands(browser.dataLayer);

    browser.navigator.globalPrivacyControl = true;
    trackPageView();

    expect(Reflect.get(browser, `ga-disable-${measurementId}`)).toBe(true);
    expect(commands(browser.dataLayer)).toEqual(initialCommands);
  });

  it("reports a blocked or failed script without a fallback request", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { script, append } = setupBrowser();
    const { trackPageView } = await import("@/lib/analytics");

    trackPageView();
    script.onerror?.();

    expect(error).toHaveBeenCalledWith("GA4 script failed to load; analytics is unavailable.");
    expect(append).toHaveBeenCalledOnce();
  });
});
