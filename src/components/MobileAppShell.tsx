import { useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Compass, Home, MessageCircle, Plus, User } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { HelloLogo } from "./HelloLogo";
import { MediaImage } from "./MediaImage";
import { CreatePostDrawer } from "./CreatePostDrawer";

export function MobileAppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, profile } = useAuth();
  const [createOpen, setCreateOpen] = useState(false);

  const hideChrome = pathname === "/auth" || pathname === "/reset-password";
  if (hideChrome) {
    return (
      <div className="min-h-screen bg-background flex justify-center">
        <div className="w-full max-w-[430px] min-h-screen bg-background">{children}</div>
      </div>
    );
  }

  const navItemClass = (active: boolean) =>
    `flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition-colors ${
      active ? "text-primary" : "text-muted-foreground"
    }`;

  return (
    <div className="min-h-screen bg-muted/40 flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-background flex flex-col relative shadow-sm">
        <header className="sticky top-0 z-30 flex items-center justify-between bg-card/95 backdrop-blur-md border-b border-border px-4 h-14">
          <Link to="/" aria-label="Hello App Home">
            <HelloLogo size="sm" />
          </Link>
          {user ? (
            <Link to="/profile" className="flex items-center gap-2">
              <MediaImage
                src={profile?.avatar_url ?? null}
                alt={profile?.display_name ?? "My profile"}
                fallbackText={profile?.display_name ?? user.email ?? "U"}
                className="h-8 w-8 rounded-full object-cover ring-2 ring-primary/30"
              />
            </Link>
          ) : (
            <Link
              to="/auth"
              className="rounded-full bg-hello-gradient px-3.5 py-1.5 font-display text-xs font-bold text-primary-foreground shadow-fab"
            >
              Sign In
            </Link>
          )}
        </header>

        <main className="flex-1 pb-20">{children}</main>

        <nav
          aria-label="Main navigation"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 z-40 w-full max-w-[430px] bg-card/95 backdrop-blur-md border-t border-border px-2 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5 items-center h-16">
            <Link to="/" className={navItemClass(pathname === "/")}>
              <Home className="h-5 w-5" />
              <span>Home</span>
            </Link>

            <Link to="/explore" className={navItemClass(pathname === "/explore")}>
              <Compass className="h-5 w-5" />
              <span>Explore</span>
            </Link>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                aria-label="Create post"
                className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-hello-gradient text-primary-foreground shadow-fab ring-4 ring-card transition-transform active:scale-95"
              >
                <Plus className="h-7 w-7 stroke-[2.75]" />
              </button>
            </div>

            <Link
              to="/messages"
              search={{ to: undefined }}
              className={navItemClass(pathname === "/messages")}
            >
              <MessageCircle className="h-5 w-5" />
              <span>Messages</span>
            </Link>

            <Link to="/profile" className={navItemClass(pathname === "/profile")}>
              <User className="h-5 w-5" />
              <span>Profile</span>
            </Link>
          </div>
        </nav>

        <CreatePostDrawer open={createOpen} onOpenChange={setCreateOpen} />
      </div>
    </div>
  );
}