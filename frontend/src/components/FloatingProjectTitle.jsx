
import { useEffect, useId, useRef, useState } from "react";
import { Copy } from "lucide-react";
import { projectTitleConfig } from "../config/project/projectTitleConfig";

function getDistanceToElement(rect, x, y) {
    const nearestX = Math.max(rect.left, Math.min(x, rect.right));
    const nearestY = Math.max(rect.top, Math.min(y, rect.bottom));

    return Math.hypot(x - nearestX, y - nearestY);
}

export default function FloatingProjectTitle({
    title,
    isOpen,
    onToggle,
}) {
    const titleRef = useRef(null);
    const shadowFilterId = `project-title-shadow-${useId().replace(/:/g, "")}`;

    const [pointer, setPointer] = useState({
        distance: Infinity,
        x: 0,
        y: 0,
    });

    const [isKeyboardFocused, setIsKeyboardFocused] = useState(false);

    const config = projectTitleConfig;
    const shadowConfig = config.textShadow;
    const displayTitle = title || "Unsaved project";

    // Track the cursor across the entire browser window.
    useEffect(() => {
        function handlePointerMove(event) {
            if (event.pointerType === "touch") return;

            const element = titleRef.current;
            if (!element) return;

            const rect = element.getBoundingClientRect();

            setPointer({
                distance: getDistanceToElement(
                    rect,
                    event.clientX,
                    event.clientY
                ),
                x: event.clientX - rect.left,
                y: event.clientY - rect.top,
            });
        }

        function handleWindowBlur() {
            setPointer({
                distance: Infinity,
                x: 0,
                y: 0,
            });
        }

        window.addEventListener("pointermove", handlePointerMove, {
            passive: true,
        });

        window.addEventListener("blur", handleWindowBlur);

        return () => {
            window.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("blur", handleWindowBlur);
        };
    }, []);

    const distance = pointer.distance;

    // Calculate shadow opacity independently of text opacity.
    const shadowProgress =
        !Number.isFinite(distance) ||
        distance >= shadowConfig.proximityStart
            ? 0
            : distance <= shadowConfig.fullOpacityDistance
                ? 1
                : (shadowConfig.proximityStart - distance) /
                  (shadowConfig.proximityStart -
                      shadowConfig.fullOpacityDistance);

    const shadowOpacity =
        shadowConfig.restingOpacity +
        (shadowConfig.maxOpacity - shadowConfig.restingOpacity) *
        shadowProgress;

    // Calculate main text opacity.
    const textOpacity =
        isOpen || isKeyboardFocused
            ? 1
            : distance >= config.textProximityStart
                ? config.restingOpacity
                : distance <= config.textFullOpacityDistance
                    ? 1
                    : config.restingOpacity +
                      (1 - config.restingOpacity) *
                      (
                          (config.textProximityStart - distance) /
                          (config.textProximityStart -
                              config.textFullOpacityDistance)
                      );

    const expandIconOpacity =
        isOpen || isKeyboardFocused
            ? 1
            : distance >= config.pencilRevealDistance
                ? 0
                : 1 - distance / config.pencilRevealDistance;

    const borderOpacity =
        isOpen || isKeyboardFocused
            ? 0
            : distance >= config.borderActivationDistance
                ? 0
                : config.borderIlluminationIntensity *
                  (1 - distance / config.borderActivationDistance);

    // Outer wrapper: casts a shadow from the illuminated shape.
    const illuminatedBorder = {
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        opacity: borderOpacity,
        filter: `drop-shadow(
            ${config.borderShadow.offsetX}px
            ${config.borderShadow.offsetY}px
            ${config.borderShadow.blur}px
            ${config.borderShadow.color}
        )`,
        transition: `opacity ${config.transitionDuration}ms ease`,
    };

    // Inner element: defines the locally illuminated border shape.
    const illuminatedBorderMask = {
        position: "absolute",
        inset: 0,
        display: "block",
        padding: `${config.borderThickness}px`,
        borderRadius: `${config.borderRadius}px`,
        pointerEvents: "none",
        background: `radial-gradient(
            circle ${config.borderIlluminationRadius}px at
            ${pointer.x}px ${pointer.y}px,
            rgba(255, 255, 255, 0.95),
            transparent
        )`,
        WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
        WebkitMaskComposite: "xor",
        maskComposite: "exclude",
    };

    const shadowFontStyle = {
        fontFamily: "inherit",
        fontSize: "16px",
        fontWeight: 600,
    };

    return (
        <button
            ref={titleRef}
            type="button"
            onClick={onToggle}
            onFocus={event =>
                setIsKeyboardFocused(
                    event.currentTarget.matches(":focus-visible")
                )
            }
            onBlur={() => setIsKeyboardFocused(false)}
            onPointerDown={() => setIsKeyboardFocused(false)}
            aria-expanded={isOpen}
            aria-label={`Open project panel: ${displayTitle}`}
            style={{
                position: "relative",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                width: isOpen ? "100%" : "max-content",
                padding: "7px 10px",
                background: "transparent",
                color: isOpen
                    ? (config.panelTextColor || "#222222")
                    : (config.textColor || "#FFFFFF"),
                border: isOpen || isKeyboardFocused
                    ? "1px solid rgba(128, 128, 128, 0.55)"
                    : "1px solid transparent",
                borderRadius: `${config.borderRadius}px`,
                font: "inherit",
                fontWeight: 600,
                fontSize: 16,
                textAlign: "left",
                cursor: "pointer",
                whiteSpace: "nowrap",
                outline: isKeyboardFocused
                    ? "2px solid currentColor"
                    : "none",
                transition: `border-color ${config.transitionDuration}ms ease`,
            }}
        >
            {/* Text wrapper: hidden text preserves the exact layout dimensions. */}
            <span
                aria-hidden="true"
                style={{
                    position: "relative",
                    display: "inline-block",
                    flex: "0 1 auto",
                    fontSize: 16,
                    fontWeight: 600,
                    lineHeight: 1.2,
                }}
            >
                <span style={{ visibility: "hidden" }}>
                    {displayTitle}
                </span>

                <svg
                    aria-hidden="true"
                    focusable="false"
                    style={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        overflow: "visible",
                        pointerEvents: "none",
                    }}
                >
                    <defs>
                        <filter
                            id={shadowFilterId}
                            x="-50%"
                            y="-100%"
                            width="200%"
                            height="300%"
                            colorInterpolationFilters="sRGB"
                        >
                            <feGaussianBlur
                                in="SourceAlpha"
                                stdDeviation={shadowConfig.blur}
                                result="blurred"
                            />

                            <feOffset
                                in="blurred"
                                dx={shadowConfig.offsetX}
                                dy={shadowConfig.offsetY}
                                result="offsetBlurred"
                            />

                            {/* Remove the original letter silhouettes from the shadow. */}
                            <feComposite
                                in="offsetBlurred"
                                in2="SourceAlpha"
                                operator="out"
                                result="shadowOnly"
                            />

                            <feFlood
                                floodColor={shadowConfig.color}
                                floodOpacity={shadowOpacity}
                                result="shadowColor"
                            />

                            <feComposite
                                in="shadowColor"
                                in2="shadowOnly"
                                operator="in"
                            />
                        </filter>
                    </defs>

                    {/* Shadow layer */}
                    <text
                        x="0"
                        y="16"
                        filter={`url(#${shadowFilterId})`}
                        fill="#000000"
                        style={shadowFontStyle}
                    >
                        {displayTitle}
                    </text>

                    {/* Independent main text layer */}
                    <text
                        x="0"
                        y="16"
                        fill={isOpen
                            ? (config.panelTextColor || "#222222")
                            : config.textColor}
                        fillOpacity={isOpen ? 1 : textOpacity}
                        style={shadowFontStyle}
                    >
                        {displayTitle}
                    </text>                </svg>
            </span>

            {/* Expand icon */}
            <span
                aria-hidden="true"
                style={{
                    display: "flex",
                    alignItems: "center",
                    opacity: expandIconOpacity,
                    filter: `drop-shadow(0 ${shadowConfig.offsetY}px ${shadowConfig.blur}px rgba(0, 0, 0, ${shadowOpacity}))`,
                    transition: `opacity ${config.transitionDuration}ms ease`,
                }}
            >
                <Copy size={14} strokeWidth={1.7} />
            </span>

            {/* Cursor-sensitive border */}
            <span aria-hidden="true" style={illuminatedBorder}>
                <span style={illuminatedBorderMask} />
            </span>        </button>
    );
}
