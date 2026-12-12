import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import { MobileAppShell } from "@/components/MobileAppShell";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no" },
      { name: "theme-color", content: "#FF9E44" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: "Hello App" },
      { title: "Hello App — India's Social & Messaging Community" },
      {
        name: "description",
        content: "Share photos, Hindi, English, Bhojpuri status, shayari, and 1-on-1 messages on Hello App.",
      },
      { property: "og:title", content: "Hello App" },
      {
        property: "og:description",
        content: "India's vibrant social community for shayari, photos, and direct chat.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Google+Sans:wght@500&family=Noto+Sans+Devanagari:wght@400;600;700&family=Noto+Sans:wght@400;500;600;700&family=Outfit:wght@600;700;800&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "icon", type: "image/png", sizes: "64x64", href: "/favicon.png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

// Removes third-party hosting badges (Netlify, Vercel, Render, Railway, Heroku, ...)
// and any fixed bottom-corner overlay/iframe so nothing covers the bottom navigation.
// Runs before first paint and keeps watching for late-injected elements.
const BADGE_SWEEP = `
(function () {
  var SELECTORS = [
    '#netlify-identity-widget',
    '.netlify-identity-widget',
    '[data-netlify-identity-widget]',
    '#netlify-badge',
    '.netlify-badge',
    'vercel-anonymous-user',
    '#vercel-badge',
    '[data-vercel-badge]',
    '.vercel-insights',
    '#render-badge',
    '.render-badge',
    '.railway-badge',
    '[data-railway-badge]',
    '#heroku-badge',
    '.heroku-badge',
    '[data-powered-by]',
    '[class*="powered-by"]',
    '[id*="powered-by"]',
    'iframe[src*="netlify"]',
    'iframe[src*="vercel"]',
    'iframe[src*="render.com"]',
    'iframe[src*="railway"]',
    'iframe[src*="heroku"]'
  ].join(',');

  var PROTECTED = 'nav[aria-label="Main navigation"], [data-hello-chrome]';

  function hide(el) {
    if (!el || el.nodeType !== 1 || el.__helloBadgeHidden) return;
    el.__helloBadgeHidden = true;
    el.style.setProperty('display', 'none', 'important');
    el.style.setProperty('visibility', 'hidden', 'important');
    el.style.setProperty('opacity', '0', 'important');
    el.style.setProperty('pointer-events', 'none', 'important');
  }

  function protectedNode(el) {
    return !!(el.closest && el.closest(PROTECTED));
  }

  function fixedAncestor(el) {
    var node = el;
    while (node && node.nodeType === 1) {
      var cs = window.getComputedStyle(node);
      if (cs.position === 'fixed' || cs.position === 'sticky') return node;
      node = node.parentElement;
    }
    return null;
  }

  function inBottomCorner(el) {
    var r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    var nearBottom = window.innerHeight - r.bottom < 140;
    var nearRight = window.innerWidth - r.right < 140;
    var nearLeft = r.left < 140;
    var small = r.width < 360 && r.height < 200;
    return nearBottom && (nearRight || nearLeft) && small;
  }

  function sweep() {
    var i, el, host, src;

    var matched = document.querySelectorAll(SELECTORS);
    for (i = 0; i < matched.length; i++) {
      if (!protectedNode(matched[i])) hide(matched[i]);
    }

    var frames = document.querySelectorAll('iframe, object, embed');
    for (i = 0; i < frames.length; i++) {
      el = frames[i];
      if (protectedNode(el)) continue;
      src = (el.getAttribute('src') || el.getAttribute('data') || '').toLowerCase();
      if (src.indexOf('lovable') !== -1) continue;
      host = fixedAncestor(el);
      if (host && inBottomCorner(host)) hide(host);
      else if (inBottomCorner(el)) hide(el);
    }

    if (document.evaluate) {
      var found = document.evaluate(
        '//*[contains(translate(text(), "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz"), "powered by")]',
        document.body,
        null,
        XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
        null
      );
      for (i = 0; i < found.snapshotLength; i++) {
        el = found.snapshotItem(i);
        if (!el || protectedNode(el)) continue;
        host = fixedAncestor(el) || el;
        if (host !== el || inBottomCorner(host)) hide(host);
      }
    }
  }

  var queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    window.setTimeout(function () {
      queued = false;
      try { sweep(); } catch (e) {}
    }, 120);
  }

  function start() {
    try { sweep(); } catch (e) {}
    new MutationObserver(schedule).observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'src']
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: BADGE_SWEEP }} />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") {
        queryClient.invalidateQueries();
      } else {
        queryClient.setQueryData(["auth-user"], null);
      }
    });
    return () => subscription.unsubscribe();
  }, [queryClient, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <MobileAppShell>
        <Outlet />
      </MobileAppShell>
      <Toaster position="top-center" richColors />
    </QueryClientProvider>
  );
}
