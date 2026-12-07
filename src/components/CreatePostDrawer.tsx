import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Palette, Type, X } from "lucide-react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/lib/auth";
import { createPost } from "@/lib/hello-api";
import { POST_CATEGORIES, STATUS_THEMES, type PostCategory } from "@/lib/sample-assets";
import { uploadImageToMedia } from "@/lib/storage";

interface CreatePostDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type PostMode = "photo" | "status" | "text";

export function CreatePostDrawer({ open, onOpenChange }: CreatePostDrawerProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<PostMode>("status");
  const [category, setCategory] = useState<PostCategory>("Hindi");
  const [content, setContent] = useState("");
  const [bgStyle, setBgStyle] = useState<string>("sunset-orange");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const resetForm = () => {
    setContent("");
    setPhotoFile(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(null);
  };

  const handlePickPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const mutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in to post.");
      if (mode === "photo" && !photoFile) throw new Error("Choose a photo from your gallery.");
      if (mode !== "photo" && !content.trim()) throw new Error("Write something to share.");

      let imageUrl: string | null = null;
      if (mode === "photo" && photoFile) {
        imageUrl = await uploadImageToMedia(user.id, "posts", photoFile);
      }
      await createPost({
        authorId: user.id,
        postType: mode,
        category,
        content,
        imageUrl,
        bgStyle: mode === "status" ? bgStyle : null,
      });
    },
    onSuccess: () => {
      toast.success("Posted to Hello App!");
      resetForm();
      onOpenChange(false);
      queryClient.invalidateQueries({ queryKey: ["feed-posts"] });
      queryClient.invalidateQueries({ queryKey: ["explore"] });
      queryClient.invalidateQueries({ queryKey: ["profile-detail"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const activeTheme = STATUS_THEMES.find((t) => t.id === bgStyle) ?? STATUS_THEMES[0]!;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="mx-auto max-w-[430px] max-h-[90vh] flex flex-col">
        <DrawerHeader className="border-b border-border pb-3">
          <DrawerTitle className="font-display text-lg">Kuch Bhi Post Karein</DrawerTitle>
        </DrawerHeader>

        {!user ? (
          <div className="p-6 text-center space-y-4">
            <p className="text-sm text-muted-foreground">
              Sign in to share photos, shayari, and thoughts with the Hello App community.
            </p>
            <Button asChild className="w-full rounded-full bg-hello-gradient text-primary-foreground">
              <Link to="/auth" onClick={() => onOpenChange(false)}>Sign In / Create Account</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto p-4 space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "photo", label: "Photo", icon: ImagePlus },
                  { id: "status", label: "Shayari", icon: Palette },
                  { id: "text", label: "Text", icon: Type },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMode(id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold border transition-colors ${
                    mode === id
                      ? "border-primary bg-brand-soft text-primary"
                      : "border-border bg-card text-muted-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {POST_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    category === cat
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {mode === "status" && (
              <div className="space-y-2.5">
                <div
                  className={`min-h-[170px] rounded-2xl p-5 flex items-center justify-center ${activeTheme.className}`}
                >
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Apni shayari ya vichar likhein..."
                    rows={4}
                    maxLength={280}
                    className="w-full resize-none bg-transparent text-center font-display text-lg font-bold placeholder:text-current/60 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                  {STATUS_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setBgStyle(t.id)}
                      aria-label={t.label}
                      className={`h-8 w-8 shrink-0 rounded-full ${t.className} ${
                        bgStyle === t.id ? "ring-2 ring-offset-2 ring-primary" : ""
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {mode === "photo" && (
              <div className="space-y-3">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePickPhoto}
                  className="hidden"
                />
                {photoPreview ? (
                  <div className="relative rounded-2xl overflow-hidden bg-muted">
                    <img src={photoPreview} alt="Selected upload" className="w-full max-h-64 object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoFile(null);
                        URL.revokeObjectURL(photoPreview);
                        setPhotoPreview(null);
                      }}
                      className="absolute top-2 right-2 rounded-full bg-foreground/75 p-1.5 text-background"
                      aria-label="Remove photo"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full rounded-2xl border-2 border-dashed border-primary/40 bg-brand-soft/60 py-10 flex flex-col items-center gap-2 text-primary"
                  >
                    <ImagePlus className="h-8 w-8" />
                    <span className="font-display text-sm font-bold">Choose photo from gallery</span>
                  </button>
                )}
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Add a caption (optional)..."
                  rows={2}
                  maxLength={500}
                />
              </div>
            )}

            {mode === "text" && (
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share a thought, joke, news, or update with everyone..."
                rows={5}
                maxLength={800}
                className="text-base"
              />
            )}

            <Button
              type="submit"
              disabled={mutation.isPending}
              className="w-full h-11 rounded-full bg-hello-gradient font-display text-base font-bold text-primary-foreground shadow-fab"
            >
              {mutation.isPending ? "Posting..." : "Post Now"}
            </Button>
          </form>
        )}
      </DrawerContent>
    </Drawer>
  );
}