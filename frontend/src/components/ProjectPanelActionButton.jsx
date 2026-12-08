
import { useEffect, useRef, useState } from "react";
import { projectPanelConfig } from "../config/project/projectPanelConfig";

function getDistanceToBorder(rect, x, y) {
    const inside =
        x >= rect.left &&
        x <= rect.right &&
        y >= rect.top &&
        y <= rect.bottom;

    if (inside) {
        return Math.min(
            x - rect.left,
            rect.right - x,
            y - rect.top,
            rect.bottom - y
        );
    }

    const nearestX = Math.max(rect.left, Math.min(x, rect.right));
    const nearestY = Math.max(rect.top, Math.min(y, rect.bottom));

    return Math.hypot(x - nearestX, y - nearestY);
}

export default function ProjectPanelActionButton({
    icon: Icon,
    children,
    onClick,
    disabled = false,
    ariaLabel,
}) {
    const buttonRef = useRef(null);

    const [pointer, setPointer] = useState({
        distance: Infinity,
        x: 0,
        y: 0,
    });

    const [isHovered, setIsHovered] = useState(false);
    const [isPressed, setIsPressed] = useState(false);
    const [isFocused, setIsFocused] = useState(false);

    const config = projectPanelConfig.actions;
    const borderConfig = config.border;
    
    const faintBorderColor = `color-mix(
        in srgb,
        ${borderConfig.color} ${borderConfig.minimumOpacity * 100}%,
        transparent
    )`;

    // Track cursor proximity to the button perimeter.
    useEffect(() => {
        function handlePointerMove(event) {
            if (event.pointerType === "touch") return;

            const button = buttonRef.current;
            if (!button) return;

            const rect = button.getBoundingClientRect();

            setPointer({
                distance: getDistanceToBorder(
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

    const borderGlowOpacity =
        pointer.distance >= borderConfig.activationDistance
            ? 0
            : borderConfig.illuminationIntensity *
              (1 - pointer.distance / borderConfig.activationDistance);

    const borderGlow = {
        position: "absolute",
        inset: 0,
        padding: `${borderConfig.thickness}px`,
        borderRadius: `${config.borderRadius}px`,
        pointerEvents: "none",
        opacity: borderGlowOpacity,
        background: `radial-gradient(
            circle ${borderConfig.illuminationRadius}px at
            ${pointer.x}px ${pointer.y}px,
            ${borderConfig.color},
            transparent
        )`,
        WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
        WebkitMaskComposite: "xor",
        maskComposite: "exclude",
        transition: `opacity ${projectPanelConfig.animation.duration}ms ease`,
    };

    return (
        <button
            ref={buttonRef}
            type="button"
            onClick={onClick}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => {
                setIsHovered(false);
                setIsPressed(false);
            }}
            onPointerDown={() => setIsPressed(true)}
            onPointerUp={() => setIsPressed(false)}
            onFocus={event =>
                setIsFocused(event.currentTarget.matches(":focus-visible"))
            }
            onBlur={() => setIsFocused(false)}
            disabled={disabled}
            aria-label={ariaLabel}
            style={{
                position: "relative",
                zIndex: isHovered || isPressed ? 1 : 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                width: "100%",
                minWidth: 0,
                minHeight: config.minHeight,
                padding: config.buttonPadding,
                boxSizing: "border-box",

                color: config.textColor,
                background: isHovered
                    ? `color-mix(in srgb, ${config.hoverBackground} ${config.hoverBackgroundOpacity * 100}%, transparent)`
                    : `color-mix(in srgb, ${config.backgroundColor} ${config.backgroundOpacity * 100}%, transparent)`,

                border: `${borderConfig.thickness}px solid ${faintBorderColor}`,
                borderRadius: config.borderRadius,

                boxShadow: isPressed
                    ? config.pressedShadow
                    : config.shadow,

                transform: isPressed
                    ? "translateY(1px)"
                    : "translateY(0)",

                cursor: disabled ? "not-allowed" : "pointer",
                opacity: disabled ? 0.42 : 1,

                outline: isFocused
                    ? "2px solid rgba(255, 255, 255, 0.7)"
                    : "none",

                transition: `
                    background ${projectPanelConfig.animation.duration}ms ease,
                    box-shadow ${projectPanelConfig.animation.duration}ms ease,
                    transform 100ms ease
                `,
            }}
        >
            <span
                style={{
                    position: "relative",
                    zIndex: 1,
                    display: "flex",
                    color: config.iconColor,
                }}
                aria-hidden="true"
            >
                <Icon size={config.iconSize} strokeWidth={1.8} />
            </span>

            <span
                style={{
                    position: "relative",
                    zIndex: 1,
                    fontSize: config.labelFontSize,
                    fontWeight: 500,
                    lineHeight: 1.2,
                    textAlign: "center",
                    overflowWrap: "anywhere",
                }}
            >
                {children}
            </span>

            <span
                aria-hidden="true"
                style={borderGlow}
            />
        </button>
    );
}
