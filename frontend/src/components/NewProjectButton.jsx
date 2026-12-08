
import { Plus } from "lucide-react";
import ProjectPanelActionButton from "./ProjectPanelActionButton";

export default function NewProjectButton({
    startNewProject,
    isStartingNewProject,
    resetCamera,
}) {
    async function handleClick() {
        const success = await startNewProject();

        if (success && resetCamera) {
            resetCamera();
        }
    }

    return (
        <ProjectPanelActionButton
            icon={Plus}
            onClick={handleClick}
            disabled={isStartingNewProject}
            ariaLabel="Create new project"
        >
            {isStartingNewProject ? "Starting..." : "New"}
        </ProjectPanelActionButton>
    );
}
