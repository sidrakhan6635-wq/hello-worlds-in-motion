import { useMediaUrl } from "@/lib/storage";

interface MediaImageProps {
  src?: string | null | undefined;
  alt: string;
  className?: string;
  fallbackText?: string;
  loading?: "lazy" | "eager";
}

export function MediaImage({
  src,
  alt,
  className = "",
  fallbackText,
  loading = "lazy",
}: MediaImageProps) {
  const resolved = useMediaUrl(src);

  if (!resolved) {
    return (
      <div
        aria-label={alt}
        className={`flex items-center justify-center bg-brand-soft font-display font-bold text-primary ${className}`}
      >
        {fallbackText ? fallbackText.slice(0, 1).toUpperCase() : ""}
      </div>
    );
  }

  return <img src={resolved} alt={alt} loading={loading} className={className} />;
}