import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileView } from "@/components/ProfileView";
import type { ProfileDetail, ProfileRow } from "@/lib/hello-api";

const mocks = vi.hoisted(() => ({
  share: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  toggleFollowUser: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
}));
vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ user: { id: "11111111-1111-4111-8111-111111111111" } }),
}));
vi.mock("@/lib/hello-api", () => ({
  respondFollowRequest: vi.fn(),
  toggleFollowUser: mocks.toggleFollowUser,
  togglePostLike: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: mocks.error } }));
vi.mock("@/components/MediaImage", () => ({
  MediaImage: ({ alt }: { alt: string }) => <span>{alt}</span>,
}));
vi.mock("@/components/EditProfileDrawer", () => ({ EditProfileDrawer: () => null }));
vi.mock("@/components/CommentDrawer", () => ({ CommentDrawer: () => null }));
vi.mock("@/components/AccountSafetySettings", () => ({ AccountSafetySettings: () => null }));
vi.mock("@/components/FollowListDrawer", () => ({ FollowListDrawer: () => null }));
vi.mock("@/components/ReportUserButton", () => ({ ReportUserDialog: () => null }));
vi.mock("@/components/BlockUserButton", () => ({ BlockUserDialog: () => null }));
vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: { children: ReactNode }) => <>{children}</>,
  DropdownMenuTrigger: ({ children }: { children: ReactNode }) => <>{children}</>,
  DropdownMenuContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DropdownMenuItem: ({
    children,
    disabled,
    onSelect,
  }: {
    children: ReactNode;
    disabled?: boolean;
    onSelect?: () => void;
  }) => (
    <button disabled={disabled} onClick={onSelect}>
      {children}
    </button>
  ),
}));

const profile: ProfileRow = {
  avatar_url: null,
  bio: "Hello from the test profile",
  cover_url: null,
  created_at: "2026-01-01T00:00:00Z",
  display_name: "Test User",
  followers_base_count: 0,
  following_base_count: 0,
  id: "11111111-1111-4111-8111-111111111111",
  is_private: false,
  is_sample: false,
  updated_at: "2026-01-01T00:00:00Z",
  user_id: "11111111-1111-4111-8111-111111111111",
  username: "test_user",
};

function detail(followStatus: ProfileDetail["followStatus"] = "none"): ProfileDetail {
  return {
    profile,
    followersCount: 0,
    followingCount: 0,
    followStatus,
    canViewPosts: true,
    posts: [],
    pendingRequests: [],
  };
}

function renderProfile(isOwnProfile: boolean, followStatus?: ProfileDetail["followStatus"]) {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <ProfileView detail={detail(followStatus)} isOwnProfile={isOwnProfile} />
    </QueryClientProvider>,
  );
}

describe("Profile actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.share.mockResolvedValue(undefined);
    mocks.toggleFollowUser.mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { configurable: true, value: mocks.share });
  });

  it("shares the signed-in user's own profile from beside Edit Profile", async () => {
    renderProfile(true);

    fireEvent.click(screen.getByRole("button", { name: "Share Profile" }));

    await waitFor(() => expect(mocks.share).toHaveBeenCalledOnce());
    expect(mocks.share).toHaveBeenCalledWith({
      title: "Test User on Hello App",
      text: "Check out Test User's profile on Hello App",
      url: `${window.location.origin}/u/test_user`,
    });
    expect(mocks.success).toHaveBeenCalledWith("Profile shared!");
  });

  it("shows Unfollow only for an accepted follow and unfollows that profile", async () => {
    renderProfile(false, "accepted");

    fireEvent.click(screen.getByRole("button", { name: "Unfollow" }));

    await waitFor(() =>
      expect(mocks.toggleFollowUser).toHaveBeenCalledWith(
        "11111111-1111-4111-8111-111111111111",
        profile.id,
        "accepted",
      ),
    );
  });

  it("omits Unfollow while a follow request is only pending", () => {
    renderProfile(false, "pending");

    expect(screen.queryByRole("button", { name: "Unfollow" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Report User" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Block User" })).toBeInTheDocument();
  });
});
