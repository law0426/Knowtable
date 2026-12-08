
import { useEffect, useId, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import ExpandDownIcon from "./ExpandDownIcon";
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
    const shadowFilterId = useId().replace(/:/g, "");

    const [pointer, setPointer] = useState({
        distance: Infinity,
        x: 0,
        y: 0,
    });

    const [isKeyboardFocused, setIsKeyboardFocused] = useState(false);
    const [displayTitle, setDisplayTitle] = useState(
        title || "Unsaved project"
    );
    const [draftTitle, setDraftTitle] = useState(
        title || "Unsaved project"
    );
    const [canEdit, setCanEdit] = useState(false);
    const [isFieldHovered, setIsFieldHovered] = useState(false);
    const [isFieldFocused, setIsFieldFocused] = useState(false);

    const inputRef = useRef(null);
    const originalTitleRef = useRef(title || "Unsaved project");
    const editingSessionRef = useRef(false);

    const config = projectTitleConfig;
    const shadowConfig = config.textShadow;
    const currentTitle = title || "Unsaved project";

    // Synchronize when another project is loaded.
    useEffect(() => {
        setDisplayTitle(currentTitle);
        setDraftTitle(currentTitle);
        originalTitleRef.current = currentTitle;
        editingSessionRef.current = false;
    }, [currentTitle]);

    // Delay editing after the panel expands.
    useEffect(() => {
        if (!isOpen) {
            setCanEdit(false);
            return;
        }

        setCanEdit(false);

        const timeoutId = window.setTimeout(() => {
            setCanEdit(true);
        }, config.editEnableDelay);

        return () => window.clearTimeout(timeoutId);
    }, [isOpen, config.editEnableDelay]);

    // Track cursor position across the browser window.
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

    // Shadow opacity.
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

    // Text opacity.
    const textOpacity =
        isKeyboardFocused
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
        distance >= config.copyIcon.revealDistance
            ? 0
            : 1 - distance / config.copyIcon.revealDistance;

    // Local border illumination.
    const borderOpacity =
        distance >= config.borderActivationDistance
            ? 0
            : config.borderIlluminationIntensity *
              (1 - distance / config.borderActivationDistance);

    // Outer wrapper: shadow follows the illuminated border.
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

    // Inner mask: controls the locally illuminated border shape.
    const illuminatedBorderMask = {
        position: "absolute",
        inset: 0,
        padding: config.borderThickness,
        borderRadius: config.borderRadius,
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
    // Begin a new editing session.
    function handleFieldFocus() {
        setIsFieldFocused(true);

        if (!canEdit) return;

        originalTitleRef.current = displayTitle;
        setDraftTitle(displayTitle);
        editingSessionRef.current = true;
    }

    // Confirm the local draft.
    function commitEdit() {
        if (!editingSessionRef.current) return;

        const nextTitle = draftTitle.trim() ||
            originalTitleRef.current;

        setDisplayTitle(nextTitle);
        setDraftTitle(nextTitle);

        editingSessionRef.current = false;
    }

    // Cancel the entire unconfirmed editing session.
    function cancelEdit() {
        const originalTitle = originalTitleRef.current;

        setDisplayTitle(originalTitle);
        setDraftTitle(originalTitle);

        editingSessionRef.current = false;
        inputRef.current?.blur();
    }

    function handleFieldKeyDown(event) {
        if (event.key === "Enter") {
            event.preventDefault();

            commitEdit();
            event.currentTarget.blur();
        }

        if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();

            cancelEdit();
        }
    }

    // Expanded state: editable title field.
    if (isOpen) {
        return (
            <div
                style={{
                    position: "relative",
                    width: "100%",
                }}
                onMouseEnter={() => setIsFieldHovered(true)}
                onMouseLeave={() => setIsFieldHovered(false)}
            >
                <input
                    ref={inputRef}
                    type="text"
                    value={draftTitle}
                    disabled={!canEdit}
                    maxLength={150}
                    aria-label="Project title"
                    onFocus={handleFieldFocus}
                    onBlur={() => {
                        setIsFieldFocused(false);
                        commitEdit();
                    }}
                    onChange={event => setDraftTitle(event.target.value)}
                    onKeyDown={handleFieldKeyDown}
                    style={{
                        width: "100%",
                        boxSizing: "border-box",
                        padding: "7px 34px 7px 10px",
                        fontFamily: "inherit",
                        fontSize: 16,
                        fontWeight: 600,
                        color: config.panelTextColor,
                        background: isFieldHovered
                            ? config.fieldHoverBackground
                            : config.fieldBackground,
                        border: `1px solid ${
                            isFieldFocused
                                ? config.fieldFocusBorderColor
                                : config.fieldBorderColor
                        }`,
                        borderRadius: `${config.fieldBorderRadius}px`,
                        outline: "none",
                        opacity: 1,
                        cursor: canEdit ? "text" : "default",
                        transition: `background ${config.transitionDuration}ms ease,
                            border-color ${config.transitionDuration}ms ease`,
                    }}
                />

                <span
                    aria-hidden="true"
                    style={{
                        position: "absolute",
                        right: 10,
                        top: "50%",
                        transform: "translateY(-50%)",
                        display: "flex",
                        alignItems: "center",
                        color: config.panelTextColor,
                        opacity: config.pencilIcon.opacity,
                        pointerEvents: "none",
                    }}
                >
                    <Pencil
                        size={config.pencilIcon.size}
                        strokeWidth={config.pencilIcon.strokeWidth}
                    />
                </span>
            </div>
        );
    }

    // Collapsed state: floating project title.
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
            aria-expanded={false}
            aria-label={`Open project panel: ${displayTitle}`}
            style={{
                position: "relative",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                width: "max-content",
                padding: "7px 10px",
                background: "transparent",
                color: config.textColor,
                border: isKeyboardFocused
                    ? `${config.borderThickness}px solid rgba(128, 128, 128, 0.55)`
                    : `${config.borderThickness}px solid transparent`,
                borderRadius: config.borderRadius,
                font: "inherit",
                fontWeight: 600,
                fontSize: 16,
                textAlign: "left",
                cursor: "pointer",
                whiteSpace: "nowrap",
                outline: isKeyboardFocused
                    ? "2px solid currentColor"
                    : "none",
            }}
        >
            <span
                aria-hidden="true"
                style={{
                    position: "relative",
                    display: "inline-block",
                    flex: "0 1 auto",
                    fontSize: 16,
                    fontWeight: 600,
                    lineHeight: 1.2,
                    whiteSpace: "nowrap",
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

                    <text
                        x="0"
                        y="16"
                        filter={`url(#${shadowFilterId})`}
                        fill="#000000"
                        style={{
                            fontFamily: "inherit",
                            fontSize: "16px",
                            fontWeight: 600,
                        }}
                    >
                        {displayTitle}
                    </text>

                    <text
                        x="0"
                        y="16"
                        fill={config.textColor}
                        fillOpacity={textOpacity}
                        style={{
                            fontFamily: "inherit",
                            fontSize: "16px",
                            fontWeight: 600,
                        }}
                    >
                        {displayTitle}
                    </text>
                </svg>
            </span>

            <span
                aria-hidden="true"
                style={{
                    display: "flex",
                    alignItems: "center",
                    opacity: expandIconOpacity,
                    filter: `drop-shadow(
                        ${shadowConfig.offsetX || 0}px
                        ${shadowConfig.offsetY}px
                        ${shadowConfig.blur}px
                        ${shadowConfig.color}
                    )`,
                }}
            >
                <ExpandDownIcon
                    active={expandIconOpacity > 0}
                    size={config.copyIcon.size}
                    strokeWidth={config.copyIcon.strokeWidth}
                    transitionDuration={config.transitionDuration}
                />
            </span>

            <span aria-hidden="true" style={illuminatedBorder}>
                <span style={illuminatedBorderMask} />
            </span>
        </button>
    );
}
