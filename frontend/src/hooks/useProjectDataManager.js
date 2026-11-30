
import { useCallback, useEffect, useRef, useState } from "react";

import {
    getProjectsDirectoryHandle,
    saveProjectsDirectoryHandle,
    queryDirectoryPermission,
    requestDirectoryPermission,
} from "../utils/projectDirectoryStorage";

const PROJECT_ID_KEY = "knowtable.projectId";

export default function useProjectDataManager(replaceCards) {
    const [projectId, setProjectId] = useState(
        () => localStorage.getItem(PROJECT_ID_KEY)
    );

    const [projectTitle, setProjectTitle] = useState("");
    const [projectTags, setProjectTags] = useState([]);
    const [isProjectDetailsDirty, setIsProjectDetailsDirty] = useState(false);

    const [projectsDirectoryHandle, setProjectsDirectoryHandle] =
        useState(null);

    const [projectsDirectoryStatus, setProjectsDirectoryStatus] =
        useState("checking");

    const [projectsDirectoryError, setProjectsDirectoryError] =
        useState(null);

    const [isLoading, setIsLoading] = useState(true);
    const [isStartingNewProject, setIsStartingNewProject] = useState(false);
    const [error, setError] = useState(null);

    const started = useRef(false);

    // Restore the previously selected Projects directory.
    useEffect(() => {
        let cancelled = false;

        async function restoreDirectory() {
            try {
                const handle = await getProjectsDirectoryHandle();

                if (cancelled) return;

                if (!handle) {
                    setProjectsDirectoryStatus("needs-selection");
                    return;
                }

                setProjectsDirectoryHandle(handle);

                const permission = await queryDirectoryPermission(handle);

                if (cancelled) return;

                setProjectsDirectoryStatus(
                    permission === "granted"
                        ? "ready"
                        : "needs-permission"
                );

            } catch (err) {
                if (cancelled) return;

                setProjectsDirectoryError(err.message);
                setProjectsDirectoryStatus("needs-selection");
            }
        }

        restoreDirectory();

        return () => {
            cancelled = true;
        };
    }, []);

    // Connect or restore permission to the Projects directory.
    // Must be called from a user interaction.
    const connectProjectsDirectory = useCallback(async () => {
        setProjectsDirectoryError(null);

        try {
            if (!window.showDirectoryPicker) {
                throw new Error(
                    "Your browser does not support directory selection."
                );
            }

            let handle = projectsDirectoryHandle;

            if (handle) {
                let permission = await queryDirectoryPermission(handle);

                if (permission !== "granted") {
                    permission = await requestDirectoryPermission(handle);
                }

                if (permission !== "granted") {
                    throw new Error(
                        "Permission to access the Projects folder was not granted."
                    );
                }
            } else {
                handle = await window.showDirectoryPicker({
                    id: "knowtable-projects",
                    mode: "read",
                    startIn: "documents",
                });

                if (handle.name !== "Projects") {
                    throw new Error(
                        "Please select the KnowtableData/Projects folder."
                    );
                }

                await saveProjectsDirectoryHandle(handle);
                setProjectsDirectoryHandle(handle);
            }

            setProjectsDirectoryStatus("ready");
            return true;

        } catch (err) {
            if (err.name === "AbortError") return false;

            setProjectsDirectoryError(err.message);

            return false;
        }
    }, [projectsDirectoryHandle]);

    const applyProject = useCallback((project) => {
        localStorage.setItem(PROJECT_ID_KEY, project.id);

        setProjectId(project.id);
        setProjectTitle(project.title ?? "");
        setProjectTags(project.tags ?? []);
        setIsProjectDetailsDirty(false);

        replaceCards(project.cards ?? []);
    }, [replaceCards]);

    const fetchDraft = useCallback(async () => {
        const response = await fetch("/api/projects/draft");

        if (!response.ok) {
            throw new Error(`Loading draft failed: ${response.status}`);
        }

        const draft = await response.json();

        return {
            ...draft,
            cards: (draft.cards ?? []).map((card) => ({
                ...card,
                x: window.innerWidth / 2,
                y: window.innerHeight / 2,
            })),
        };
    }, []);

    const startNewProject = useCallback(async () => {
        setIsStartingNewProject(true);
        setError(null);

        try {
            const draft = await fetchDraft();

            localStorage.removeItem(PROJECT_ID_KEY);

            setProjectId(null);
            setProjectTitle("");
            setProjectTags([]);
            setIsProjectDetailsDirty(false);

            replaceCards(draft.cards ?? []);

            return true;

        } catch (err) {
            setError(err.message);
            return false;

        } finally {
            setIsStartingNewProject(false);
        }
    }, [fetchDraft, replaceCards]);

    const loadProject = useCallback(async (id) => {
        setIsLoading(true);
        setError(null);

        try {
            const response = await fetch(`/api/projects/${id}`);

            if (!response.ok) {
                throw new Error(
                    `Loading project failed: ${response.status}`
                );
            }

            const project = await response.json();

            applyProject(project);

            return true;

        } catch (err) {
            setError(err.message);
            return false;

        } finally {
            setIsLoading(false);
        }
    }, [applyProject]);

    const activateSavedProject = useCallback((project) => {
        applyProject(project);
    }, [applyProject]);

    const updateProjectTitle = useCallback((title) => {
        setProjectTitle(title);
        setIsProjectDetailsDirty(true);
    }, []);

    const updateProjectTags = useCallback((tags) => {
        setProjectTags(tags);
        setIsProjectDetailsDirty(true);
    }, []);

    // Initialize the active project.
    useEffect(() => {
        if (started.current) return;
        started.current = true;

        async function initializeProject() {
            try {
                const id = localStorage.getItem(PROJECT_ID_KEY);

                if (id) {
                    const response = await fetch(`/api/projects/${id}`);

                    if (response.ok) {
                        const project = await response.json();
                        applyProject(project);
                        return;
                    }

                    if (response.status !== 404) {
                        throw new Error(
                            `Loading project failed: ${response.status}`
                        );
                    }

                    localStorage.removeItem(PROJECT_ID_KEY);
                }

                const draft = await fetchDraft();

                setProjectId(null);
                setProjectTitle("");
                setProjectTags([]);
                setIsProjectDetailsDirty(false);

                replaceCards(draft.cards ?? []);

            } catch (err) {
                setError(err.message);

            } finally {
                setIsLoading(false);
            }
        }

        initializeProject();
    }, [fetchDraft, applyProject, replaceCards]);

    return {
        projectId,
        projectTitle,
        projectTags,
        isProjectDetailsDirty,

        updateProjectTitle,
        updateProjectTags,

        projectsDirectoryHandle,
        projectsDirectoryStatus,
        projectsDirectoryError,
        connectProjectsDirectory,

        isLoading,
        isStartingNewProject,
        error,

        startNewProject,
        loadProject,
        activateSavedProject,
    };
}
