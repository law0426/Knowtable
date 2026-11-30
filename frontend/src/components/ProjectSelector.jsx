
import { useState } from "react";

export default function ProjectSelector({
    projectTitle,
    loadProject,
    isLoading,
    projectsDirectoryHandle,
    projectsDirectoryStatus,
    projectsDirectoryError,
    connectProjectsDirectory,
}) {
    const [isSelecting, setIsSelecting] = useState(false);
    const [selectionError, setSelectionError] = useState(null);

    const isConnected =
        projectsDirectoryStatus === "ready" &&
        projectsDirectoryHandle !== null;

    async function handleClick() {
        setSelectionError(null);

        // First connect, or restore permission, to Projects.
        if (!isConnected) {
            await connectProjectsDirectory();
            return;
        }

        if (!window.showDirectoryPicker) {
            setSelectionError(
                "Your browser does not support directory selection."
            );
            return;
        }

        setIsSelecting(true);

        try {
            // Open the native picker inside the Projects directory.
            const directory = await window.showDirectoryPicker({
                id: "knowtable-project",
                mode: "read",
                startIn: projectsDirectoryHandle,
            });

            // Read the selected project's manifest.
            const manifestHandle = await directory.getFileHandle(
                "project.json"
            );

            const file = await manifestHandle.getFile();
            const project = JSON.parse(await file.text());

            if (typeof project.id !== "string" || !project.id) {
                throw new Error(
                    "The selected project has an invalid ID."
                );
            }

            // Load through the existing API.
            const loaded = await loadProject(project.id);

            if (!loaded) {
                setSelectionError(
                    "The selected project could not be loaded."
                );
            }

        } catch (err) {
            if (err.name === "AbortError") return;

            if (err.name === "NotFoundError") {
                setSelectionError(
                    "The selected folder does not contain project.json."
                );
            } else {
                setSelectionError(err.message);
            }
        } finally {
            setIsSelecting(false);
        }
    }

    let buttonLabel;

    if (projectsDirectoryStatus === "checking") {
        buttonLabel = "Checking Projects folder...";
    } else if (!isConnected) {
        buttonLabel = projectsDirectoryStatus === "needs-permission"
            ? "Reconnect Projects folder"
            : "Connect Projects folder";
    } else {
        buttonLabel = `Current project: ${projectTitle || "Unsaved project"}`;
    }

    return (
        <div style={{
            position: "fixed",
            top: 16,
            left: 150,
            zIndex: 10000,
        }}>
            <button
                type="button"
                onClick={handleClick}
                disabled={isLoading || isSelecting ||
                    projectsDirectoryStatus === "checking"}
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "9px 12px",
                    background: "white",
                    border: "1px solid #ccc",
                    borderRadius: 5,
                    cursor: isSelecting ? "wait" : "pointer",
                }}
            >
                {isSelecting ? "Opening project..." : buttonLabel}
                {isConnected && <span aria-hidden="true">▾</span>}
            </button>

            {(selectionError || projectsDirectoryError) && (
                <p role="alert" style={{ color: "red" }}>
                    {selectionError || projectsDirectoryError}
                </p>
            )}
        </div>
    );
}
