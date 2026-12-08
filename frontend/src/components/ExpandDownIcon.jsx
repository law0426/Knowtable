
export default function ExpandDownIcon({
    active = false,
    size = 14,
    strokeWidth = 1.8,
    transitionDuration = 180,
}) {
    const transition = `transform ${transitionDuration}ms ease-out`;

    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width={size}
            height={size}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            {/* Downward chevron */}
            <path
                d="M8.5 8.5 L12 12.5 L15.5 8.5"
                style={{
                    transform: active
                        ? "translateY(1px)"
                        : "translateY(0)",
                    transition,
                }}
            />

            {/* Bottom-left corner */}
            <path
                d="M5.5 13.5 V17.5 H9.5"
                style={{
                    transform: active
                        ? "translate(-1px, 1px)"
                        : "translate(0, 0)",
                    transition,
                }}
            />

            {/* Bottom-right corner */}
            <path
                d="M14.5 17.5 H18.5 V13.5"
                style={{
                    transform: active
                        ? "translate(1px, 1px)"
                        : "translate(0, 0)",
                    transition,
                }}
            />
        </svg>
    );
}
