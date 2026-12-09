const productionOrigin = "https://podcast-guest-graph.vercel.app";
const pageMetadata = {
  page_location: `${productionOrigin}/`,
  page_title: "Podcast Guest Graph",
  page_referrer: "",
};

type Gtag = (...args:
  | ["consent", "default", Record<string, string>]
  | ["set", typeof pageMetadata]
  | ["js", Date]
  | ["config", string, Record<string, unknown>]
  | ["event", "page_view", typeof pageMetadata & { send_to: string }]
) => void;

const state: {
  initialized: boolean;
  lastPathname: string | null;
  warned: boolean;
} = { initialized: false, lastPathname: null, warned: false };

export function trackPageView() {
  if (
    typeof window === "undefined" ||
    process.env.NODE_ENV !== "production" ||
    window.location.origin !== productionOrigin
  ) return;

  const measurementId = process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID;
  if (!measurementId) return;
  if (!/^G-[A-Z0-9]{10}$/.test(measurementId)) {
    if (!state.warned) {
      console.warn("GA4 is disabled: NEXT_PUBLIC_GA4_MEASUREMENT_ID has an invalid format.");
      state.warned = true;
    }
    return;
  }

  const disabled =
    window.location.pathname !== "/" ||
    window.navigator.doNotTrack === "1" ||
    ("doNotTrack" in window && window.doNotTrack === "1") ||
    ("globalPrivacyControl" in window.navigator && window.navigator.globalPrivacyControl === true);
  Reflect.set(window, `ga-disable-${measurementId}`, disabled);
  if (disabled) {
    state.lastPathname = null;
    return;
  }
  if (state.lastPathname === "/") return;

  const analyticsWindow = window as Window & {
    dataLayer?: IArguments[];
    gtag?: Gtag;
  };
  const dataLayer = analyticsWindow.dataLayer ??= [];
  const gtag: Gtag = analyticsWindow.gtag ??= function () {
    // eslint-disable-next-line prefer-rest-params -- Google's queue requires Arguments objects.
    dataLayer.push(arguments);
  };

  if (!state.initialized) {
    gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    // Override browser-derived defaults for automatic lifecycle events as well.
    gtag("set", pageMetadata);
    gtag("js", new Date());
    gtag("config", measurementId, {
      ...pageMetadata,
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      ignore_referrer: true,
    });
  }
  gtag("event", "page_view", { ...pageMetadata, send_to: measurementId });
  state.lastPathname = "/";

  if (state.initialized) return;
  state.initialized = true;
  // Load only after browser privacy checks and sanitized defaults are queued.
  const script = document.createElement("script");
  script.id = "ga4-script";
  script.async = true;
  script.referrerPolicy = "no-referrer";
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  script.onerror = () => {
    console.error("GA4 script failed to load; analytics is unavailable.");
  };
  document.head.appendChild(script);
}
