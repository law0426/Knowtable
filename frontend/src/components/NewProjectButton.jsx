export default function NewProjectButton({
    startNewProject,
    isStartingNewProject,
    resetCamera,
}) {
    async function handleClick() {
        const success = await startNewProject();

        if (success && resetCamera) resetCamera();
    }

    return (
        <button
            type="button"
            onClick={handleClick}
            disabled={isStartingNewProject}
            style={{
                width: "100%",
                padding: "var(--project-panel-action-button-padding, 9px 6px)",
                cursor: isStartingNewProject ? "wait" : "pointer",
            }}
        >
            {isStartingNewProject ? "Starting..." : "New"}
        </button>
    );
}