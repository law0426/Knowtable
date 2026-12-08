
import { useState } from "react";
import { Save } from "lucide-react";
import useProjectService from "../hooks/useProjectService";
import ProjectPanelActionButton from "./ProjectPanelActionButton";

export default function ProjectSaveButton({
    projectId,
    projectTitle,
    projectTags,
    projectsDirectoryHandle,
    cards,
    isDirty,
    isProjectDetailsDirty,
    activateSavedProject,
}) {
    const { saveProject, isSaving, error } = useProjectService({
        projectId,
        projectTitle,
        projectTags,
        isDirty,
        isProjectDetailsDirty,
        activateSavedProject,
    });

    const [isNaming, setIsNaming] = useState(false);
    const [draftTitle, setDraftTitle] = useState("");
    const [nameError, setNameError] = useState(null);

    function handleSaveClick() {
        if (!projectId) {
            setDraftTitle(projectTitle ?? "");
            setNameError(null);
            setIsNaming(true);
            return;
        }

        saveProject(cards);
    }

    async function handleCreateProject(event) {
        event.preventDefault();

        const title = draftTitle.trim();

        if (!title) {
            setNameError("Please enter a project title.");
            return;
        }

        try {
            if (!projectsDirectoryHandle) {
                setNameError("Connect your Projects folder first.");
                return;
            }

            try {
                await projectsDirectoryHandle.getDirectoryHandle(title);

                setNameError("A folder with this name already exists.");
                return;

            } catch (err) {
                if (err.name === "TypeMismatchError") {
                    setNameError("An item with this name already exists.");
                    return;
                }

                if (err.name !== "NotFoundError") {
                    throw err;
                }
            }

            setNameError(null);

            const result = await saveProject(cards, title);

            if (!result?.success) {
                setNameError(
                    result?.error ?? "Project could not be saved."
                );
                return;
            }

            setIsNaming(false);

        } catch (err) {
            setNameError(err.message);
        }
    }

    const saveDisabled =
        isSaving ||
        (projectId && !isDirty && !isProjectDetailsDirty);

    return (
        <>
            <div style={{ minWidth: 0 }}>
                <ProjectPanelActionButton
                    icon={Save}
                    onClick={handleSaveClick}
                    disabled={saveDisabled}
                    ariaLabel="Save project"
                >
                    {isSaving ? "Saving..." : "Save"}
                </ProjectPanelActionButton>

                {error && (
                    <p
                        role="alert"
                        style={{
                            color: "#ff7777",
                            fontSize: 11,
                            margin: "6px 2px 0",
                            overflowWrap: "anywhere",
                        }}
                    >
                        Save failed: {error}
                    </p>
                )}
            </div>

            {isNaming && (
                <div
                    style={{
                        position: "fixed",
                        inset: 0,
                        background: "rgba(0, 0, 0, 0.4)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 20000,
                    }}
                >
                    <form
                        onSubmit={handleCreateProject}
                        style={{
                            background: "white",
                            color: "#222",
                            padding: 24,
                            borderRadius: 8,
                            width: 320,
                            display: "flex",
                            flexDirection: "column",
                            gap: 12,
                        }}
                    >
                        <h3 style={{ margin: 0 }}>
                            Name your project
                        </h3>

                        <input
                            autoFocus
                            type="text"
                            value={draftTitle}
                            onChange={event =>
                                setDraftTitle(event.target.value)
                            }
                            placeholder="Project title"
                            maxLength={150}
                            style={{ padding: 9 }}
                        />

                        {nameError && (
                            <p
                                role="alert"
                                style={{ color: "red", margin: 0 }}
                            >
                                {nameError}
                            </p>
                        )}

                        <div
                            style={{
                                display: "flex",
                                justifyContent: "flex-end",
                                gap: 8,
                            }}
                        >
                            <button
                                type="button"
                                onClick={() => setIsNaming(false)}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={isSaving}
                            >
                                {isSaving ? "Saving..." : "Create project"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}
