import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Globe, Lock } from "lucide-react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { updateMyProfile, type ProfileRow } from "@/lib/hello-api";
import { uploadImageToMedia } from "@/lib/storage";
import { MediaImage } from "./MediaImage";

interface EditProfileDrawerProps {
  profile: ProfileRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditProfileDrawer({ profile, open, onOpenChange }: EditProfileDrawerProps) {
  const queryClient = useQueryClient();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState(profile.display_name);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [isPrivate, setIsPrivate] = useState(profile.is_private);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  const pickFile = (kind: "avatar" | "cover") => (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    if (kind === "avatar") {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
      setAvatarFile(file);
      setAvatarPreview(url);
    } else {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
      setCoverFile(file);
      setCoverPreview(url);
    }
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const cleanName = displayName.trim();
      const cleanUsername = username
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "");
      if (!cleanName) throw new Error("Display name is required.");
      if (cleanUsername.length < 3) throw new Error("Username must be at least 3 characters.");

      let nextAvatar = profile.avatar_url;
      let nextCover = profile.cover_url;
      if (avatarFile) nextAvatar = await uploadImageToMedia(profile.id, "avatars", avatarFile);
      if (coverFile) nextCover = await uploadImageToMedia(profile.id, "covers", coverFile);

      await updateMyProfile(profile.id, {
        display_name: cleanName,
        username: cleanUsername,
        bio: bio.trim(),
        avatar_url: nextAvatar,
        cover_url: nextCover,
        is_private: isPrivate,
      });
    },
    onSuccess: () => {
      toast.success("Profile updated!");
      queryClient.invalidateQueries({ queryKey: ["my-profile"] });
      queryClient.invalidateQueries({ queryKey: ["profile-detail"] });
      queryClient.invalidateQueries({ queryKey: ["feed-posts"] });
      onOpenChange(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="mx-auto max-w-[430px] max-h-[92vh] flex flex-col">
        <DrawerHeader className="border-b border-border pb-3">
          <DrawerTitle className="font-display text-lg">Edit Profile &amp; Privacy</DrawerTitle>
        </DrawerHeader>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-4 space-y-4">
          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            onChange={pickFile("cover")}
            className="hidden"
          />
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={pickFile("avatar")}
            className="hidden"
          />

          <div className="relative pb-10">
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              className="relative w-full h-32 rounded-2xl overflow-hidden bg-brand-soft block group"
            >
              {coverPreview ? (
                <img
                  src={coverPreview}
                  alt="Cover preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <MediaImage
                  src={profile.cover_url}
                  alt="Cover photo"
                  className="w-full h-full object-cover"
                />
              )}
              <span className="absolute inset-0 flex items-center justify-center gap-1.5 bg-foreground/35 text-xs font-bold text-background">
                <Camera className="h-4 w-4" /> Change Cover Photo
              </span>
            </button>

            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="absolute left-4 bottom-0 h-20 w-20 rounded-full ring-4 ring-card overflow-hidden bg-brand-soft"
              aria-label="Change Profile Picture"
            >
              {avatarPreview ? (
                <img src={avatarPreview} alt="DP preview" className="w-full h-full object-cover" />
              ) : (
                <MediaImage
                  src={profile.avatar_url}
                  alt={profile.display_name}
                  fallbackText={profile.display_name}
                  className="w-full h-full object-cover"
                />
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-foreground/35 text-background">
                <Camera className="h-5 w-5" />
              </span>
            </button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-name">Display Name</Label>
            <Input
              id="edit-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={50}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-username">Username</Label>
            <Input
              id="edit-username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={30}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-bio">Bio</Label>
            <Textarea
              id="edit-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              maxLength={180}
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/40 p-3.5">
            <div className="flex items-start gap-2.5">
              {isPrivate ? (
                <Lock className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              ) : (
                <Globe className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              )}
              <div>
                <p className="font-display text-sm font-bold text-foreground">
                  {isPrivate ? "Private Account" : "Public Account"}
                </p>
                <p className="text-xs text-muted-foreground">
                  When your account is private, only people you approve can see your posts,
                  followers, and following lists.
                </p>
              </div>
            </div>
            <Switch
              checked={isPrivate}
              onCheckedChange={setIsPrivate}
              aria-label="Toggle private account"
            />
          </div>

          <Button
            type="submit"
            disabled={mutation.isPending}
            className="w-full h-11 rounded-full bg-hello-gradient font-display font-bold text-primary-foreground shadow-fab"
          >
            {mutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
