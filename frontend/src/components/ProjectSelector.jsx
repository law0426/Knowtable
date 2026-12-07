import { useState } from "react";

export default function ProjectSelector({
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
            const directory = await window.showDirectoryPicker({
                id: "knowtable-project",
                mode: "read",
                startIn: projectsDirectoryHandle,
            });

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

    const buttonLabel =
        projectsDirectoryStatus === "checking"
            ? "Checking..."
            : !isConnected
                ? projectsDirectoryStatus === "needs-permission"
                    ? "Reconnect folder"
                    : "Connect folder"
                : "Load";

    return (
        <div style={{ minWidth: 0 }}>
            <button
                type="button"
                onClick={handleClick}
                disabled={
                    isLoading ||
                    isSelecting ||
                    projectsDirectoryStatus === "checking"
                }
                style={{
                    width: "100%",
                    padding: "var(--project-panel-action-button-padding, 9px 6px)",
                    cursor: isSelecting ? "wait" : "pointer",
                }}
            >
                {isSelecting ? "Loading..." : buttonLabel}
            </button>

            {(selectionError || projectsDirectoryError) && (
                <p role="alert" style={{ color: "red", fontSize: 12 }}>
                    {selectionError || projectsDirectoryError}
                </p>
            )}
        </div>
    );
}