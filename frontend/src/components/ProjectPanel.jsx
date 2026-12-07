
import { useState } from "react";
import FloatingProjectTitle from "./FloatingProjectTitle";
import { projectPanelConfig } from "../config/project/projectPanelConfig";

export default function ProjectPanel({
    projectTitle,
    children,
}) {
    const [isOpen, setIsOpen] = useState(false);

    const config = projectPanelConfig;

    return (
        <aside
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
                background: isOpen
                    ? "var(--project-panel-background, rgba(255, 255, 255, 0.96))"
                    : "transparent",
                border: isOpen
                    ? "1px solid rgba(128, 128, 128, 0.25)"
                    : "1px solid transparent",
                borderRadius: 10,
                boxShadow: isOpen
                    ? "0 5px 24px rgba(0, 0, 0, 0.12)"
                    : "none",
                "--project-panel-action-button-padding":
                    config.actions.buttonPadding,
                transition: `
                    width ${config.animation.duration}ms ease,
                    background-color ${config.animation.duration}ms ease,
                    border-color ${config.animation.duration}ms ease,
                    box-shadow ${config.animation.duration}ms ease
                `,
            }}
        >
            <FloatingProjectTitle
                title={projectTitle || "Unsaved project"}
                isOpen={isOpen}
                onToggle={() => setIsOpen(current => !current)}
            />

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: `repeat(${config.actions.columns}, minmax(0, 1fr))`,
                    gap: config.spacing.actionGap,
                    marginTop: config.spacing.sectionGap,
                    maxHeight: isOpen
                        ? config.dimensions.maxHeight - 64
                        : 0,
                    opacity: isOpen ? 1 : 0,
                    visibility: isOpen ? "visible" : "hidden",
                    overflowY: "auto",
                    pointerEvents: isOpen ? "auto" : "none",
                    transition: `
                        max-height ${config.animation.duration}ms ease,
                        opacity ${config.animation.duration}ms ease
                    `,
                }}
            >
                {children}
            </div>
        </aside>
    );
}
