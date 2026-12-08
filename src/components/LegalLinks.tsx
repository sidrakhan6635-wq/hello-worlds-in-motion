import { Link } from "@tanstack/react-router";
export function LegalLinks() {
  return (
    <div className="flex justify-center gap-4 py-3 text-xs text-muted-foreground">
      <Link to="/privacy" className="hover:text-primary">
        Privacy Policy
      </Link>
      <Link to="/terms" className="hover:text-primary">
        Terms of Use
      </Link>
    </div>
  );
}
