
import { useState } from "react";
import { FolderOpen } from "lucide-react";
import ProjectPanelActionButton from "./ProjectPanelActionButton";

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

    let buttonLabel;

    if (projectsDirectoryStatus === "checking") {
        buttonLabel = "Checking...";
    } else if (!isConnected) {
        buttonLabel =
            projectsDirectoryStatus === "needs-permission"
                ? "Reconnect"
                : "Connect";
    } else {
        buttonLabel = "Load";
    }

    return (
        <div style={{ minWidth: 0 }}>
            <ProjectPanelActionButton
                icon={FolderOpen}
                onClick={handleClick}
                disabled={
                    isLoading ||
                    isSelecting ||
                    projectsDirectoryStatus === "checking"
                }
                ariaLabel="Load project"
            >
                {isSelecting ? "Loading..." : buttonLabel}
            </ProjectPanelActionButton>

            {(selectionError || projectsDirectoryError) && (
                <p
                    role="alert"
                    style={{
                        color: "#ff7777",
                        fontSize: 11,
                        margin: "6px 2px 0",
                        overflowWrap: "anywhere",
                    }}
                >
                    {selectionError || projectsDirectoryError}
                </p>
            )}
        </div>
    );
}
