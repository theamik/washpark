import { useEffect, useRef, type PropsWithChildren } from "react";

type ClickOutsideProps = {
  onClick?: () => void;
  className?: string;
};

/** Wrap dropdowns with this: closes when clicking outside */
export default function ClickOutside({
  onClick,
  className = "",
  children,
}: PropsWithChildren<ClickOutsideProps>) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const el = ref.current;
      if (!el) return;
      if (!el.contains(e.target as Node)) onClick?.();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClick]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
