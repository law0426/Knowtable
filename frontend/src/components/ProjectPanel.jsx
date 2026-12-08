
import { useEffect, useRef, useState } from "react";
import FloatingProjectTitle from "./FloatingProjectTitle";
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

export default function ProjectPanel({
    projectTitle,
    children,
}) {
    const [isOpen, setIsOpen] = useState(false);
    const panelRef = useRef(null);

    const [pointer, setPointer] = useState({
        distance: Infinity,
        x: 0,
        y: 0,
    });

    const config = projectPanelConfig;
    const borderConfig = config.border;
    const faintBorderColor = `color-mix(
        in srgb,
        ${borderConfig.color} ${borderConfig.minimumOpacity * 100}%,
        transparent
    )`;
    // Track cursor proximity to the panel perimeter.
    useEffect(() => {
        if (!isOpen) {
            setPointer({
                distance: Infinity,
                x: 0,
                y: 0,
            });
            return;
        }

        function handlePointerMove(event) {
            if (event.pointerType === "touch") return;

            const panel = panelRef.current;
            if (!panel) return;

            const rect = panel.getBoundingClientRect();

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
    }, [isOpen]);

    // Close panel when clicking outside.
    useEffect(() => {
        if (!isOpen) return;

        function handleOutsidePointerDown(event) {
            const panel = panelRef.current;

            if (!panel || panel.contains(event.target)) {
                return;
            }

            const activeElement = document.activeElement;

            if (
                activeElement instanceof HTMLElement &&
                panel.contains(activeElement)
            ) {
                activeElement.blur();
            }

            setIsOpen(false);
        }

        document.addEventListener(
            "pointerdown",
            handleOutsidePointerDown,
            true
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleOutsidePointerDown,
                true
            );
        };
    }, [isOpen]);

    const localBorderOpacity =
        pointer.distance >= borderConfig.activationDistance
            ? 0
            : borderConfig.illuminationIntensity *
              (1 - pointer.distance / borderConfig.activationDistance);

    const borderMask = {
        position: "absolute",
        inset: 0,
        padding: `${borderConfig.thickness}px`,
        borderRadius: `${config.surface.borderRadius}px`,
        pointerEvents: "none",
        opacity: localBorderOpacity,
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
        transition: `opacity ${config.animation.duration}ms ease`,
    };

    return (
        <aside
            ref={panelRef}
            style={{
                position: "fixed",
                top: config.positioning.topOffset,
                left: config.positioning.leftOffset,
                zIndex: 10000,
                width: isOpen ? config.dimensions.width : "max-content",
                maxWidth: "calc(100vw - 24px)",
                maxHeight: config.dimensions.maxHeight,
                boxSizing: "border-box",
                padding: config.spacing.panelPadding,
                overflow: "hidden",
                isolation: "isolate",

                background: isOpen
                    ? `color-mix(in srgb, ${config.surface.backgroundColor} ${config.surface.backgroundOpacity * 100}%, transparent)`
                    : "transparent",

                border: `${borderConfig.thickness}px solid ${
                    isOpen ? faintBorderColor : "transparent"
                }`,

                borderRadius: config.surface.borderRadius,

                boxShadow: isOpen
                    ? config.surface.shadow
                    : "none",

                transition: `
                    width ${config.animation.duration}ms ease,
                    background-color ${config.animation.duration}ms ease,
                    box-shadow ${config.animation.duration}ms ease
                `,
            }}
        >
            <div style={{ position: "relative", zIndex: 1 }}>
                <FloatingProjectTitle
                    title={projectTitle || "Unsaved project"}
                    isOpen={isOpen}
                    onToggle={() => setIsOpen(current => !current)}
                />
            </div>

            <div
                style={{
                    position: "relative",
                    zIndex: 1,
                    display: "grid",
                    gridTemplateColumns: `repeat(${config.actions.columns}, minmax(0, 1fr))`,
                    gap: config.spacing.actionGap,
                    marginTop: config.spacing.sectionGap,
                    maxHeight: isOpen
                        ? config.dimensions.maxHeight - config.dimensions.actionsReservedHeight
                        : 0,
                    opacity: isOpen ? 1 : 0,
                    visibility: isOpen ? "visible" : "hidden",
                    overflowY: "auto",
                    padding: isOpen ? config.actions.shadowClearance : 0,
                    boxSizing: "border-box",
                    pointerEvents: isOpen ? "auto" : "none",
                    transition: `
                        max-height ${config.animation.duration}ms ease,
                        opacity ${config.animation.duration}ms ease
                    `,
                }}
            >
                {children}
            </div>

            {isOpen && (
                <span
                    aria-hidden="true"
                    style={borderMask}
                />
            )}
        </aside>
    );
}
