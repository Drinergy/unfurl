export function UnfurlLogo({ size = 24 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="32"
          height="32"
          rx="7"
          className="fill-[#09090B] dark:fill-[#FAFAFA]"
        />
        <path
          d="M7 9.5L13.5 7.5V22.5L7 24.5V9.5Z"
          className="fill-[#FAFAFA] dark:fill-[#09090B]"
        />
        <path
          d="M13.5 7.5L19.5 10V25L13.5 22.5V7.5Z"
          className="fill-[#A1A1AA] dark:fill-[#71717A]"
        />
        <path
          d="M19.5 10L25 8V23L19.5 25V10Z"
          className="fill-[#FAFAFA] dark:fill-[#09090B]"
        />
      </svg>
      <span className="text-[17px] font-semibold tracking-tight text-[#09090B] dark:text-[#FAFAFA]">
        unfurl
      </span>
    </span>
  );
}
