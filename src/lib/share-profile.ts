interface ShareableProfile {
  display_name: string;
  username: string;
}

function legacyCopy(text: string): boolean {
  const field = document.createElement("textarea");
  field.value = text;
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  return copied;
}

export async function shareProfileLink(profile: ShareableProfile): Promise<"shared" | "copied" | "cancelled"> {
  const url = `${window.location.origin}/u/${encodeURIComponent(profile.username)}`;
  if (navigator.share) {
    try {
      await navigator.share({
        title: `${profile.display_name} on Hello App`,
        text: `Check out ${profile.display_name}'s profile on Hello App`,
        url,
      });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    }
  }

  if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(url);
  else if (!legacyCopy(url)) throw new Error("Could not copy the profile link.");
  return "copied";
}
