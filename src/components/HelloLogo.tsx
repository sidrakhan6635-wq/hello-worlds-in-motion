interface HelloLogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
}

export function HelloLogo({ size = "md", showSubtitle = false }: HelloLogoProps) {
  const iconSize = size === "lg" ? "h-14 w-14" : size === "sm" ? "h-8 w-8" : "h-9 w-9";
  const textSize = size === "lg" ? "text-3xl" : size === "sm" ? "text-lg" : "text-xl";

  return (
    <div className="inline-flex items-center gap-2.5">
      <span
        className={`${iconSize} inline-flex shrink-0 items-center justify-center rounded-2xl bg-hello-gradient shadow-fab`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 64 64" className="h-[68%] w-[68%]" fill="none">
          <path
            d="M12 18C12 13.58 15.58 10 20 10H44C48.42 10 52 13.58 52 18V38C52 42.42 48.42 46 44 46H27L16.5 54.5C15.2 55.5 13.3 54.6 13.3 52.9V46H20C15.58 46 12 42.42 12 38V18Z"
            fill="currentColor"
            className="text-primary-foreground"
          />
          <path
            d="M23 22V34M41 22V34M23 28H41"
            stroke="currentColor"
            strokeWidth="4.8"
            strokeLinecap="round"
            className="text-primary"
          />
        </svg>
      </span>
      <div className="leading-none">
        <span className={`${textSize} font-display font-extrabold tracking-tight text-foreground`}>
          Hello <span className="text-primary">App</span>
        </span>
        {showSubtitle && (
          <p className="mt-1 text-xs font-medium text-muted-foreground">
            India&apos;s own social community
          </p>
        )}
      </div>
    </div>
  );
}