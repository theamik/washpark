// src/components/header/DropdownNotification.tsx
export default function DropdownNotification() {
  return (
    <button
      type="button"
      className="relative rounded-full border border-gray-300 bg-white p-2 text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:bg-neutral-800 dark:text-gray-200"
    >
      <span className="sr-only">Notifications</span>
      <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
        <path d="M10 2a4 4 0 00-4 4v2.586l-.707 1.707A1 1 0 006.21 12h7.58a1 1 0 00.917-1.414L14 8.586V6a4 4 0 00-4-4z" />
        <path d="M8 14a2 2 0 104 0H8z" />
      </svg>
      <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-red-500" />
    </button>
  );
}
