export function BrandMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center rounded-xl shadow-md overflow-hidden ${className}`}
      style={{
        background: 'linear-gradient(135deg, #6d28d9 0%, #4f46e5 52%, #06b6d4 100%)',
      }}
    >
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-[72%] w-[72%]"
        aria-hidden="true"
      >
        {/* Outer eye curve */}
        <path
          d="M4.5 18C7.8 11.8 12.6 8.8 18 8.8C23.4 8.8 28.2 11.8 31.5 18C28.2 24.2 23.4 27.2 18 27.2C12.6 27.2 7.8 24.2 4.5 18Z"
          stroke="white"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Voice wave bars inside the iris */}
        <rect x="13" y="15.5" width="2.2" height="5" rx="1.1" fill="white" />
        <rect x="16.9" y="12.5" width="2.2" height="11" rx="1.1" fill="#67e8f9" />
        <rect x="20.8" y="15.5" width="2.2" height="5" rx="1.1" fill="white" />
      </svg>
    </div>
  );
}
