import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * Wordmark asli FLAPTOP dari https://flaptop.store/
 * Sumber CSS asli: font-size 22px, font-weight 950, letter-spacing -1px,
 * system-ui, "F" (#152238 pada terang / #FFFFFF pada gelap) + "LAPTOP" (#275EFE).
 */
export function FlaptopWordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex select-none items-baseline whitespace-nowrap text-[22px] leading-none font-black tracking-[-1px] text-[#152238] dark:text-white",
        className,
      )}
      style={{
        fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
        fontWeight: 950,
      }}
    >
      F<span className="text-[#275EFE]">LAPTOP</span>
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="FLAPTOP"
      className={cn("inline-flex shrink-0 items-center", className)}
    >
      <FlaptopWordmark />
    </Link>
  );
}
