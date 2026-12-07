import { useState } from "react";
import { projectTitleConfig } from "../config/project/projectTitleConfig";
import { Copy } from "lucide-react";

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
    const [pointer, setPointer] = useState({
        distance: Infinity,
        x: 0,
        y: 0,
    });

    const [isFocused, setIsFocused] = useState(false);

    const config = projectTitleConfig;

    function handlePointerMove(event) {
        if (event.pointerType === "touch") return;

        const rect = event.currentTarget.getBoundingClientRect();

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

    function handlePointerLeave() {
        setPointer({
            distance: Infinity,
            x: 0,
            y: 0,
        });
    }

    const distance = pointer.distance;

    const textOpacity =
        isOpen || isFocused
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
        isOpen || isFocused
            ? 1
            : distance >= config.pencilRevealDistance
                ? 0
                : 1 - distance / config.pencilRevealDistance;

    const borderOpacity =
        isOpen || isFocused
            ? 0
            : distance >= config.borderActivationDistance
                ? 0
                : config.borderIlluminationIntensity *
                  (
                      1 - distance / config.borderActivationDistance
                  );

    const illuminatedBorder = {
        position: "absolute",
        inset: 0,
        padding: "1px",
        borderRadius: 7,
        pointerEvents: "none",
        opacity: borderOpacity,
        background: `radial-gradient(
            circle ${config.borderIlluminationRadius}px at
            ${pointer.x}px ${pointer.y}px,
            color-mix(in srgb, currentColor 90%, transparent),
            transparent
        )`,
        WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
        WebkitMaskComposite: "xor",
        maskComposite: "exclude",
        transition: `opacity ${config.transitionDuration}ms ease`,
    };

    return (
        <button
            type="button"
            onClick={onToggle}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            aria-expanded={isOpen}
            aria-label={`Open project panel: ${title || "Unsaved project"}`}
            style={{
                position: "relative",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                width: isOpen ? "100%" : "max-content",
                padding: "7px 10px",
                background: "transparent",
                color: "inherit",
                border: isOpen || isFocused
                    ? "1px solid rgba(128, 128, 128, 0.55)"
                    : "1px solid transparent",
                borderRadius: 7,
                font: "inherit",
                fontWeight: 600,
                fontSize: 16,
                textAlign: "left",
                cursor: "pointer",
                whiteSpace: "nowrap",
                transition: `border-color ${config.transitionDuration}ms ease`,
                outline: "none",
            }}
        >
            <span
                style={{
                    opacity: textOpacity,
                    transition: `opacity ${config.transitionDuration}ms ease`,
                }}
            >
                {title || "Unsaved project"}
            </span>

            <span
                aria-hidden="true"
                style={{
                    opacity: expandIconOpacity,
                    display: "flex",
                    alignItems: "center",
                    transition: `opacity ${config.transitionDuration}ms ease`,
                }}
            >
                <Copy size={14} strokeWidth={1.7} />
            </span>

            <span aria-hidden="true" style={illuminatedBorder} />
        </button>
    );
}