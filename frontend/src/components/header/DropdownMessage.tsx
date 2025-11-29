// src/components/header/DropdownMessage.tsx
export default function DropdownMessage() {
  return (
    <button
      type="button"
      className="rounded-full border border-gray-300 bg-white p-2 text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:bg-neutral-800 dark:text-gray-200"
    >
      <span className="sr-only">Messages</span>
      <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
        <path d="M2 5a3 3 0 013-3h10a3 3 0 013 3v5a3 3 0 01-3 3H9l-4 3v-3H5a3 3 0 01-3-3V5z" />
      </svg>
    </button>
  );
}
