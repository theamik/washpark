export function Button({
  children,
  onClick,
  variant = "default",
  className = "",
}: any) {
  const base = "px-4 py-2 rounded-md text-sm font-medium cursor-pointer";

  const variants: any = {
    default: "bg-blue-600 text-white hover:bg-blue-700",
    ghost: "bg-transparent text-gray-700 hover:bg-gray-100",
  };

  return (
    <button
      onClick={onClick}
      className={`${base} ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
